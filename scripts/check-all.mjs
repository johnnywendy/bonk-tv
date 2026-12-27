#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function walkJs(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJs(full, out);
    else if (/\.(js|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const files = [
  path.join(root, 'server.js'),
  ...walkJs(path.join(root, 'server')),
  ...walkJs(path.join(root, 'public', 'js')),
  ...(fs.existsSync(path.join(root, 'tests')) ? walkJs(path.join(root, 'tests')) : []),
];

let failed = 0;
for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    failed++;
    console.error(`SYNTAX ERROR in ${path.relative(root, file)}:`);
    console.error(err.stderr?.toString() || err.message);
  }
}

if (failed > 0) {
  console.error(`\n❌ ${failed} file(s) failed syntax check.`);
  process.exit(1);
}

console.log(`✅ All ${files.length} JS/MJS files passed node --check!`);
