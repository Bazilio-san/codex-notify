import fs from 'node:fs';
import path from 'node:path';

import { getConfigPath } from './paths.js';

export const DEFAULT_CONFIG = Object.freeze({
  windows: { enabled: false },
  telegram: {
    enabled: true,
    token: '',
    chatId: '',
    deleteAfterHours: 24,
    includeLastMessage: true,
  },
  debug: false,
});

export function loadConfig(configPath = getConfigPath()) {
  let stored = {};
  try {
    stored = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw new Error(`Не удалось прочитать настройки ${configPath}: ${error.message}`);
    }
  }

  const config = {
    ...DEFAULT_CONFIG,
    ...stored,
    windows: { ...DEFAULT_CONFIG.windows, ...stored.windows },
    telegram: {
      ...DEFAULT_CONFIG.telegram,
      ...stored.telegram,
    },
  };

  applyEnvironment(config);
  return config;
}

export function saveConfig(config, configPath = getConfigPath()) {
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
}

function applyEnvironment(config) {
  const env = process.env;
  if (env.CODEX_NOTIFY_WINDOWS !== undefined) {
    config.windows.enabled = parseBoolean(env.CODEX_NOTIFY_WINDOWS);
  }
  if (env.CODEX_NOTIFY_TELEGRAM_TOKEN !== undefined) {
    config.telegram.token = env.CODEX_NOTIFY_TELEGRAM_TOKEN;
  }
  if (env.CODEX_NOTIFY_TELEGRAM_CHAT_ID !== undefined) {
    config.telegram.chatId = env.CODEX_NOTIFY_TELEGRAM_CHAT_ID;
  }
  if (env.CODEX_NOTIFY_TELEGRAM !== undefined) {
    config.telegram.enabled = parseBoolean(env.CODEX_NOTIFY_TELEGRAM);
  }
  if (env.CODEX_NOTIFY_INCLUDE_LAST_MESSAGE !== undefined) {
    config.telegram.includeLastMessage = parseBoolean(env.CODEX_NOTIFY_INCLUDE_LAST_MESSAGE);
  }
  if (env.CODEX_NOTIFY_DEBUG !== undefined) {
    config.debug = parseBoolean(env.CODEX_NOTIFY_DEBUG);
  }
}

function parseBoolean(value) {
  return value === '1' || value.toLowerCase() === 'true';
}
