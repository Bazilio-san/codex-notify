import { fileURLToPath } from 'node:url';

import { createNotifyCommand, registerNotify } from './codex-config.js';
import { loadConfig, saveConfig } from './config.js';
import { getCodexConfigPath, getConfigPath } from './paths.js';
import { askRequired, withPrompts } from './prompt.js';
import { testNotification } from './send-sample.js';
import { configureQuestionHook } from './question-hook.js';
import { findChatId } from './telegram.js';

export async function install() {
  const config = loadConfig();
  await withPrompts(async (prompt) => {
    if (process.platform === 'win32') {
      await chooseChannels(prompt, config);
    } else {
      config.windows.enabled = false;
      config.telegram.enabled = true;
    }
    if (!config.telegram.enabled) return;
    console.log('Create a bot with @BotFather and send it a message before continuing.\n');

    config.telegram.token = await askRequired(prompt, 'Enter your Telegram bot token', config.telegram.token);
    const detectedChatId = await tryFindChatId(config.telegram.token);
    if (detectedChatId) {
      console.log(`Found Telegram chat: ${detectedChatId}`);
    }
    config.telegram.chatId = detectedChatId || (await askRequired(
      prompt,
      'Enter your Telegram chat ID',
      config.telegram.chatId,
    ));
  });

  saveConfig(config);
  const cliPath = fileURLToPath(new URL('../bin/cli.js', import.meta.url));
  registerNotify(createNotifyCommand(cliPath));
  configureQuestionHook(cliPath, config.windows.enabled);
  if (config.windows.enabled) console.log('Open /hooks in Codex and trust the question notification hook.');
  console.log(`\nSaved notification settings to ${getConfigPath()}.`);
  console.log(`Registered the notification command in ${getCodexConfigPath()}.`);
  await testNotification(config);
  console.log('Restart Codex if it is already running.');
}

async function chooseChannels(prompt, config) {
  const current = config.windows.enabled ? (config.telegram.enabled ? '3' : '2') : '1';
  console.log('Where should Codex send notifications?');
  console.log('1. Telegram\n2. Windows Notification Center\n3. Telegram and Windows');
  while (true) {
    const choice = (await prompt.question(`Enter a number or press Enter to select ${current}: `)).trim() || current;
    if (['1', '2', '3'].includes(choice)) {
      config.telegram.enabled = choice !== '2';
      config.windows.enabled = choice !== '1';
      return;
    }
    console.log('Enter a number from 1 to 3.');
  }
}

async function tryFindChatId(token) {
  try {
    return await findChatId(token);
  } catch (error) {
    console.warn(`Could not detect the Telegram chat: ${error.message}`);
    return '';
  }
}
