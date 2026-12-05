import assert from 'node:assert/strict';
import test from 'node:test';

import { deliver } from '../src/channels.js';

test('Windows receives notifications without Telegram credentials', async () => {
  const config = { windows: { enabled: true }, telegram: { enabled: true } };
  let sent = false;
  const count = await deliver(config, assert.fail, async () => { sent = true; });
  assert.equal(count, 1);
  assert.equal(sent, true);
});

test('a Telegram failure is reported after Windows delivery completes', async () => {
  const config = { windows: { enabled: true }, telegram: { enabled: true, token: 'token', chatId: 'id' } };
  let sent = false;
  await assert.rejects(deliver(config, async () => { throw new Error('Telegram unavailable'); }, async () => {
    await new Promise((resolve) => setImmediate(resolve));
    sent = true;
  }), /Telegram unavailable/);
  assert.equal(sent, true);
});
