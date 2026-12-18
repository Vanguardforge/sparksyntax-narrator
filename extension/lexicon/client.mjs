// Both clients ship this reader and the same generated data. No network or app state.
export const languages = ['en', 'es', 'fr', 'de', 'pt', 'it'];
export const subjects = {
  en: ['I', 'you', 'he / she / it', 'we', 'you (plural)', 'they'],
  es: ['yo', 'tú', 'él / ella / usted', 'nosotros / nosotras', 'vosotros / vosotras', 'ellos / ellas / ustedes'],
  fr: ['je', 'tu', 'il / elle / on', 'nous', 'vous', 'ils / elles'],
  de: ['ich', 'du', 'er / sie / es', 'wir', 'ihr', 'sie (plural) / Sie'],
  pt: ['eu', 'tu', 'ele / ela / você', 'nós', 'vós', 'eles / elas / vocês'],
  it: ['io', 'tu', 'lui / lei / Lei', 'noi', 'voi', 'loro']
};
export const normalize = s => s.normalize('NFC').toLowerCase().replace(/’|&#39;/gu, "'").trim().replace(/\s+/gu, ' ');

export function createDictionary(core, verbs) {
  if (core.format !== 3 || core.sha256 !== verbs.sha256) throw new Error('Incompatible dictionary files');
  const indexes = new Map();
  const entries = core.rows.map(([id, pos, meaning, selection, frequency, ...terms]) => ({
    id, pos, meaning, selection, frequency,
    words: Object.fromEntries(languages.map((l, i) => [l, terms[i]]))
  }));

  function table(lang, lemma) {
    const key = normalize(lemma);
    return languages.includes(lang) && Object.hasOwn(verbs.tables[lang], key) ? verbs.tables[lang][key] : null;
  }
  function index(lang) {
    if (!languages.includes(lang)) throw new RangeError('Unsupported dictionary language');
    if (indexes.has(lang)) return indexes.get(lang);
    const heads = new Map(), forms = new Map();
    for (const entry of entries) {
      const key = normalize(entry.words[lang]);
      if (!heads.has(key)) heads.set(key, []);
      heads.get(key).push(entry);
    }
    for (const [lemma, tenses] of Object.entries(verbs.tables[lang])) {
      for (const [tense, slots] of Object.entries(tenses)) {
        slots.forEach((variants, i) => {
          for (const spelling of variants) {
            const key = normalize(spelling);
            if (!forms.has(key)) forms.set(key, []);
            const list = forms.get(key);
            let reading = list.find(r => r.lemma === lemma && r.tense === tense);
            if (!reading) {
              reading = {lemma, tense, subjects: []};
              list.push(reading);
            }
            const name = subjects[lang][i];
            if (!reading.subjects.includes(name)) reading.subjects.push(name);
          }
        });
      }
    }
    for (const [kind, groups] of Object.entries(verbs.variants[lang])) {
      for (const [row, ...spellings] of groups) {
        const lemma = normalize(entries[row].words[lang]);
        for (const spelling of spellings) {
          const key = normalize(spelling);
          if (!forms.has(key)) forms.set(key, []);
          forms.get(key).push({lemma, kind, subjects: []});
        }
      }
    }
    indexes.set(lang, {heads, forms});
    return {heads, forms};
  }

  function lookup(lang, text) {
    const key = normalize(text);
    const {heads, forms} = index(lang);
    const hits = new Map();
    for (const entry of heads.get(key) || []) hits.set(entry.id, {entry, readings: [], direct: true});
    for (const reading of forms.get(key) || []) {
      for (const entry of heads.get(reading.lemma) || []) {
        if (reading.kind === 'variant' ? entry.pos === 'verb' : entry.pos !== 'verb') continue;
        if (!hits.has(entry.id)) hits.set(entry.id, {entry, readings: [], direct: false});
        hits.get(entry.id).readings.push(reading);
      }
    }
    return [...hits.values()];
  }
  return {entries, lookup, table};
}
