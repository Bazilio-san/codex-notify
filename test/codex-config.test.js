import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { registerNotify, unregisterNotify } from '../src/codex-config.js';

test('registerNotify keeps existing settings and places notify at the TOML root', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-notify-'));
  const configPath = path.join(directory, 'config.toml');
  fs.writeFileSync(configPath, 'model = "gpt-test"\n\n[tui]\nnotifications = true\n');

  registerNotify(['node', 'C:\\pkg\\cli.js'], configPath);
  const output = fs.readFileSync(configPath, 'utf8');

  assert.match(output, /model = "gpt-test"/);
  assert.match(output, /notify = \["node", "C:\\\\pkg\\\\cli\.js"\]\n\n\[tui\]/);
});

test('registerNotify replaces a multiline root notify value and uninstall removes only its own value', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-notify-'));
  const configPath = path.join(directory, 'config.toml');
  fs.writeFileSync(configPath, 'notify = [\n  "old",\n  "command",\n]\n\n[features]\napps = true\n');
  const command = ['node', '/pkg/cli.js'];

  registerNotify(command, configPath);
  assert.doesNotMatch(fs.readFileSync(configPath, 'utf8'), /old/);
  assert.equal(unregisterNotify(command, configPath), true);
  assert.equal(fs.readFileSync(configPath, 'utf8'), '[features]\napps = true\n');
});
