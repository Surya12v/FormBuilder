import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const srcDir = path.join(root, 'src');

const excludedDirs = [];
const printedPaths = [];

const namedColours = new Set([
  'white', 'black', 'red', 'gray', 'grey', 'blue', 'green', 'orange',
  'yellow', 'purple', 'pink', 'silver', 'lightgray', 'lightgrey',
  'darkgray', 'darkgrey', 'brown', 'maroon', 'navy', 'teal', 'lime',
  'olive', 'cyan', 'magenta', 'beige', 'gold',
]);
const allowedValues = new Set(['transparent', 'currentcolor', 'inherit', 'initial', 'unset']);

const findings = new Map();
let total = 0;

const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (
        !excludedDirs.some((excluded) => full === excluded || full.startsWith(`${excluded}${path.sep}`)) &&
        !printedPaths.some((printed) => full === printed || full.startsWith(`${printed}${path.sep}`))
      ) walk(full);
    } else if (/\.(css|js|jsx)$/.test(entry.name)) {
      if (
        path.basename(full) !== 'tokens.js' &&
        !printedPaths.some((printed) => full === printed || full.startsWith(`${printed}${path.sep}`))
      ) files.push(full);
    }
  }
};
walk(srcDir);

const add = (file, line, literal) => {
  const rel = path.relative(root, file).replaceAll(path.sep, '/');
  const key = `${rel}:${line}: ${literal}`;
  if (!findings.has(rel)) findings.set(rel, []);
  findings.get(rel).push({ line, literal, key });
  total += 1;
};

for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const lines = source.split(/\r?\n/);
  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    let stripped = line;

    if (/fill\s*=\s*["']none["']/.test(stripped) || /url\(#[^)]+\)/.test(stripped)) {
      stripped = stripped.replace(/fill\s*=\s*["']none["']|url\(#[^)]+\)/gi, '');
    }

    const hexPattern = /(^|[^A-Za-z0-9_])#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})(?![A-Za-z0-9])/g;
    for (const match of stripped.matchAll(hexPattern)) {
      add(file, lineNumber, `#${match[2]}`);
    }

    for (const match of stripped.matchAll(/\b(rgba?|hsla?)\([^)]*\)/gi)) {
      // rgba(${data.r}, …) is built from user-configured data (e.g. Service Portal colours): dynamic, allowed.
      if (match[0].includes('${')) continue;
      add(file, lineNumber, match[0]);
    }

    const tailwindPattern = /\b(?:bg|text|border|ring|from|to|via|fill|stroke|divide|outline|shadow)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d+)?\b/g;
    for (const match of stripped.matchAll(tailwindPattern)) add(file, lineNumber, match[0]);

    const valuePattern = new RegExp(`(?:color|background(?:-color)?|border(?:-(?:top|right|bottom|left)-)?color|fill|stroke|outline(?:-color)?|ring(?:-color)?|shadow)\\s*(?:[:=]\\s*)['"](${[...namedColours].join('|')})['"]`, 'gi');
    for (const match of stripped.matchAll(valuePattern)) {
      const name = match[1].toLowerCase();
      if (!allowedValues.has(name)) add(file, lineNumber, name);
    }

    const cssValuePattern = /(?:^\s*|[;{]\s*)([a-z-]+)\s*:\s*([^;{}]+)(?:[;}]|$)/gi;
    for (const match of stripped.matchAll(cssValuePattern)) {
      const value = match[2].trim();
      const named = value.match(/^(['"]?)(white|black|red|gray|grey|blue|green|orange|yellow|purple|pink|silver|lightgray|lightgrey|darkgray|darkgrey|brown|maroon|navy|teal|lime|olive|cyan|magenta|beige|gold)\1$/i);
      if (named && !allowedValues.has(named[2].toLowerCase())) add(file, lineNumber, named[2]);
    }

    for (const match of stripped.matchAll(/\b(?:color|backgroundColor|borderColor)\s*[:=]\s*['"]([^"']+)['"]/gi)) {
      const name = match[1].toLowerCase();
      if (namedColours.has(name) && !allowedValues.has(name)) add(file, lineNumber, name);
    }
  });
}

const sorted = [...findings.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

if (total) {
  console.error(`Hard-coded colours found: ${total}`);
  for (const [file, entries] of sorted) {
    console.error(`${file}: ${entries.length}`);
    for (const entry of entries) console.error(`  ${entry.line}: ${entry.literal}`);
  }
  process.exit(1);
}

console.log('check:colors passed: 0 hard-coded colours (automation exclusions applied).');
