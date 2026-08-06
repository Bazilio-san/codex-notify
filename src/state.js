import fs from 'node:fs';
import path from 'node:path';

import { getStatePath } from './paths.js';

export function loadState(statePath = getStatePath()) {
  try {
    const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    return { sentMessages: Array.isArray(state.sentMessages) ? state.sentMessages : [] };
  } catch {
    return { sentMessages: [] };
  }
}

export function saveState(state, statePath = getStatePath()) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const temporaryPath = `${statePath}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryPath, JSON.stringify(state));
  fs.renameSync(temporaryPath, statePath);
}
