import { deliver } from './channels.js';
import { loadConfig } from './config.js';
import { sendTelegramMessage } from './telegram.js';
import { showWindowsNotification } from './windows.js';

export async function testNotification(config = loadConfig()) {
  const sent = await deliver(config,
    () => sendTelegramMessage(config, '✅ <b>codex-notify test</b>\nThis is a test notification.'),
    () => showWindowsNotification('codex-notify test', 'Codex will notify you when it finishes a turn.'),
  );
  if (!sent) {
    throw new Error('Run codex-notify install to enable notifications first.');
  }
  console.log('Sent a test notification to the selected channels.');
}
