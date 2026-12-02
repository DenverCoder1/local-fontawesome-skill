'use strict';

const fs = require('node:fs');
const path = require('node:path');

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

function compilePattern(pattern, literal) {
  const source = literal ? escapeRegExp(pattern) : pattern;

  try {
    return new RegExp(source, 'iu');
  } catch (error) {
    throw new Error(`Invalid regular expression "${pattern}": ${error.message}`);
  }
}

function humanizeName(name) {
  return name
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function collectSvgFiles(directory) {
  const files = [];

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectSvgFiles(entryPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.svg')) {
      files.push(entryPath);
    }
  }

  return files;
}

function iconSearchTerms(name, icon = {}) {
  const terms = [name, name.replaceAll('-', ' '), icon.label, ...(icon.search?.terms ?? [])];
  const aliasNames = icon.aliases?.names ?? [];

  terms.push(...aliasNames);
  return [...new Set(terms.filter((term) => typeof term === 'string' && term.length > 0))];
}

function readIconMetadata(kitPath) {
  const metadataPath = path.join(kitPath, 'metadata', 'icons.json');

  if (!fs.existsSync(metadataPath)) {
    return {};
  }

  return JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
}

function searchKit(kitPath, pattern, options = {}) {
  const resolvedKitPath = path.resolve(kitPath);
  const svgRoot = path.join(resolvedKitPath, 'svgs');

  if (!fs.existsSync(svgRoot) || !fs.statSync(svgRoot).isDirectory()) {
    throw new Error(`No svgs directory found in Font Awesome kit: ${resolvedKitPath}`);
  }

  const expression = compilePattern(pattern, options.literal === true);
  const metadata = readIconMetadata(resolvedKitPath);
  const styles = options.styles?.length
    ? new Set(options.styles.map((style) => style.toLowerCase()))
    : null;
  const results = [];

  for (const svgPath of collectSvgFiles(svgRoot)) {
    const relativePath = path.relative(svgRoot, svgPath);
    const pathParts = relativePath.split(path.sep);
    const style = pathParts[0];

    if (styles && !styles.has(style.toLowerCase())) {
      continue;
    }

    const name = path.basename(svgPath, '.svg');
    const icon = metadata[name];
    const terms = iconSearchTerms(name, icon);
    const matches = terms.filter((term) => expression.test(term));

    if (matches.length === 0) {
      continue;
    }

    results.push({
      name,
      label: icon?.label ?? humanizeName(name),
      style,
      keywords: terms.filter((term) => term !== name && term !== icon?.label),
      matched: matches,
      path: svgPath
    });
  }

  results.sort((left, right) =>
    left.name.localeCompare(right.name) ||
    left.style.localeCompare(right.style) ||
    left.path.localeCompare(right.path)
  );

  return results;
}

function readSvgContents(result) {
  return fs.readFileSync(result.path, 'utf8');
}

function formatSvgContents(result) {
  return `<!-- ${result.name} -->\n${readSvgContents(result)}`;
}

module.exports = {
  collectSvgFiles,
  compilePattern,
  formatSvgContents,
  iconSearchTerms,
  readSvgContents,
  searchKit
};
