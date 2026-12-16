# SparkSyntax Narrator

**Category** Education · **Language** English · **Distribution** Public, free

## Description

Hear a sentence in the language you’re learning while you read the web.

Select text on a page, right-click and choose “Narrate with SparkSyntax”. Pick a language once. Narrator remembers it and reads your next selection automatically. You can also paste a passage into the side panel.

• Listen in English, Spanish, French, German, Italian or Portuguese.
• Follow the translation alongside the original, slow down the voice or replay a phrase.
• Use the same language on both sides to hear the original read aloud.
• Use an installed local voice or get an optional offline voice directly in the panel. No operating system setup required.

Translation and speech run on your device. No account, reading history or subscription. Your selected text stays on your device.

Requires desktop Chrome 138 or later with built-in translation available for your language pair. Chrome may need to download language files and may ask you to click Narrate on first use. Optional voices are downloaded from Hugging Face (about 63–64 MB per language). Once the required files are available, you can translate and listen offline. Machine translations may contain errors.

Source and license (GPLv3) https://github.com/Vanguardforge/sparksyntax-narrator/releases/tag/v0.2.2

## Links

- Privacy policy https://github.com/Vanguardforge/sparksyntax-narrator/blob/main/PRIVACY.md
- Support https://github.com/Vanguardforge/sparksyntax-narrator/issues
- Homepage https://github.com/Vanguardforge/sparksyntax-narrator

## Single purpose

Read user-selected or pasted text aloud in a chosen language with an on-device translation alongside the original.

## Permission justifications

- **contextMenus** adds the selection-only command and receives the text the user explicitly chooses to hear.
- **sidePanel** keeps the source, translation, playback controls and language selection next to the current page.
- **tts** lists and plays matching local system voices. Online and third-party extension voices are filtered out.

## Data handling and reviewer notes

Website content is processed locally at the user's request. Narrator sends no selected text, page URL, audio or history to the developer or third parties. Language, speed and voice settings are stored locally. No analytics, ads, host permissions or content scripts. See PRIVACY.md for the model download disclosure.

All JavaScript and WebAssembly ship inside the extension. Chrome provides the built-in translation and detection APIs. The optional voice request retrieves a fixed ONNX model over HTTPS from a pinned Hugging Face revision. The bundled runtime checks the length and SHA-256 against voices.json before caching the model and uses it only for local speech inference. No remote scripts, plugins or executable WebAssembly are downloaded.

## Test instructions

No sign-in required. On desktop Chrome, select “Where is the library?” on a webpage. Right-click and choose “Narrate with SparkSyntax”. Choose Spanish, then listen with an installed voice or download the optional voice. If needed, set From to English and click Narrate to authorize Chrome's language model. Confirm the translation and audio, change speed, replay, and stop. Select a new passage and verify the language persists. To test without a translation model, set From and Learning to the same language with a local voice. Close and reopen the panel to confirm that the text is gone.
