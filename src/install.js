import { fileURLToPath } from 'node:url';

import { createNotifyCommand, registerNotify } from './codex-config.js';
import { loadConfig, saveConfig } from './config.js';
import { getCodexConfigPath, getConfigPath } from './paths.js';
import { askRequired, withPrompts } from './prompt.js';
import { findChatId, sendTelegramMessage } from './telegram.js';

export async function install() {
  const config = loadConfig();
  await withPrompts(async (prompt) => {
    console.log('Настройка уведомлений Codex в Telegram.');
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
  await sendTelegramMessage(config, '✅ <b>codex-notify настроен</b>\nCodex будет сообщать о завершении работы.');

  console.log(`\nНастройки Telegram сохранены в ${getConfigPath()}.`);
  console.log(`Команда уведомителя добавлена в ${getCodexConfigPath()}.`);
  console.log('Пробное сообщение успешно отправлено. Перезапустите Codex, если он уже был открыт.');
}

async function tryFindChatId(token) {
  try {
    return await findChatId(token);
  } catch (error) {
    console.warn(`Не удалось определить Telegram-чат автоматически: ${error.message}`);
    return '';
  }
}
