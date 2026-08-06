import fs from 'node:fs';
import path from 'node:path';

import { getCodexConfigPath } from './paths.js';

const MANAGED_MARKER = '# Managed by codex-notify';

export function createNotifyCommand(cliPath) {
  return [process.execPath, cliPath];
}

export function registerNotify(command, configPath = getCodexConfigPath()) {
  const source = readText(configPath);
  const assignment = `${MANAGED_MARKER}\nnotify = ${formatTomlArray(command)}`;
  const cleaned = removeManagedNotify(source);
  const firstTable = findFirstTableStart(cleaned);
  const before = cleaned.slice(0, firstTable).trimEnd();
  const after = cleaned.slice(firstTable).trimStart();
  const output = [before, assignment, after].filter(Boolean).join('\n\n');
  writeText(configPath, `${output}\n`);
}

export function unregisterNotify(command, configPath = getCodexConfigPath()) {
  const source = readText(configPath);
  const expected = `notify = ${formatTomlArray(command)}`;
  const lines = source.split(/\r?\n/);
  const markerIndex = lines.findIndex((line) => line.trim() === MANAGED_MARKER);
  if (markerIndex < 0 || lines[markerIndex + 1]?.trim() !== expected) {
    return false;
  }
  lines.splice(markerIndex, 2);
  const output = lines.join('\n').replace(/^\n+/, '').replace(/\n{3,}/g, '\n\n').trimEnd();
  writeText(configPath, output ? `${output}\n` : '');
  return true;
}

function removeManagedNotify(source) {
  const lines = source.split(/\r?\n/);
  const output = [];
  let tableSeen = false;
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (trimmed.startsWith('[')) {
      tableSeen = true;
    }
    if (!tableSeen && trimmed === MANAGED_MARKER && /^notify\s*=/.test(lines[index + 1]?.trim() || '')) {
      index += 1;
      continue;
    }
    if (!tableSeen && /^notify\s*=/.test(trimmed)) {
      index = skipTomlValue(lines, index);
      if (output.at(-1)?.trim() === MANAGED_MARKER) {
        output.pop();
      }
      continue;
    }
    output.push(lines[index]);
  }
  return output.join('\n').trim();
}

function skipTomlValue(lines, start) {
  let balance = 0;
  let quote = '';
  let escaped = false;
  for (let index = start; index < lines.length; index += 1) {
    for (const character of lines[index]) {
      if (escaped) {
        escaped = false;
      } else if (character === '\\' && quote === '"') {
        escaped = true;
      } else if (quote) {
        if (character === quote) {
          quote = '';
        }
      } else if (character === '"' || character === "'") {
        quote = character;
      } else if (character === '[') {
        balance += 1;
      } else if (character === ']') {
        balance -= 1;
      }
    }
    if (balance <= 0) {
      return index;
    }
  }
  return lines.length - 1;
}

function findFirstTableStart(source) {
  const match = /^\s*\[/m.exec(source);
  return match ? match.index : source.length;
}

function formatTomlArray(values) {
  return `[${values.map((value) => `"${escapeTomlString(value)}"`).join(', ')}]`;
}

function escapeTomlString(value) {
  return String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"');
}

function readText(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      return '';
    }
    throw error;
  }
}

function writeText(filePath, contents) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, contents);
}
