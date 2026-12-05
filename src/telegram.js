const TELEGRAM_TEXT_LIMIT = 4096;

export function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function truncateText(value, maxLength) {
  const text = String(value || '');
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export async function sendTelegramMessage(config, html) {
  const { token, chatId } = config.telegram;
  const text = truncateText(html, TELEGRAM_TEXT_LIMIT);
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });
  const result = await readTelegramResponse(response);
  if (!response.ok || !result.ok) {
    throw new Error(formatTelegramError(response.status, result));
  }
  return result.result;
}

export async function deleteTelegramMessage(config, messageId) {
  const { token, chatId } = config.telegram;
  const response = await fetch(`https://api.telegram.org/bot${token}/deleteMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, message_id: messageId }),
  });
  const result = await readTelegramResponse(response);
  return response.ok && result.ok;
}

export async function findChatId(token) {
  const response = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
  const result = await readTelegramResponse(response);
  if (!response.ok || !result.ok) {
    throw new Error(formatTelegramError(response.status, result));
  }
  const messages = result.result?.filter((update) => update.message?.chat?.id) || [];
  return messages.length > 0 ? String(messages.at(-1).message.chat.id) : '';
}

async function readTelegramResponse(response) {
  try {
    return await response.json();
  } catch {
    return { ok: false, description: 'Telegram returned a response that could not be parsed as JSON.' };
  }
}

function formatTelegramError(status, result) {
  const description = result.description || 'Telegram did not provide error details.';
  return `The Telegram API returned HTTP ${status}: ${description}`;
}
