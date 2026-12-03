'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function readConfigKitPath(configPath, homeDirectory = os.homedir()) {
  let config;

  try {
    config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (error) {
    throw new Error(`Unable to read ${configPath}: ${error.message}`);
  }

  if (typeof config.kitPath !== 'string' || config.kitPath.trim() === '') {
    throw new Error(`Unable to read ${configPath}: "kitPath" must be a non-empty string`);
  }

  return path.resolve(path.dirname(configPath), expandHomePath(config.kitPath, homeDirectory));
}

function expandHomePath(kitPath, homeDirectory) {
  if (kitPath === '~') {
    return homeDirectory;
  }

  if (kitPath.startsWith(`~${path.sep}`)) {
    return path.join(homeDirectory, kitPath.slice(2));
  }

  return kitPath;
}

function findConfiguredKitPath(startDirectory, homeDirectory = os.homedir()) {
  let directory = path.resolve(startDirectory);

  while (true) {
    const configPath = path.join(directory, '.local-fontawesome.json');
    if (fs.existsSync(configPath)) {
      return readConfigKitPath(configPath, homeDirectory);
    }

    const parent = path.dirname(directory);
    if (parent === directory) {
      break;
    }
    directory = parent;
  }

  const userConfigPath = path.join(homeDirectory, '.local-fontawesome.json');
  return fs.existsSync(userConfigPath)
    ? readConfigKitPath(userConfigPath, homeDirectory)
    : undefined;
}

function resolveKitPath(options, {
  cwd = process.cwd(),
  env = process.env,
  homeDirectory = os.homedir()
} = {}) {
  const configuredPath = options.kit ?? env.FONTAWESOME_KIT_PATH;
  const kitPath = configuredPath
    ? path.resolve(cwd, expandHomePath(configuredPath, homeDirectory))
    : findConfiguredKitPath(cwd, homeDirectory);

  if (!kitPath) {
    throw new Error(
      'Font Awesome kit path is not configured. Use --kit, FONTAWESOME_KIT_PATH, ' +
      'a project .local-fontawesome.json, or ~/.local-fontawesome.json.'
    );
  }

  return kitPath;
}

module.exports = {
  findConfiguredKitPath,
  readConfigKitPath,
  resolveKitPath
};
