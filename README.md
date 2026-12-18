# SparkSyntax Narrator

Select a passage, right-click **Narrate with SparkSyntax**, then choose a language. The Chrome side panel translates your selection and reads it aloud. Your next selection plays in the same language.

![English to Spanish narration in Chrome](store/01-listen.png)

Narrator is a standalone Chrome extension. No SparkSyntax account, API key or backend is required. Choose English, Spanish, French, German, Italian or Portuguese. Use an installed voice or download one in the panel. Adjust the reading speed and replay the passage, or set both languages to the same one to listen without translation.

## Offline dictionary

Look up a word or a conjugation in either language without downloading a model. Short selections open the dictionary automatically. Highlight a word in either passage or type in the dictionary field to compare meanings and hear the learning-language word. Expand a verb to see forms. With Detect or a same-language pair, the reference language defaults to a supported browser language, then English (Spanish for English learners). Choose an explicit original language to change it. Chrome handles passage translation. If it cannot translate an exact dictionary entry, Narrator can read a single agreed equivalent using an explicitly selected source language. It labels this fallback as a dictionary result.

The checked client files are standalone. To refresh, copy the verified SparkSyntax Lexicon `dist/client` contents to `extension/lexicon` and run the tests and packager. The build verifies the file hashes. See [dictionary credits](extension/lexicon/WORLD_ATTRIBUTION.md).

## Try it locally

1. Download the extension ZIP from [Releases](https://github.com/Vanguardforge/sparksyntax-narrator/releases) and extract it.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and choose the folder containing manifest.json.
3. Select “Where is the library?” on a webpage and use the context menu. Or open the toolbar button and paste some text.
4. Choose **Spanish**. If no local voice is available, choose **Download & listen**. The first download needs a connection. Use **Voice settings** to remove a downloaded voice.

Requires desktop Chrome 138+ with [Translator](https://developer.chrome.com/docs/ai/translator-api) support for the requested pair. Chrome may require a click on **Narrate** for first-use model downloads. Choose **Detect** to identify longer passages, or set the original language for short phrases. Browser policy, storage and device support may affect availability.

## Build and test

Use Node 24 and npm at the repository root.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run package
```

Load the `extension` directory to test unpacked. Packaging writes a ZIP and SHA-256 checksum under `release`. Only allowlisted runtime files are packaged. The [store listing and test plan](store/LISTING.md) describe the permissions and manual verification.

## How it works

The extension passes only the selected text to the originating window’s side panel. Chrome handles translation locally. Narrator prefers matching local Chrome TTS voices. Optional Piper models are verified against a pinned SHA-256 hash and cached for offline use. A worker runs eSpeak NG and ONNX Runtime Web on the device. Text stays in the panel and is discarded when you close it.

[Privacy policy](PRIVACY.md) · [Report a problem](https://github.com/Vanguardforge/sparksyntax-narrator/issues) · [GPL-3.0-only](LICENSE) · [Third-party notices and corresponding source](NOTICES.md)
