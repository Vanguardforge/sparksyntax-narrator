import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findMeanings, directTranslation} from '../extension/dictionary.mjs';
import {createDictionary, languages} from '../extension/lexicon/client.mjs';

const read = file => JSON.parse(readFileSync(new URL('../extension/lexicon/'+file+'.json',import.meta.url)));
const dict = createDictionary(read('core'), read('verbs'));
test('shared six-language core round trips with separate senses', () => {
  assert.equal(dict.entries.length,17008);
  for (const language of languages) {
    for (const entry of dict.entries) {
      assert.ok(dict.lookup(language,entry.words[language]).some(h=>h.entry.id===entry.id));
    }
  }
  const hits = findMeanings(dict, 'run!', 'en','es','de');
  assert.ok(hits.some(h=>h.entry.words.es==='correr'));
  assert.ok(hits.some(h=>h.entry.words.es==='funcionar'));
  assert.equal(new Set(hits.map(h=>h.entry.id)).size,hits.length);
});
test('word forms retain their possible subjects and source language', () => {
  const results = findMeanings(dict,'¿Estaba?', 'en','es','de');
  const reading = results.flatMap(r=>r.readings).find(r=>r.lemma==='estar' && r.tense==='imperfect');
  assert.ok(reading.subjects.includes('yo') && reading.subjects.some(s=>s.includes('ella')));
  assert.equal(findMeanings(dict,'estaba','es','fr','en')[0].lang,'es');
  assert.equal(findMeanings(dict,'estaba','auto','fr','es')[0].other,'es');
  assert.equal(findMeanings(dict,'estaba','es','es','es')[0].other,'en');
  assert.equal(findMeanings(dict,'estaba','es','en','es')[0].entry.words.en,'be');
  assert.equal(directTranslation(dict,'apple','en','es'),'manzana');
  assert.equal(directTranslation(dict,'run','en','es'),undefined);
  assert.equal(directTranslation(dict,'apple','auto','es'),undefined);
  assert.equal(directTranslation(dict,'estaba','es','en'),undefined);
  assert.equal(directTranslation(dict,'running','en','es'),undefined);
  assert.ok(findMeanings(dict,'running','en','es','en').some(h=>h.entry.words.es==='correr'));
  assert.deepEqual(findMeanings(dict,'<img onerror=alert()>','en','es','en'),[]);
  assert.deepEqual(findMeanings(dict,'constructor','en','es','en').filter(h=>h.entry.pos==='verb'),[]);
});
