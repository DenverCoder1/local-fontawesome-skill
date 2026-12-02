'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  compilePattern,
  formatSvgContents,
  readSvgContents,
  searchKit
} = require('../lib/search');

function createKit() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fontawesome-search-'));
  fs.mkdirSync(path.join(root, 'metadata'));
  fs.mkdirSync(path.join(root, 'svgs', 'solid'), { recursive: true });
  fs.mkdirSync(path.join(root, 'svgs', 'regular'), { recursive: true });
  fs.mkdirSync(path.join(root, 'svgs', 'custom-icons'), { recursive: true });

  fs.writeFileSync(path.join(root, 'metadata', 'icons.json'), JSON.stringify({
    'alarm-clock': {
      label: 'Alarm Clock',
      search: {
        terms: ['alarm', 'reminder', 'timer']
      },
      aliases: {
        names: ['clock-alarm']
      }
    },
    calendar: {
      label: 'Calendar',
      search: {
        terms: ['date', 'schedule']
      }
    }
  }));

  for (const relativePath of [
    'svgs/solid/alarm-clock.svg',
    'svgs/regular/alarm-clock.svg',
    'svgs/solid/calendar.svg',
    'svgs/custom-icons/acme-calendar.svg'
  ]) {
    fs.writeFileSync(
      path.join(root, relativePath),
      `<svg data-path="${relativePath}"><path d="M0 0"/></svg>\n`
    );
  }

  return root;
}

test('matches names, labels, related keywords, and aliases case-insensitively', (t) => {
  const kitPath = createKit();
  t.after(() => fs.rmSync(kitPath, { recursive: true }));

  assert.equal(searchKit(kitPath, 'REMIND').length, 2);
  assert.equal(searchKit(kitPath, 'clock-alarm').length, 2);
  assert.equal(searchKit(kitPath, 'alarm clock').length, 2);
});

test('supports regex alternatives and style filters', (t) => {
  const kitPath = createKit();
  t.after(() => fs.rmSync(kitPath, { recursive: true }));

  const results = searchKit(kitPath, 'alarm|schedule', { styles: ['solid'] });
  assert.deepEqual(results.map(({ name, style }) => [name, style]), [
    ['alarm-clock', 'solid'],
    ['calendar', 'solid']
  ]);
});

test('searches custom icons when they have no metadata', (t) => {
  const kitPath = createKit();
  t.after(() => fs.rmSync(kitPath, { recursive: true }));

  const [result] = searchKit(kitPath, 'acme-cal');
  assert.equal(result.name, 'acme-calendar');
  assert.equal(result.label, 'Acme Calendar');
  assert.equal(result.style, 'custom-icons');
});

test('literal mode escapes regex syntax', () => {
  assert.equal(compilePattern('clock[1]', true).test('clock[1]'), true);
  assert.equal(compilePattern('clock[1]', true).test('clock1'), false);
});

test('invalid regular expressions produce a useful error', () => {
  assert.throws(() => compilePattern('['), /Invalid regular expression/);
});

test('returns the complete SVG file contents', (t) => {
  const kitPath = createKit();
  t.after(() => fs.rmSync(kitPath, { recursive: true }));

  const [result] = searchKit(kitPath, 'alarm-clock', { styles: ['solid'], literal: true });
  assert.equal(
    readSvgContents(result),
    '<svg data-path="svgs/solid/alarm-clock.svg"><path d="M0 0"/></svg>\n'
  );
});

test('labels SVG contents with the icon name for multi-result output', (t) => {
  const kitPath = createKit();
  t.after(() => fs.rmSync(kitPath, { recursive: true }));

  const [result] = searchKit(kitPath, 'alarm-clock', { styles: ['solid'], literal: true });
  assert.equal(
    formatSvgContents(result),
    '<!-- alarm-clock -->\n' +
    '<svg data-path="svgs/solid/alarm-clock.svg"><path d="M0 0"/></svg>\n'
  );
});
