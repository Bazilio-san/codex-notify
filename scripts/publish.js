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
  console.log(`Usage: npm run release -- [--no-bump|-n]

  --no-bump, -n  Publish the current version without incrementing the patch number.`);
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
    console.log(`Updated the version from ${packageData.version} to ${version}.`);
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

  console.log(`Published ${packageData.name}@${version} and pushed tag ${tag} to GitHub.`);
}

function requireBranch(expected) {
  const branch = run('git', ['branch', '--show-current']);
  if (branch !== expected) {
    fail(`Switch to ${expected} before publishing. Current branch: ${branch || '(unknown)'}.`);
  }
}

function requireCleanTree() {
  if (run('git', ['status', '--porcelain'])) {
    fail('Commit or stash your working tree changes before publishing.');
  }
}

function requireNpmAuthentication() {
  const account = runNpm(['whoami'], { allowFailure: true });
  if (!account) {
    fail('Could not verify your npm account. Run npm login and try publishing again.');
  }
  console.log(`Publishing as npm user ${account}.`);
}

function requireVersionAvailable(name, version) {
  const published = runNpm(['view', `${name}@${version}`, 'version'], { allowFailure: true });
  if (published === version) {
    fail(`${name}@${version} has already been published to npm.`);
  }
}

function requireTagAvailable(tag) {
  const localTag = run('git', ['tag', '--list', tag]);
  const remoteTag = run('git', ['ls-remote', '--tags', 'origin', `refs/tags/${tag}`]);
  if (localTag || remoteTag) {
    fail(`Tag ${tag} already exists. Choose another package version.`);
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
    fail(`Version ${version} must use the major.minor.patch format.`);
  }
  return `${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}

function runNpm(commandArgs, options = {}) {
  if (!npmCliPath) {
    fail('Could not locate npm. Run this script with npm run release.');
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
    fail(detail || `Command ${command} failed.`);
  }
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
