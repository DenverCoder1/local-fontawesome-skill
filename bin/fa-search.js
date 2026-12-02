#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { formatSvgContents, readSvgContents, searchKit } = require('../lib/search');

const usage = `Usage:
  fa-search [search] <pattern> [options]
  fa-search show <icon-name> [options]

Search icon names, labels, and related keywords in a local Font Awesome kit.
The pattern is a case-insensitive regular expression by default.

Options:
  --kit <path>       Path to the Font Awesome kit
  --style <name>     Only include an SVG style directory (repeatable)
  --literal          Treat the pattern as literal text
  --details          Print icon, label, style, and path columns
  --contents         Print the full SVG contents instead of paths
  --json             Print detailed JSON output
  -h, --help         Show this help

Examples:
  fa-search "alarm|clock|time"
  fa-search "calendar" --style solid --style regular
  fa-search "arrow.*right" --details
  fa-search "clock" --style solid --contents
  fa-search show alarm-clock --style solid

The kit path defaults to FONTAWESOME_KIT_PATH or .local-fontawesome.json:
  { "kitPath": "/path/to/kit" }`;

function parseArguments(arguments_) {
  const options = {
    styles: [],
    literal: false,
    details: false,
    contents: false,
    json: false
  };
  const positionals = [];
  const flags = {
    '--help': 'help',
    '-h': 'help',
    '--literal': 'literal',
    '--details': 'details',
    '--contents': 'contents',
    '--content': 'contents',
    '--json': 'json'
  };

  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    const flag = flags[argument];

    if (flag) {
      options[flag] = true;
    } else if (argument === '--kit' || argument === '--style') {
      const value = arguments_[index + 1];
      if (!value) {
        throw new Error(`${argument} requires a value`);
      }
      index += 1;
      setValuedOption(options, argument, value);
    } else if (argument.startsWith('--kit=')) {
      setValuedOption(options, '--kit', argument.slice('--kit='.length));
    } else if (argument.startsWith('--style=')) {
      setValuedOption(options, '--style', argument.slice('--style='.length));
    } else if (argument.startsWith('-')) {
      throw new Error(`Unknown option: ${argument}`);
    } else {
      positionals.push(argument);
    }
  }

  if (positionals[0] === 'search' || positionals[0] === 'show') {
    options.command = positionals[0];
    positionals.shift();
  } else {
    options.command = 'search';
  }

  options.pattern = positionals.join(options.command === 'show' ? '-' : ' ');
  if (options.command === 'show') {
    options.literal = true;
  }
  return options;
}

function setValuedOption(options, option, value) {
  if (option === '--kit') {
    options.kit = value;
    return;
  }

  options.styles.push(...value.split(',').map((style) => style.trim()).filter(Boolean));
}

function readConfiguredKitPath() {
  const configPath = path.join(process.cwd(), '.local-fontawesome.json');

  if (!fs.existsSync(configPath)) {
    return undefined;
  }

  try {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    return config.kitPath;
  } catch (error) {
    throw new Error(`Unable to read ${configPath}: ${error.message}`);
  }
}

function resolveKitPath(options) {
  const kitPath = options.kit ?? process.env.FONTAWESOME_KIT_PATH ?? readConfiguredKitPath();
  if (!kitPath) {
    throw new Error(
      'Font Awesome kit path is not configured. Use --kit, FONTAWESOME_KIT_PATH, ' +
      'or .local-fontawesome.json.'
    );
  }
  return kitPath;
}

function findResults(options) {
  const kitPath = resolveKitPath(options);
  let results = searchKit(kitPath, options.pattern, options);

  if (options.command === 'show') {
    results = results.filter((result) => result.name === options.pattern);
    if (results.length > 1) {
      const styles = [...new Set(results.map((result) => result.style))].join(', ');
      throw new Error(
        `Icon "${options.pattern}" exists in multiple styles (${styles}). ` +
        'Add one --style option.'
      );
    }
  }

  return results;
}

function printResults(results, options) {
  if (options.json) {
    const output = options.contents || options.command === 'show'
      ? results.map((result) => ({ ...result, contents: readSvgContents(result) }))
      : results;
    console.log(JSON.stringify(output, null, 2));
  } else if (options.contents || options.command === 'show') {
    for (let index = 0; index < results.length; index += 1) {
      if (index > 0) {
        console.log();
      }
      const contents = options.command === 'show'
        ? readSvgContents(results[index])
        : formatSvgContents(results[index]);
      process.stdout.write(contents);
    }
  } else if (options.details) {
    for (const result of results) {
      console.log([result.name, result.label, result.style, result.path].join('\t'));
    }
  } else {
    for (const result of results) {
      console.log(result.path);
    }
  }
}

function run() {
  const options = parseArguments(process.argv.slice(2));

  if (options.help) {
    console.log(usage);
    return;
  }

  if (!options.pattern) {
    throw new Error(`A search pattern is required.\n\n${usage}`);
  }

  const results = findResults(options);
  printResults(results, options);

  if (results.length === 0) {
    console.error(`No SVG files matched "${options.pattern}".`);
    process.exitCode = 1;
  }
}

try {
  run();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 2;
}
