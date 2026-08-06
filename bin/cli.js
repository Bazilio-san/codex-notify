#!/usr/bin/env node

import { install } from '../src/install.js';
import { notify } from '../src/notifier.js';
import { testNotification } from '../src/send-sample.js';
import { uninstall } from '../src/uninstall.js';

const [command, ...args] = process.argv.slice(2);

async function main() {
  switch (command) {
    case 'install':
      await install();
      break;
    case 'uninstall':
      await uninstall();
      break;
    case 'test':
      await testNotification();
      break;
    case 'notify':
      await notify(args[0]);
      break;
    case '--help':
    case '-h':
    case undefined:
      printHelp();
      break;
    default:
      if (looksLikeCodexEvent(command)) {
        await notify(command);
        break;
      }
      console.error(`Неизвестная команда: ${command}`);
      printHelp();
      process.exitCode = 1;
  }
}

function looksLikeCodexEvent(value) {
  return typeof value === 'string' && value.trimStart().startsWith('{');
}

function printHelp() {
  console.log(`Использование: codex-notify <команда>

Команды:
  install    Настроить Telegram и подключить уведомитель к Codex
  test       Отправить пробное уведомление
  uninstall  Отключить уведомитель от Codex, сохранив его настройки
  --help     Показать эту справку`);
}

main().catch((error) => {
  console.error(`codex-notify: ${error.message}`);
  process.exitCode = 1;
});
