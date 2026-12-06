#!/usr/bin/env node
// Cuts a release: tests, bumps the version, commits, tags, pushes and publishes to npm.
//   npm run release -- patch "what changed"      (or minor / major / 1.2.3)
//   npm run release                               publish the version already in package.json
// The commit reads "DSH Finance <version>: <what changed>". npm publish opens the browser
// to confirm with your passkey.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' });
const out = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();
const fail = (msg) => {
  console.error(`release: ${msg}`);
  process.exit(1);
};
const pkg = () => {
  try {
    return JSON.parse(readFileSync('package.json', 'utf8'));
  } catch (err) {
    return fail(`cannot read package.json (${err.message}); run from the repository root`);
  }
};

const [bump, ...words] = process.argv.slice(2);
const note = words.join(' ').trim();
if (bump && !/^(patch|minor|major|\d+\.\d+\.\d+(-[\w.]+)?)$/.test(bump)) {
  fail(`unknown bump "${bump}"; use patch, minor, major or a version like 1.2.3`);
}

// Start from a clean main that matches GitHub.
if (out('git', ['status', '--porcelain'])) fail('commit or stash your changes first');
if (out('git', ['branch', '--show-current']) !== 'main') fail('switch to main first');
run('git', ['fetch', '--quiet', 'origin']);
if (out('git', ['rev-parse', 'HEAD']) !== out('git', ['rev-parse', 'origin/main'])) {
  fail('main and origin/main differ; pull or push first');
}

if (bump) {
  run('npm', ['version', bump, '--no-git-tag-version']);
  const next = pkg().version;
  const client = readFileSync('client.js', 'utf8');
  const updated = client.replace(/(const VERSION = ')[^']*(';)/, `$1${next}$2`);
  if (updated === client && !client.includes(`const VERSION = '${next}';`)) {
    fail('could not update const VERSION in client.js');
  }
  writeFileSync('client.js', updated);
  run('npm', ['test']);
  const message = note ? `DSH Finance ${next}: ${note}` : `DSH Finance ${next}`;
  run('git', ['add', 'package.json', 'client.js']);
  run('git', ['commit', '-m', message]);
  run('git', ['tag', `v${next}`]);
} else {
  run('npm', ['test']);
}

const { name, version: v } = pkg();
let published = [];
try {
  published = JSON.parse(out('npm', ['view', name, 'versions', '--json']));
} catch {
  // Not on npm yet.
}
if ([].concat(published).includes(v)) fail(`${name}@${v} is already on npm; pass patch, minor or major`);

// npm version tags the commit itself; tag here when publishing a version bumped by hand.
if (!out('git', ['tag', '--list', `v${v}`])) run('git', ['tag', `v${v}`]);
run('git', ['push', '--follow-tags', 'origin', 'main']);

run('npm', ['publish', '--access', 'public', '--auth-type=web']);
console.log(`\nreleased ${name}@${v}; npm may take a minute or two to show it as latest.`);
