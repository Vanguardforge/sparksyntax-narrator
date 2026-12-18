# Spanish dictionary

This offline pack contains Spanish definitions, word frequency data where available and a two-way verb index. Use Node 20+ to run the example after unzipping. Save it beside `lexicon.mjs` as `check.mjs` and run `node check.mjs`.

```js
import {readFile} from 'node:fs/promises';
import {createSpanishLexicon} from './lexicon.mjs';

const es = createSpanishLexicon(async path =>
  JSON.parse(await readFile(new URL('./es/' + path, import.meta.url), 'utf8')));
const word = await es.dictionary('fascinaba');
console.log(word.entries, word.readings);
const {table} = await es.verbTable('fascinar');
console.log(table.imperfect.yo, table.imperfect.ella); // both ['fascinaba']
console.log(table.preterite.yo); // ['fasciné']
console.log((await es.verbTable('lavarse')).table.presentPerfect.vosotros); // ['os habéis lavado']
```

## What each lookup returns

* `dictionary(text)` follows verb forms to candidate dictionary entries. A spelling such as *vino* can return both the noun and *venir*. Each entry can include a Spanish senses map keyed by source sense number, frequency metadata and verb properties. Some entries have only verb properties.
* `verbTable(infinitive)` returns the underlying lemma, a pronominal flag and a table. Request *lavarse* for *me lavo*, or *lavar* for *lavo*. Verbs marked exclusively pronominal include the pronoun by default. Missing paradigms return null.
* Each row provides arrays for *yo, tú, él, ella, usted, nosotros, nosotras, vosotros, vosotras, ellos, ellas* and *ustedes*. Empty arrays mean a withheld or unavailable form. Multiple spellings may depend on meaning or region. The order does not indicate preference.
* `readings(text)` groups matching verb spellings by lemma and tense. Subject lists show possibilities. For example, *fascinaba* can go with *yo*, *él*, *ella* or *usted*. It does not identify the subject of a sentence.
* `lookup(text)` returns the exact headword and all source analyses of a single spelling. `conjugations(lemma)` returns the full source list in the other direction, including *vos*, usage flags, commands, nonfinite forms and additional subjunctive forms. Use the base lemma without a trailing *se* for this raw list.

## Main table

| Key | Typical use | Example |
| --- | --- | --- |
| present | Now or regularly | hablo |
| preterite | Completed past action | hablé |
| imperfect | Ongoing or habitual past | hablaba |
| presentPerfect | Past linked to the present | he hablado |
| future | Future | hablaré |
| conditional | What would happen | hablaría |
| presentSubjunctive | Wishes and possibilities | hable |

The present perfect combines the source's present forms of *haber* with the listed participle. The table uses the source participle even where another variant exists. Reflexive pronouns go before finite forms. Other compound constructions, attached pronouns, non-verb inflection and sentence parsing are outside this table.

## Coverage and provenance

The pack indexes 39,996 headword spellings, including 29,120 with a total of 53,114 Spanish definitions. The verb index has 15,143 paradigms, 799,260 distinct single-word spellings and 1,090,477 form analyses. Six registry entries lack a source paradigm (*caler, eser, far, fer, her, jar*). The reader leaves them unfilled.

There are 634,060 populated cells across 636,006 main combinations of verb, tense and six distinct person slots. The remaining 1,946 reflect source restrictions. A generated spelling does not imply that every use is idiomatic for every subject. The raw index preserves the source exactly. The main table makes two editorial corrections.

* [RAE and ASALE on abolir](https://www.rae.es/dpd/abolir) accept the complete regular conjugation. The main table includes those spellings despite the older restriction flag.
* [RAE and ASALE on parecer and parecerse](https://www.rae.es/dpd/parecer) document the pronominal use. The main table accepts *parecerse* even though the source registry marks *parecer* as non-pronominal.

The data are adapted from Karb and Sil (Wordkers). See the bundled `es/ATTRIBUTION.md`, `es/fuentes.json` and `es/sources.lock.json` for attribution and source hashes. The compact reverse index under `es/verbs/` groups the same form records by base verb. Its rows contain a surface string, index into layout.json and a flag bitmask (1 for irregular, 2 for defective). No sentence-level model is needed.
