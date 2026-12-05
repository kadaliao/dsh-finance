// The READMEs' workflow catalogs are generated from lib/guide.mjs; this keeps them from drifting apart.
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

for (const [file, lang] of [['README.md', 'zh'], ['README.en.md', 'en']]) {
  test(`${file} carries the current workflow catalog`, () => {
    const text = readFileSync(join(root, file), 'utf8');
    const start = text.indexOf(`<!-- catalog:start · node scripts/catalog-md.mjs ${lang} -->\n`);
    const end = text.indexOf('<!-- catalog:end -->');
    assert.ok(start >= 0 && end > start, `${file} has the catalog markers`);
    const inside = text.slice(text.indexOf('\n', start) + 1, end);
    const fresh = execFileSync(process.execPath, [join(root, 'scripts/catalog-md.mjs'), lang], { encoding: 'utf8' });
    assert.equal(inside, fresh, `regenerate with: node scripts/catalog-md.mjs ${lang}`);
  });

  test(`${file} shows screenshots that exist`, () => {
    const text = readFileSync(join(root, file), 'utf8');
    const shots = [...text.matchAll(/raw\.githubusercontent\.com\/kadaliao\/dsh-finance\/main\/(docs\/[\w.-]+\.png)/g)].map((m) => m[1]);
    assert.ok(shots.length >= 6);
    for (const shot of shots) {
      readFileSync(join(root, shot));
      assert.equal(shot.startsWith('docs/en-'), lang === 'en', `${file} uses its own language's ${shot}`);
    }
  });
}
