#!/usr/bin/env node

import { install } from '../src/install.js';
import { notify } from '../src/notifier.js';
import { notifyQuestion } from '../src/question.js';
import { readFileSync } from 'node:fs';
import { testNotification } from '../src/send-sample.js';
import { uninstall } from '../src/uninstall.js';

const [command, ...args] = process.argv.slice(2);

async function main() {
  switch (command) {
    case 'question-hook':
      await notifyQuestion(JSON.parse(readFileSync(0, 'utf8')));
      break;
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
      console.error(`Unknown command: ${command}`);
      printHelp();
      process.exitCode = 1;
  }
}

function looksLikeCodexEvent(value) {
  return typeof value === 'string' && value.trimStart().startsWith('{');
}

function printHelp() {
  console.log(`Usage: codex-notify <command>

Commands:
  install    Choose notification channels and connect them to Codex
  test       Send a test notification
  uninstall  Disconnect from Codex and keep your notification settings
  --help     Show this help message`);
}

main().catch((error) => {
  console.error(`codex-notify: ${error.message}`);
  process.exitCode = 1;
});
