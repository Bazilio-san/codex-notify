import { fileURLToPath } from 'node:url';

import { createNotifyCommand, unregisterNotify } from './codex-config.js';
import { getCodexConfigPath, getConfigPath } from './paths.js';
import { configureQuestionHook } from './question-hook.js';

export async function uninstall() {
  const cliPath = fileURLToPath(new URL('../bin/cli.js', import.meta.url));
  const removed = unregisterNotify(createNotifyCommand(cliPath));
  configureQuestionHook(cliPath, false);
  if (removed) {
    console.log(`Removed the notification command from ${getCodexConfigPath()}.`);
  } else {
    console.log('Codex has no registered codex-notify command.');
  }
  console.log(`Your notification settings are available in ${getConfigPath()} for future use.`);
}
