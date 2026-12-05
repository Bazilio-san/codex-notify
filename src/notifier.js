import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { deliver } from './channels.js';
import { loadConfig } from './config.js';
import { loadState, saveState } from './state.js';
import { isStoppedTurn } from './session-source.js';
import { deleteTelegramMessage, escapeHtml, sendTelegramMessage, truncateText } from './telegram.js';
import { showWindowsNotification } from './windows.js';

export async function notify(rawEvent) {
  const config = loadConfig();
  const event = parseEvent(rawEvent);
  if (event.type !== 'agent-turn-complete') {
    debug(config, `Skipping event with type ${event.type || '(unspecified)'}.`);
    return;
  }

  try {
    // Codex can start the next goal turn immediately after emitting a completion.
    await delay(1500);
    if (!await isStoppedTurn(event['thread-id'], event['turn-id'])) return;
  } catch (error) {
    debug(config, `Could not confirm the end of the turn: ${error.message}`);
    return;
  }

  await deliver(config, () => notifyTelegram(config, event), () => {
    const cwd = event.cwd || process.cwd();
    const messages = event['input-messages'];
    const request = Array.isArray(messages)
      ? messages.findLast((message) => typeof message === 'string' && message.trim())
      : '';
    const task = request?.trim().split(/\r?\n/, 1)[0].trim();
    return showWindowsNotification(path.basename(cwd) || cwd, truncateText(task || 'Ответ готов', 160));
  });
}

async function notifyTelegram(config, event) {
  const state = loadState();
  await deleteExpiredMessages(config, state);
  const sent = await sendTelegramMessage(config, formatNotification(event, config));
  state.sentMessages.push({ id: sent.message_id, timestamp: Date.now() });
  saveState(state);
}

export function parseEvent(rawEvent) {
  if (!rawEvent) {
    throw new Error('Codex did not provide event data.');
  }
  try {
    return JSON.parse(rawEvent);
  } catch (error) {
    throw new Error(`Codex provided invalid JSON for the event: ${error.message}`);
  }
}

export function formatNotification(event, config) {
  const cwd = event.cwd || process.cwd();
  const project = path.basename(cwd) || cwd;
  const input = Array.isArray(event['input-messages']) ? event['input-messages'].join('\n') : '';
  const response = config.telegram.includeLastMessage ? event['last-assistant-message'] || '' : '';
  const lines = [`✅ <b>Codex finished its turn</b>`, `<b>Project:</b> <code>${escapeHtml(project)}</code>`];

  if (input) {
    lines.push('', '<b>Task:</b>', escapeHtml(truncateText(input, 900)));
  }
  if (response) {
    lines.push('', '<b>Response:</b>', escapeHtml(truncateText(response, 2800)));
  }
  if (config.debug) {
    lines.push('', `<b>Thread:</b> <code>${escapeHtml(event['thread-id'] || 'unknown')}</code>`);
  }
  return lines.join('\n');
}

async function deleteExpiredMessages(config, state) {
  const hours = Number(config.telegram.deleteAfterHours);
  if (!Number.isFinite(hours) || hours <= 0) {
    return;
  }
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  const current = [];
  for (const message of state.sentMessages) {
    if (message.timestamp >= cutoff) {
      current.push(message);
      continue;
    }
    const deleted = await deleteTelegramMessage(config, message.id);
    if (!deleted) {
      current.push(message);
    }
  }
  state.sentMessages = current;
}

function debug(config, message) {
  if (config.debug) {
    console.error(`[codex-notify] ${message}`);
  }
}
