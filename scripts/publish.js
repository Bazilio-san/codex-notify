#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packagePath = path.join(projectRoot, 'package.json');
const args = new Set(process.argv.slice(2));
const noBump = args.has('--no-bump') || args.has('-n');
const npmCliPath = process.env.npm_execpath;

if (args.has('--help') || args.has('-h')) {
  console.log(`Использование: npm run release -- [--no-bump|-n]

  --no-bump, -n  Опубликовать текущую версию без повышения номера исправления.`);
  process.exit(0);
}

main();

function main() {
  requireBranch('master');
  requireCleanTree();
  requireNpmAuthentication();

  const packageData = readPackage();
  const version = noBump ? packageData.version : bumpPatch(packageData.version);
  if (!noBump) {
    setVersion(version);
    console.log(`Версия повышена: ${packageData.version} -> ${version}.`);
  }

  requireVersionAvailable(packageData.name, version);
  runNpm(['test'], { inherit: true });
  runNpm(['run', 'check'], { inherit: true });
  runNpm(['pack', '--dry-run'], { inherit: true });

  if (!noBump) {
    run('git', ['add', 'package.json']);
    run('git', ['commit', '--no-verify', '-m', `release: ${version}`], { inherit: true });
  }

  const tag = `v${version}`;
  requireTagAvailable(tag);
  run('git', ['tag', tag]);

  try {
    run('git', ['push', 'origin', 'master'], { inherit: true });
    runNpm(['publish', '--access', 'public'], { inherit: true });
    run('git', ['push', 'origin', tag], { inherit: true });
  } catch (error) {
    run('git', ['tag', '-d', tag], { allowFailure: true });
    throw error;
  }

  console.log(`Готово: ${packageData.name}@${version} опубликован, тег ${tag} отправлен в GitHub.`);
}

function requireBranch(expected) {
  const branch = run('git', ['branch', '--show-current']);
  if (branch !== expected) {
    fail(`Публикация разрешена только из ветки ${expected}; текущая ветка: ${branch || 'не определена'}.`);
  }
}

function requireCleanTree() {
  if (run('git', ['status', '--porcelain'])) {
    fail('Перед публикацией необходимо закоммитить или убрать все изменения рабочей папки.');
  }
}

function requireNpmAuthentication() {
  const account = runNpm(['whoami'], { allowFailure: true });
  if (!account) {
    fail('npm не подтвердил учётную запись. Выполните npm login и повторите публикацию.');
  }
  console.log(`Публикация выполняется от имени npm-пользователя ${account}.`);
}

function requireVersionAvailable(name, version) {
  const published = runNpm(['view', `${name}@${version}`, 'version'], { allowFailure: true });
  if (published === version) {
    fail(`Версия ${name}@${version} уже опубликована в npm.`);
  }
}

function requireTagAvailable(tag) {
  const localTag = run('git', ['tag', '--list', tag]);
  const remoteTag = run('git', ['ls-remote', '--tags', 'origin', `refs/tags/${tag}`]);
  if (localTag || remoteTag) {
    fail(`Тег ${tag} уже существует. Выберите другую версию пакета.`);
  }
}

function readPackage() {
  return JSON.parse(readFileSync(packagePath, 'utf8'));
}

function setVersion(version) {
  const packageData = readPackage();
  packageData.version = version;
  writeFileSync(packagePath, `${JSON.stringify(packageData, null, 2)}\n`);
}

function bumpPatch(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) {
    fail(`Версия ${version} не соответствует формату major.minor.patch.`);
  }
  return `${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}

function runNpm(commandArgs, options = {}) {
  if (!npmCliPath) {
    fail('Путь к npm не определён. Запустите сценарий через npm run release.');
  }
  return run(process.execPath, [npmCliPath, ...commandArgs], options);
}

function run(command, commandArgs, options = {}) {
  try {
    const result = execFileSync(command, commandArgs, {
      cwd: projectRoot,
      encoding: options.inherit ? undefined : 'utf8',
      stdio: options.inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    return typeof result === 'string' ? result.trim() : '';
  } catch (error) {
    if (options.allowFailure) {
      return '';
    }
    const detail = error.stderr?.toString().trim();
    fail(detail || `Команда ${command} завершилась с ошибкой.`);
  }
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
