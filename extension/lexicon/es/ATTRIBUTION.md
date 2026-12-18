# Spanish data credits

The Spanish pack adapts the following datasets from Karb and Sil (Wordkers), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

* [Conjugador del español](https://datos.wordkers.com/conjugador/), based on the conjugation database of Molino de Ideas. We split variant spellings and index source forms by surface text and by base verb, retaining grammatical slots and usage flags. The dictionary reader also combines forms of haber with participles and supplies pronominal prefixes. DICTIONARY.md documents usage corrections.
* [Metadiccionario](https://datos.wordkers.com/diccionario/), original Spanish definitions by Karb and Sil. We group senses by lemma and normalize category names.
* [Frecuencias del español](https://datos.wordkers.com/frecuencias/), counts over the corpora listed in the accompanying [fuentes.json](fuentes.json). We select statistics per lemma and use them to prioritize review.

The accompanying [sources.lock.json](sources.lock.json) records input URLs and SHA-256 hashes. The bilingual explanations and example sentences in lessons.json are additions by SparkSyntax. Retain these credits and the source list with redistributed data. No endorsement is implied.
