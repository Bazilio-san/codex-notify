import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { notifyQuestion } from '../src/question.js';
import { configureQuestionHook } from '../src/question-hook.js';

test('Windows receives the first 100 characters from either question form', async () => {
  const text = `${'Я'.repeat(99)}😀?`;
  const shown = [];
  const show = (...args) => shown.push(args);
  for (const [tool, question] of [
    ['request_user_input', { header: 'Short label', question: text }],
    ['functions.request_user_input_async', { title: text }],
  ]) {
    const event = {
      hook_event_name: 'PreToolUse', tool_name: tool, cwd: path.resolve('ktalk-events'),
      tool_input: { questions: [question, question] },
    };
    await notifyQuestion(event, { windows: { enabled: true } }, show);
    await notifyQuestion(event, { windows: { enabled: false } }, show);
    await notifyQuestion({ ...event, tool_name: 'exec_command' }, { windows: { enabled: true } }, show);
  }
  const expected = ['ktalk-events', text.slice(0, -1), 'question'];
  assert.deepEqual(shown, [expected, expected]);
});

test('repeated setup and removal preserve unrelated hooks', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-notify-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'hooks.json');
  const existing = { hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [] }] } };
  fs.writeFileSync(file, JSON.stringify(existing));
  const read = () => JSON.parse(fs.readFileSync(file, 'utf8'));
  configureQuestionHook('example.js', true, file);
  configureQuestionHook('example.js', true, file);
  assert.equal(read().hooks.PreToolUse.length, 2);
  configureQuestionHook('example.js', false, file);
  assert.deepEqual(read(), existing);
});
