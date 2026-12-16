import * as ort from './vendor/onnxruntime-web/dist/ort.wasm.min.mjs';
import { initialize, setVoice, getPhonemes } from './vendor/espeak-phonemizer/src/espeak.mjs';
import voices from './voices.json' with { type: 'json' };
import ids from './phonemes-es.json' with { type: 'json' };
import englishIds from './phonemes-en.json' with { type: 'json' };

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('./vendor/onnxruntime-web/dist/', import.meta.url).href;
let session;

async function load({ lang, cacheName, key }) {
  const cache = await caches.open(cacheName);
  const model = await cache.match(key);
  if (!model) throw new Error('The voice download is missing.');
  const path = new URL('./vendor/espeak-phonemizer/dist/', import.meta.url).href;
  await initialize(path);
  await setVoice(lang === 'en' ? 'en-us' : voices[lang].voice);
  session = await ort.InferenceSession.create(await model.arrayBuffer(), { executionProviders: ['wasm'] });
}

async function synthesize({ lang, rate, text }) {
  const map = lang === 'en' ? englishIds : ids;
  const phonemes = getPhonemes(text).map(p => p.phonemes + (p.terminator || '')).join(' ');
  if (!phonemes.trim()) return new Float32Array();
  // Piper expects a start token, padding between phonemes and an end token.
  const tokens = [...map['^'], ...map._];
  for (const phone of phonemes.normalize('NFD')) {
    if (map[phone]) tokens.push(...map[phone], ...map._);
  }
  tokens.push(...map['$']);
  const { noise_scale, length_scale, noise_w } = voices[lang].inference;
  const result = await session.run({
    input: new ort.Tensor('int64', BigInt64Array.from(tokens, BigInt), [1, tokens.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.of(BigInt(tokens.length)), [1]),
    scales: new ort.Tensor('float32', Float32Array.of(noise_scale, length_scale / rate, noise_w), [3]),
  });
  return result[session.outputNames[0]].data.slice();
}

self.onmessage = async ({ data }) => {
  try {
    if (!session) await load(data);
    const audio = await synthesize(data);
    self.postMessage(audio, [audio.buffer]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
