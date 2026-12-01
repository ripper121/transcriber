import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const placeholder = '__APP_VERSION__';
const commitCount = execFileSync('git', ['rev-list', '--count', 'HEAD'], { encoding: 'utf8' }).trim();
const version = `1.${commitCount}`;
const targets = ['index.html', 'service-worker.js'];
const checkOnly = process.argv.includes('--check');

for (const target of targets) {
  const path = resolve(target);
  const source = readFileSync(path, 'utf8');
  if (!source.includes(placeholder)) throw new Error(`${target} does not contain ${placeholder}`);
  if (!checkOnly) writeFileSync(path, source.replaceAll(placeholder, version));
}

console.log(`FckVoiceMsg v${version}${checkOnly ? ' is ready to stamp' : ' stamped'}`);
