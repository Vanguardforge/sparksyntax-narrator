import voices from './voices.json' with { type: 'json' };
import { chunks } from './narration.mjs';

const base = 'https://huggingface.co/rhasspy/piper-voices/resolve/58a8b9408e89ae616f72cdef2df05ebce43aa58d/';
const cacheName = 'narrator-voices-v1';
const key = lang => base + voices[lang].path;

export function sizeMB(lang) {
  return Math.round(voices[lang].bytes / 1e6);
}

export async function hasPack(lang) {
  const cache = await caches.open(cacheName);
  return (await cache.keys(key(lang))).length > 0;
}

export async function download(lang, signal, onProgress) {
  const { bytes, hash } = voices[lang];
  const response = await fetch(key(lang), { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('Download failed.');
  const reader = response.body.getReader();
  const data = new Uint8Array(bytes);
  let n = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    signal.throwIfAborted();
    if (n + value.length > bytes) {
      await reader.cancel();
      throw new Error('Voice verification failed.');
    }
    data.set(value, n);
    n += value.length;
    onProgress(Math.floor(n * 100 / bytes));
  }
  signal.throwIfAborted();
  if (n !== bytes) throw new Error('Voice verification failed.');
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  const sum = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
  if (sum !== hash) throw new Error('Voice verification failed.');
  const cache = await caches.open(cacheName);
  signal.throwIfAborted();
  await cache.put(key(lang), new Response(data));
}

let engine;
let language;
let context;

export function release() {
  engine?.terminate();
  engine = null;
  language = null;
}

export async function removePack(lang) {
  if (language === lang) release();
  const cache = await caches.open(cacheName);
  await cache.delete(key(lang));
}

function generate(lang, text, rate, signal) {
  if (lang !== language) release();
  if (!engine) {
    engine = new Worker('speech-worker.js', { type: 'module' });
    language = lang;
  }
  return new Promise((resolve, reject) => {
    function finish(error, data) {
      signal.removeEventListener('abort', abort);
      if (error) {
        release();
        reject(error);
      } else resolve(data);
    }
    const abort = () => finish(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    engine.onerror = () => finish(new Error('Speech engine could not start.'));
    engine.onmessage = ({ data }) => finish(data.error ? new Error(data.error) : null, data);
    engine.postMessage({ text, lang, rate, cacheName, key: key(lang) });
  });
}

export async function sayOffline(text, lang, rate, signal, onStart) {
  context ??= new AudioContext();
  if (context.state === 'suspended') {
    await Promise.race([context.resume(), new Promise(resolve => setTimeout(resolve, 800))]);
    if (context.state !== 'running') throw new DOMException('Audio blocked.', 'NotAllowedError');
  }
  let played = false;
  for (const part of chunks(text, lang, 210)) {
    signal.throwIfAborted();
    if (!part.trim()) continue;
    const samples = await generate(lang, part, rate, signal);
    signal.throwIfAborted();
    if (!samples.length) continue;
    const buffer = context.createBuffer(1, samples.length, voices[lang].rate);
    buffer.copyToChannel(samples, 0);
    const sound = context.createBufferSource();
    sound.buffer = buffer;
    sound.connect(context.destination);
    if (!played) onStart();
    played = true;
    await new Promise(resolve => {
      const stop = () => sound.stop();
      signal.addEventListener('abort', stop, { once: true });
      sound.onended = () => {
        signal.removeEventListener('abort', stop);
        sound.disconnect();
        resolve();
      };
      sound.start();
    });
  }
  if (!played) throw new DOMException('Empty speech.', 'DataError');
}
