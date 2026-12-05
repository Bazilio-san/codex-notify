import { createReadStream } from 'node:fs';
import { open, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline';

import { getCodexHome } from './paths.js';

async function findRollout(directory, suffix) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  const file = entries.find((entry) => entry.isFile() && entry.name.startsWith('rollout-') && entry.name.endsWith(suffix));
  if (file) return path.join(directory, file.name);

  // Active rollouts are usually in the newest year/month/day directory.
  const dates = entries.filter((entry) => entry.isDirectory() && /^\d{2,4}$/.test(entry.name));
  for (const date of dates.sort((a, b) => b.name.localeCompare(a.name))) {
    const found = await findRollout(path.join(directory, date.name), suffix);
    if (found) return found;
  }
}

export async function isStoppedTurn(threadId, turnId, home = getCodexHome()) {
  if (typeof turnId !== 'string' || !turnId || typeof threadId !== 'string' || !/^[\da-f-]{36}$/i.test(threadId)) {
    return false;
  }
  const suffix = `-${threadId}.jsonl`;
  const file = await findRollout(path.join(home, 'sessions'), suffix)
    ?? await findRollout(path.join(home, 'archived_sessions'), suffix);
  if (!file) return false;

  const input = createReadStream(file, { encoding: 'utf8' });
  try {
    for await (const line of createInterface({ input, crlfDelay: Infinity })) {
      const { type, payload } = JSON.parse(line);
      if (type !== 'session_meta' || payload?.id !== threadId || payload.source?.subagent != null ||
          (payload.thread_source && payload.thread_source !== 'user')) return false;
      break;
    }
  } finally {
    input.destroy();
  }

  // Long-running goals can have very large rollouts. Usually the last block contains the latest lifecycle event.
  const handle = await open(file, 'r');
  try {
    const { size } = await handle.stat();
    for (let length = Math.min(size, 65536); length > 0; length = Math.min(size, length * 2)) {
      const start = size - length;
      const buffer = Buffer.alloc(length);
      const { bytesRead } = await handle.read(buffer, 0, length, start);
      if (bytesRead !== length) return false;
      const lines = buffer.toString('utf8').trimEnd().split('\n');
      if (start) lines.shift();
      for (let index = lines.length - 1; index >= 0; index--) {
        const { type, payload } = JSON.parse(lines[index]);
        if (type !== 'event_msg') continue;
        if (payload.type === 'task_started' || payload.type === 'turn_aborted') return false;
        if (payload.type === 'task_complete') {
          return payload.turn_id === turnId && (!payload.root_turn_id || payload.root_turn_id === turnId);
        }
      }
      if (!start) break;
    }
    return false;
  } finally {
    await handle.close();
  }
}
