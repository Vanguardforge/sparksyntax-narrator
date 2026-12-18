# SparkSyntax Narrator 0.3.0

The bundled dictionary adapts English Wiktionary via Kaikki.org (Tatu Ylönen) and Wiktextract under CC BY-SA 4.0. Spanish forms and frequency data adapt Wordkers by Karb and Sil under CC BY 4.0. See credits.html and the source lists under lexicon/ in the extension.

Copyright © 2026 VanguardForge. This program is free software. You may redistribute or modify it under the GNU General Public License version 3. It is distributed without warranty. See LICENSE in the repository or vendor/LICENSE.txt in the extension.

Each [versioned release](https://github.com/Vanguardforge/sparksyntax-narrator/releases) includes the extension source, build instructions, lockfile and matching eSpeak source archives. Download the source at no charge. All third-party components retain their respective licenses.

## Speech runtime

- [espeak-phonemizer 0.1.1](https://github.com/bernardoviotti/espeak-phonemizer/tree/5f496068c24c3c9083605e7a827746d354e9dd18) and [eSpeak NG](https://github.com/espeak-ng/espeak-ng/tree/724808c5a83f9ef95fdd0db886ba7ba537ff224a) including ucd-tools, GPLv3. Their license and notices are included under vendor/espeak-phonemizer. Unpack the matching eSpeak NG sources inside the phonemizer's vendor/espeak-ng directory. Follow the upstream BUILDING.md with Node, Python, Emscripten and the native build tools. Run npm run build in the phonemizer source directory. The extension uses the npm runtime files with a December 16, 2026 modification to the dictionary index filename and its reference in src/espeak.mjs for Chrome Web Store packaging and only the dictionaries required by its six voices.
- [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/tree/v1.22.0) © Microsoft Corporation, MIT. See vendor/onnxruntime-web/LICENSE in the extension and [upstream third-party notices](https://github.com/microsoft/onnxruntime/blob/v1.22.0/ThirdPartyNotices.txt).

## Optional voice files

The phoneme mappings and configuration use the [Piper voices catalog](https://huggingface.co/rhasspy/piper-voices/tree/58a8b9408e89ae616f72cdef2df05ebce43aa58d). Medium voice models are fetched individually when a user requests one. Weights are not included in this release. See the model cards for attribution and terms.

- [Spanish · davefx](https://huggingface.co/rhasspy/piper-voices/blob/58a8b9408e89ae616f72cdef2df05ebce43aa58d/es/es_ES/davefx/medium/MODEL_CARD)
- [English · LJ Speech](https://huggingface.co/rhasspy/piper-voices/blob/58a8b9408e89ae616f72cdef2df05ebce43aa58d/en/en_US/ljspeech/medium/MODEL_CARD)
- [German · Thorsten](https://huggingface.co/rhasspy/piper-voices/blob/58a8b9408e89ae616f72cdef2df05ebce43aa58d/de/de_DE/thorsten/medium/MODEL_CARD)
- [Portuguese · Faber](https://huggingface.co/rhasspy/piper-voices/blob/58a8b9408e89ae616f72cdef2df05ebce43aa58d/pt/pt_BR/faber/medium/MODEL_CARD)
- [Italian · Paola](https://huggingface.co/rhasspy/piper-voices/blob/58a8b9408e89ae616f72cdef2df05ebce43aa58d/it/it_IT/paola/medium/MODEL_CARD)
- [French · SIWIS](https://huggingface.co/rhasspy/piper-voices/blob/58a8b9408e89ae616f72cdef2df05ebce43aa58d/fr/fr_FR/siwis/medium/MODEL_CARD) trained on the [SIWIS French Speech Synthesis Database](https://datashare.is.ed.ac.uk/handle/10283/2353), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
