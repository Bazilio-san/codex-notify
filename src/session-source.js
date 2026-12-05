import { createReadStream } from 'node:fs';
import { readdir } from 'node:fs/promises';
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

export async function isSubagentThread(threadId, home = getCodexHome()) {
  if (typeof threadId !== 'string' || !/^[\da-f-]{36}$/i.test(threadId)) return false;
  const suffix = `-${threadId}.jsonl`;
  const file = await findRollout(path.join(home, 'sessions'), suffix)
    ?? await findRollout(path.join(home, 'archived_sessions'), suffix);
  if (!file) return false;

  const input = createReadStream(file, { encoding: 'utf8' });
  try {
    for await (const line of createInterface({ input, crlfDelay: Infinity })) {
      const { type, payload } = JSON.parse(line);
      return type === 'session_meta' && payload?.id === threadId && payload.source?.subagent != null;
    }
    return false;
  } finally {
    input.destroy();
  }
}
