import {createDictionary, subjects, languages as codes} from './lexicon/client.mjs';
import {languages} from './narration.mjs';

const labels = {noun:'Noun', verb:'Verb', adj:'Adjective', adv:'Adverb'};
const tenses = {present:'Present', past:'Past', preterite:'Past', future:'Future', imperfect:'Past (imperfect)'};
const forms = {variant:'Variant',presentParticiple:'Gerund / participle',pastParticiple:'Past participle'};
const clean = text => text.trim().replace(/^[¡¿“"‘(\[]+|[.?!,;:”"’)\]]+$/gu,'');

export function findMeanings(dictionary, text, source, learning, browser) {
  // Never infer a specific sense from the first hit. Always keep the sense ID.
  const query = clean(text);
  if (!query || !codes.includes(learning)) return [];
  const other = codes.includes(source) && source !== learning ? source :
    codes.includes(browser) && browser !== learning ? browser : learning === 'en' ? 'es' : 'en';
  const hits = new Map();
  for (const lang of [learning, other]) {
    for (const {entry, readings} of dictionary.lookup(lang,query)) {
      if (!hits.has(entry.id)) hits.set(entry.id, {entry, lang, other, readings});
    }
  }
  return [...hits.values()];
}

// A failed passage translation can only fall back to an unambiguous
// dictionary head. Never silently drop inflection or guess the language.
export function directTranslation(dictionary,text,source,learning) {
  if (!codes.includes(source) || !codes.includes(learning) || source===learning) return;
  const matches = dictionary.lookup(source,clean(text));
  if (!matches.length || matches.some(hit=>!hit.direct)) return;
  const choices = new Set(matches.map(hit=>hit.entry.words[learning]));
  if (choices.size===1) return [...choices][0];
}

function add(parent, tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  parent.append(el);
  return el;
}

export function attachDictionary({from, to, input, output, browser, listen}) {
  const field = document.getElementById('lookup');
  const list = document.getElementById('meanings');
  const info = document.getElementById('lookupInfo');
  let pending, version = 0;
  const read = async name => {
    const response = await fetch(new URL('lexicon/'+name+'.json',import.meta.url));
    if (!response.ok) throw new Error('Missing local data');
    return response.json();
  };
  function clear() {
    version++;
    field.value = '';
    list.replaceChildren();
    info.textContent = '';
  }
  function show(dictionary, match, learning) {
    const {entry, lang, readings, other} = match;
    const target = entry.words[learning];
    const item = add(list,'article','','sense');
    item.dataset.meaning = entry.id;
    const line = add(item,'div','','row');
    add(line,'strong',target).lang = learning;
    const button = add(line,'button','▶ Listen');
    button.setAttribute('aria-label','Listen to '+target);
    button.onclick = () => listen(target);
    add(item,'div',languages[other]+' · '+entry.words[other]).lang = other;
    add(item,'p',labels[entry.pos]+' · '+entry.meaning).lang = 'en';
    for (const r of readings) {
      const description = r.kind ? forms[r.kind] : tenses[r.tense]+' · '+r.subjects.join(' / ');
      add(item,'p',r.lemma+' · '+description,'reading').lang = lang;
    }
    if (entry.pos !== 'verb') return;
    for (const code of new Set([learning,lang])) {
      const table = dictionary.table(code,entry.words[code]);
      if (!table) continue;
      const detail = add(item,'details','');
      add(detail,'summary',languages[code]+' forms · '+entry.words[code]);
      const select = add(detail,'select','');
      select.setAttribute('aria-label',languages[code]+' tense');
      for (const key of Object.keys(table)) select.add(new Option(tenses[key],key));
      const active = readings.find(r=>r.tense && Object.hasOwn(table,r.tense));
      if (lang === code && active) select.value = active.tense;
      const grid = add(detail,'div','','forms');
      grid.lang = code;
      select.onchange = () => {
        grid.replaceChildren();
        table[select.value].forEach((variants, i) => {
          add(grid,'span',subjects[code][i]);
          const text = variants.join(' / ') || '—';
          if (code === learning && variants.length) {
            add(grid,'button',text+' ▷').onclick = () => listen(variants[0]);
          } else add(grid,'b',text);
        });
      };
      select.onchange();
    }
  }
  async function search(value, automatic = false) {
    const current = ++version;
    list.replaceChildren();
    field.value = value;
    info.textContent = '';
    if (!value.trim() || !to.value) return;
    try {
      pending ??= Promise.all([read('core'),read('verbs')]).then(([core,verbs])=>createDictionary(core,verbs));
      const dictionary = await pending;
      if (current !== version) return;
      const hits = findMeanings(dictionary,value,from.value,to.value,browser);
      if (automatic && !hits.length && /\s/u.test(value)) { clear(); return; }
      info.textContent = hits.length ? hits.length+' '+(hits.length === 1 ? 'meaning' : 'meanings')+' · Offline' :
        'No exact match in this pair. Try a base word or choose the original language.';
      for (const hit of hits) show(dictionary,hit,to.value);
      if (automatic && codes.includes(from.value) && from.value !== to.value) {
        return directTranslation(dictionary,value,from.value,to.value);
      }
    } catch {
      pending = undefined;
      if (current === version) info.textContent = 'Offline dictionary unavailable. You can still narrate passages.';
    }
  }
  function selection() {
    const text = input.value.trim();
    if (text && text.length <= 90 && text.split(/\s+/u).length <= 4) return search(text,true);
  }
  field.oninput = () => search(field.value);
  input.onselect = () => {
    const text = input.value.slice(input.selectionStart,input.selectionEnd).trim();
    if (text && text.length<=90) search(text);
  };
  output.onmouseup = output.onkeyup = () => {
    const range = window.getSelection();
    if (!range || !output.contains(range.anchorNode) || !output.contains(range.focusNode)) return;
    const text = range.toString().trim();
    if (text && text.length<=90) search(text);
  };
  return {clear,selection};
}
