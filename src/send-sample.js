import { loadConfig } from './config.js';
import { sendTelegramMessage } from './telegram.js';

export async function testNotification() {
  const config = loadConfig();
  if (!config.telegram.token || !config.telegram.chatId) {
    throw new Error('Telegram ещё не настроен. Сначала выполните codex-notify install.');
  }
  await sendTelegramMessage(config, '✅ <b>Проверка codex-notify</b>\nПробное уведомление успешно доставлено.');
  console.log('Пробное уведомление успешно отправлено в Telegram.');
}
