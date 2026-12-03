'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { findConfiguredKitPath, resolveKitPath } = require('../lib/config');

function createDirectories(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fontawesome-config-'));
  const home = path.join(root, 'home');
  const project = path.join(home, 'projects', 'example', 'nested');
  fs.mkdirSync(project, { recursive: true });
  t.after(() => fs.rmSync(root, { recursive: true }));
  return { home, project, root };
}

test('resolves command-line and environment kit paths before configuration files', (t) => {
  const { home, project } = createDirectories(t);

  assert.equal(
    resolveKitPath({ kit: 'argument-kit' }, {
      cwd: project,
      env: { FONTAWESOME_KIT_PATH: 'environment-kit' },
      homeDirectory: home
    }),
    path.join(project, 'argument-kit')
  );
  assert.equal(
    resolveKitPath({}, {
      cwd: project,
      env: { FONTAWESOME_KIT_PATH: 'environment-kit' },
      homeDirectory: home
    }),
    path.join(project, 'environment-kit')
  );
});

test('finds project configuration in a parent directory', (t) => {
  const { home, project } = createDirectories(t);
  const projectRoot = path.resolve(project, '..', '..');
  fs.writeFileSync(
    path.join(projectRoot, '.local-fontawesome.json'),
    JSON.stringify({ kitPath: './kit' })
  );

  assert.equal(
    findConfiguredKitPath(project, home),
    path.join(projectRoot, 'kit')
  );
});

test('falls back to user configuration outside the project', (t) => {
  const { home, project } = createDirectories(t);
  fs.writeFileSync(
    path.join(home, '.local-fontawesome.json'),
    JSON.stringify({ kitPath: '~/fontawesome-kit' })
  );

  assert.equal(
    resolveKitPath({}, { cwd: project, env: {}, homeDirectory: home }),
    path.join(home, 'fontawesome-kit')
  );
});

test('rejects invalid configuration with its path', (t) => {
  const { home, project } = createDirectories(t);
  const configPath = path.join(project, '.local-fontawesome.json');
  fs.writeFileSync(configPath, '{}');

  assert.throws(
    () => resolveKitPath({}, { cwd: project, env: {}, homeDirectory: home }),
    new RegExp(`"kitPath" must be a non-empty string`)
  );
});
