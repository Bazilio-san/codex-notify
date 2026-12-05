import { fileURLToPath } from 'node:url';

import { createNotifyCommand, registerNotify } from './codex-config.js';
import { loadConfig, saveConfig } from './config.js';
import { getCodexConfigPath, getConfigPath } from './paths.js';
import { askRequired, withPrompts } from './prompt.js';
import { testNotification } from './send-sample.js';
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
    console.log('Создайте бота через @BotFather и отправьте этому боту любое сообщение до продолжения.\n');

    config.telegram.token = await askRequired(prompt, 'Введите токен Telegram-бота', config.telegram.token);
    const detectedChatId = await tryFindChatId(config.telegram.token);
    if (detectedChatId) {
      console.log(`Telegram-чат найден автоматически: ${detectedChatId}`);
    }
    config.telegram.chatId = detectedChatId || (await askRequired(
      prompt,
      'Введите идентификатор Telegram-чата',
      config.telegram.chatId,
    ));
  });

  saveConfig(config);
  const cliPath = fileURLToPath(new URL('../bin/cli.js', import.meta.url));
  registerNotify(createNotifyCommand(cliPath));
  console.log(`\nНастройки уведомлений сохранены в ${getConfigPath()}.`);
  console.log(`Команда уведомителя добавлена в ${getCodexConfigPath()}.`);
  await testNotification(config);
  console.log('Перезапустите Codex, если он уже был открыт.');
}

async function chooseChannels(prompt, config) {
  const current = config.windows.enabled ? (config.telegram.enabled ? '3' : '2') : '1';
  console.log('Выберите, куда Codex будет отправлять уведомления.');
  console.log('1. В Telegram\n2. В центр уведомлений Windows\n3. В Telegram и Windows');
  while (true) {
    const choice = (await prompt.question(`Введите номер или нажмите Enter для выбора ${current}: `)).trim() || current;
    if (['1', '2', '3'].includes(choice)) {
      config.telegram.enabled = choice !== '2';
      config.windows.enabled = choice !== '1';
      return;
    }
    console.log('Введите число от 1 до 3.');
  }
}

async function tryFindChatId(token) {
  try {
    return await findChatId(token);
  } catch (error) {
    console.warn(`Не удалось определить Telegram-чат автоматически: ${error.message}`);
    return '';
  }
}
