export const languages = {
  en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese',
};

export function nativeVoices(voices, language) {
  return voices.filter(voice =>
    !voice.remote && !voice.extensionId && voice.voiceName &&
    voice.lang?.toLowerCase().split(/[-_]/)[0] === language
  );
}

// Keep sentence boundaries where possible and never split a surrogate pair.
export function chunks(text, language, limit = 900) {
  const segments = new Intl.Segmenter(language, { granularity: 'sentence' });
  const parts = [];
  let current = '';
  for (const { segment } of segments.segment(text)) {
    if (current && current.length + segment.length > limit) {
      parts.push(current);
      current = '';
    }
    current += segment;
    while (current.length > limit) {
      let split = current.lastIndexOf(' ', limit - 1) + 1;
      if (split < limit / 2) split = limit;
      if (/[\uD800-\uDBFF]/.test(current[split - 1])) split--;
      parts.push(current.slice(0, split));
      current = current.slice(split);
    }
  }
  if (current) parts.push(current);
  return parts;
}

async function createModel(api, options, signal, status) {
  const availability = api ? await api.availability(options) : 'unavailable';
  if (availability === 'unavailable') {
    throw new Error('Chrome cannot use this model here. Check Chrome updates and your language settings.');
  }
  signal.throwIfAborted();
  if (availability !== 'available') {
    status('Setting up the local model… Chrome may download a language pack the first time.');
  }
  return api.create({
    ...options,
    signal,
    monitor(monitor) {
      monitor.addEventListener('downloadprogress', event => {
        if (!signal.aborted) status('Preparing the local model… ' + Math.round(event.loaded * 100) + '%');
      });
    },
  });
}

export async function translate(text, from, to, signal, status) {
  if (from === 'auto') {
    status('Detecting the original language…');
    const detector = await createModel(globalThis.LanguageDetector, {}, signal, status);
    try {
      const [best] = await detector.detect(text, { signal });
      if (!best || best.confidence < 0.65 || best.detectedLanguage === 'und') {
        throw new Error('Choose the original language above. Chrome could not identify this passage confidently.');
      }
      from = best.detectedLanguage;
    } finally {
      detector.destroy();
    }
  }

  if (from === to) return text;
  status('Preparing translation…');
  const model = await createModel(globalThis.Translator, {
    sourceLanguage: from, targetLanguage: to,
  }, signal, status);
  try {
    const parts = chunks(text, from);
    const translated = [];
    for (const part of parts) {
      signal.throwIfAborted();
      status('Translating on device… ' + (translated.length + 1) + ' / ' + parts.length);
      translated.push(await model.translate(part, { signal }));
    }
    return translated.join(' ').trim();
  } finally {
    model.destroy();
  }
}
