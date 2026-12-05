import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { isSubagentThread } from '../src/session-source.js';

test('only confirmed subagent rollouts suppress completion notifications', async (t) => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'codex-session-'));
  t.after(() => fs.rm(home, { recursive: true, force: true }));
  const id = '01a24140-0808-7973-b80f-03e667291be5';
  const dir = path.join(home, 'sessions', '2026', '12', '04');
  await fs.mkdir(dir, { recursive: true });
  const file = path.join(dir, `rollout-2026-12-04T16-30-45-${id}.jsonl`);
  assert.equal(await isSubagentThread(id, home), false);
  const meta = { id, source: { subagent: { thread_spawn: { depth: 1 } } } };
  const writeMeta = () => fs.writeFile(file, JSON.stringify({ type: 'session_meta', payload: meta }));
  await writeMeta();
  assert.equal(await isSubagentThread(id, home), true);
  meta.source = 'cli';
  await writeMeta();
  assert.equal(await isSubagentThread(id, home), false);
});
