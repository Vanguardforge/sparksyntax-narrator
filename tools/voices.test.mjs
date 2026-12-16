import test from 'node:test';
import assert from 'node:assert/strict';
import { initialize, setVoice, getPhonemes } from '../extension/vendor/espeak-phonemizer/src/espeak.mjs';
import voices from '../extension/voices.json' with { type: 'json' };

test('packaged dictionaries cover all six languages without a network request', async () => {
  const samples = { en: 'Hello', es: 'Hola', de: 'Guten Tag', it: 'Ciao', pt: 'Olá', fr: 'Bonjour' };
  await initialize();
  for (const [code, { voice }] of Object.entries(voices)) {
    await setVoice(code === 'en' ? 'en-us' : voice);
    assert.ok(getPhonemes(samples[code]).some(p => p.phonemes.trim()), code);
  }
});
