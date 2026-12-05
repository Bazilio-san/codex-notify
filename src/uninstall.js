import { fileURLToPath } from 'node:url';

import { createNotifyCommand, unregisterNotify } from './codex-config.js';
import { getCodexConfigPath, getConfigPath } from './paths.js';

export async function uninstall() {
  const cliPath = fileURLToPath(new URL('../bin/cli.js', import.meta.url));
  const removed = unregisterNotify(createNotifyCommand(cliPath));
  if (removed) {
    console.log(`Уведомитель отключён в ${getCodexConfigPath()}.`);
  } else {
    console.log('Настройка codex-notify не найдена, поэтому изменять конфигурацию Codex не потребовалось.');
  }
  console.log(`Настройки уведомлений сохранены в ${getConfigPath()}, чтобы их можно было использовать повторно.`);
}
