import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { minify } from 'html-minifier-terser';
import { transform } from 'esbuild';

const source = new URL('../dist/', import.meta.url);
const output = new URL('../production/', import.meta.url);
// This directory contains only generated release files.
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

async function scriptAsset(code) {
  const result = await transform(code, { minify: true });
  const hash = createHash('sha256').update(result.code).digest('hex').slice(0, 12);
  const name = 'page.' + hash + '.min.js';
  await writeFile(new URL(name, output), result.code);
  return name;
}

const names = await readdir(source);
const activeAssets = new Set();
for (const name of names.filter(name => name.endsWith('.html'))) {
  let html = await readFile(new URL(name, source), 'utf8');
  for (const match of html.matchAll(/site\.[a-f0-9]{12}\.min\.(?:css|js)/g)) activeAssets.add(match[0]);

  for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    const asset = await scriptAsset(match[1]);
    html = html.replace(match[0], '<script src="' + asset + '"></script>');
  }

  const handlers = [];
  html = html.replace(/\bon(click|submit)="([^"]+)"/g, (_, event, code) => {
    const marker = 'data-mukunda-' + event + '-' + handlers.length;
    handlers.push('document.querySelector("[' + marker + ']")?.addEventListener("' +
      event + '", function(event) { ' + code + ' });');
    return marker + '=""';
  });
  if (handlers.length) {
    const asset = await scriptAsset(handlers.join('\n'));
    html = html.replace('</body>', '<script src="' + asset + '"></script></body>');
  }

  const compact = await minify(html, { collapseWhitespace: true, conservativeCollapse: true, removeComments: true });
  await writeFile(new URL(name, output), compact);
}

for (const name of names) {
  const publish = activeAssets.has(name) || name === 'sw.js'
    || (/\.(webp|jpg|png|ico|svg)$/.test(name) && !name.endsWith('-editorial.jpg'));
  if (publish) await copyFile(new URL(name, source), new URL(name, output));
}

try {
  const videosDir = new URL('videos/', source);
  const videoNames = (await readdir(videosDir)).filter(name => /\.(mp4|webm)$/i.test(name));
  if (videoNames.length) {
    await mkdir(new URL('videos/', output), { recursive: true });
    for (const v of videoNames) {
      await copyFile(new URL(v, videosDir), new URL('videos/' + v, output));
    }
  }
} catch (_) {}

const cacheHeaders = await readFile(new URL('_headers', source), 'utf8');
const securityHeaders = await readFile(new URL('security-headers.txt', import.meta.url), 'utf8');
await writeFile(new URL('_headers', output), cacheHeaders.trimEnd() + '\n\n' + securityHeaders);
