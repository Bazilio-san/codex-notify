import os from 'node:os';
import path from 'node:path';

export function getCodexHome() {
  return process.env.CODEX_HOME || path.join(os.homedir(), '.codex');
}

export function getConfigPath() {
  return path.join(getCodexHome(), 'codex-notify.config.json');
}

export function getStatePath() {
  return path.join(getCodexHome(), 'codex-notify.state.json');
}

export function getCodexConfigPath() {
  return path.join(getCodexHome(), 'config.toml');
}
