import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { zipSync } from 'fflate';
import manifest from './extension/manifest.json' with { type: 'json' };
import pkg from './package.json' with { type: 'json' };

const root = import.meta.dirname;
const ext = join(root, 'extension');
if (manifest.version !== pkg.version) throw new Error('Package and manifest versions must match.');

// Explicit allowlist. Developer files, model weights and stale build products never enter the ZIP.
const files = [
  'manifest.json', ...Object.values(manifest.icons), 'icons/ember-headphones.png', 'panel.html', 'panel.css', 'panel.js',
  'dictionary.mjs', 'credits.html', 'lexicon/checksums.json',
  'worker.js', 'narration.mjs', 'offline.mjs', 'speech-worker.js', 'voices.json',
  'phonemes-es.json', 'phonemes-en.json',
];

const dictionary = JSON.parse(await readFile(join(ext,'lexicon/checksums.json'),'utf8'));
for (const path of ['client.mjs','core.json','verbs.json','WORLD_ATTRIBUTION.md','world.lock.json',
                    'es/ATTRIBUTION.md','es/fuentes.json','es/sources.lock.json','DICTIONARY.md']) {
  const name = 'lexicon/' + path;
  const data = (await readFile(join(ext,name),'utf8')).replaceAll('\r\n','\n');
  if (createHash('sha256').update(data).digest('hex') !== dictionary[path]) {
    throw new Error('Unexpected dictionary file ' + name);
  }
  files.push(name);
}

async function include(name, source) {
  const output = join(ext, name);
  await mkdir(dirname(output), { recursive: true });
  await copyFile(join(root, source), output);
  files.push(name);
}

async function vendor(name, paths) {
  for (const path of paths) {
    await include('vendor/' + name + '/' + path, 'node_modules/' + name + '/' + path);
  }
}
await vendor('onnxruntime-web', [
  'dist/ort.wasm.min.mjs', 'dist/ort-wasm-simd-threaded.mjs', 'dist/ort-wasm-simd-threaded.wasm',
]);
await include('vendor/onnxruntime-web/LICENSE', 'ONNX-LICENSE.txt');
await vendor('espeak-phonemizer', [
  'LICENSE', 'THIRD_PARTY_NOTICES.md', 'BUILDING.md', 'src/espeak.mjs', 'src/constants.mjs',
  'dist/wasm/espeak-ng.mjs', 'dist/wasm/espeak-ng.wasm',
  'dist/data/core.data', 'dist/data/bundle-1.data', 'dist/data/bundle-2.data',
]);
// Chrome Web Store rejects a second manifest.json anywhere in the ZIP.
await include('vendor/espeak-phonemizer/dist/data/dictionaries.json',
  'node_modules/espeak-phonemizer/dist/data/manifest.json');
const loader = join(ext, 'vendor/espeak-phonemizer/src/espeak.mjs');
const original = await readFile(loader, 'utf8');
if (!original.includes('/manifest.json')) throw new Error('Check the eSpeak index path.');
await writeFile(loader, '// Modified 2026-12-16 by VanguardForge: rename the dictionary index.\n' +
  original.replaceAll('manifest.json', 'dictionaries.json'));
if (files.filter(file => /(^|\/)manifest\.json$/i.test(file)).length !== 1 || !files.includes('manifest.json')) {
  throw new Error('The ZIP must contain only the root manifest.json.');
}
await include('vendor/NOTICES.md', 'NOTICES.md');
await include('vendor/LICENSE.txt', 'LICENSE');
if (process.argv.includes('--zip')) {
  const inputs = {};
  for (const name of files.sort()) {
    const data = await readFile(join(ext, name));
    inputs[name] = /\.(m?js|css|html|json|md)$/.test(name)
      ? Buffer.from(data.toString('utf8').replaceAll('\r\n', '\n')) : data;
  }
  const archive = zipSync(inputs, { level: 7, mtime: new Date(2020, 0, 1) });
  const release = join(root, 'release');
  const filename = 'SparkSyntax-Narrator-' + manifest.version + '.zip';
  await mkdir(release, { recursive: true });
  await writeFile(join(release, filename), archive);
  const digest = createHash('sha256').update(archive).digest('hex');
  await writeFile(join(release, filename + '.sha256'), digest + '  ' + filename + '\n');
  console.log(filename, files.length + ' files', digest);
}
