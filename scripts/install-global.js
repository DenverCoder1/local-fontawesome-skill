#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const projectRoot = path.resolve(__dirname, '..');
const skillSource = path.join(projectRoot, '.github', 'skills', 'local-fontawesome');
const skillDestination = path.join(os.homedir(), '.copilot', 'skills', 'local-fontawesome');
const projectConfig = path.join(projectRoot, '.local-fontawesome.json');
const userConfig = path.join(os.homedir(), '.local-fontawesome.json');

fs.mkdirSync(path.dirname(skillDestination), { recursive: true });
fs.cpSync(skillSource, skillDestination, { recursive: true, force: true });

console.log(`Installed skill: ${skillDestination}`);

if (fs.existsSync(projectConfig) && !fs.existsSync(userConfig)) {
  fs.copyFileSync(projectConfig, userConfig);
  console.log(`Installed user configuration: ${userConfig}`);
} else if (fs.existsSync(userConfig)) {
  console.log(`Kept existing user configuration: ${userConfig}`);
}

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const result = spawnSync(npmCommand, ['link'], {
  cwd: projectRoot,
  stdio: 'inherit'
});

if (result.error) {
  throw result.error;
}

if (result.status !== 0) {
  process.exitCode = result.status ?? 1;
  process.exit();
}

console.log('Installed global command: fa-search');
