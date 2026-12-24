import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const directory = new URL('../dist/', import.meta.url);
const assets = {};
const hash = content => createHash('sha256').update(content).digest('hex').slice(0, 12);

for (const extension of ['css', 'js']) {
  const source = new URL('site.' + extension, directory);
  const output = execFileSync('esbuild', [fileURLToPath(source), '--minify'], {
    maxBuffer: 1024 * 1024
  });
  const filename = 'site.' + hash(output) + '.min.' + extension;
  writeFileSync(new URL(filename, directory), output);
  assets[extension] = filename;
}

for (const filename of readdirSync(directory).filter(name => name.endsWith('.html'))) {
  const page = new URL(filename, directory);
  const html = readFileSync(page, 'utf8');
  writeFileSync(page, html.replace(/site(?:\.[a-f0-9]{12}\.min)?\.(css|js)(?:\?v=\d+)?(?=")/g,
    (_, extension) => assets[extension]));
}

const worker = new URL('sw.js', directory);
const version = hash(JSON.stringify(assets));
const script = readFileSync(worker, 'utf8')
  .replace(/mukunda-(static|pages)-[a-z0-9]+/g, (_, type) => 'mukunda-' + type + '-' + version)
  .replace(/site(?:\.[a-f0-9]{12}\.min)?\.(css|js)(?:\?v=\d+)?(?=')/g,
    (_, extension) => assets[extension]);
writeFileSync(worker, script);
