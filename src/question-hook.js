import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

import { getCodexHome } from './paths.js';
import { questionMatcher } from './question.js';

export function configureQuestionHook(cliPath, enabled, configPath = path.join(getCodexHome(), 'hooks.json')) {
  let config = {};
  try {
    config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const command = `node "${cliPath.replaceAll('\\', '/')}" question-hook`;
  const groups = config.hooks?.PreToolUse ?? [];
  const index = groups.findIndex((group) => group.matcher === questionMatcher &&
    group.hooks.some((handler) => handler.type === 'command' && handler.command === command));
  if (enabled === (index >= 0)) return;
  if (enabled) {
    groups.push({ matcher: questionMatcher, hooks: [{ type: 'command', command }] });
  } else {
    const group = groups[index];
    group.hooks = group.hooks.filter((handler) => handler.type !== 'command' || handler.command !== command);
    if (!group.hooks.length) groups.splice(index, 1);
  }
  config.hooks ??= {};
  config.hooks.PreToolUse = groups;
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  const temp = `${configPath}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temp, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
    fs.renameSync(temp, configPath);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}
