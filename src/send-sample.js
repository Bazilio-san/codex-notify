import { deliver } from './channels.js';
import { loadConfig } from './config.js';
import { sendTelegramMessage } from './telegram.js';
import { showWindowsNotification } from './windows.js';

export async function testNotification(config = loadConfig()) {
  const sent = await deliver(config,
    () => sendTelegramMessage(config, '✅ <b>Проверка codex-notify</b>\nПробное уведомление успешно доставлено.'),
    () => showWindowsNotification('Проверка codex-notify', 'Codex будет сообщать о завершении работы.'),
  );
  if (!sent) {
    throw new Error('Сначала включите уведомления командой codex-notify install.');
  }
  console.log('Пробное уведомление отправлено по выбранным каналам.');
}
