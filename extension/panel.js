import { attachDictionary } from './dictionary.mjs';
import { languages, nativeVoices, chunks, translate } from './narration.mjs';

import { download, hasPack, release, removePack, sayOffline, sizeMB } from './offline.mjs';

const samples = {
  en: 'Hello! Let’s learn something new today.',
  es: '¡Hola! Hoy vamos a aprender algo nuevo.',
  fr: 'Bonjour ! Aujourd’hui, on va apprendre quelque chose de nouveau.',
  de: 'Hallo! Heute lernen wir etwas Neues.',
  it: 'Ciao! Oggi impariamo qualcosa di nuovo.',
  pt: 'Olá! Hoje vamos aprender algo novo.',
};
const byId = id => document.getElementById(id);
const from = byId('from');
const to = byId('to');
const input = byId('input');
const output = byId('translation');
const play = byId('play');
const stop = byId('stop');
const voice = byId('voice');
const rate = byId('rate');
const status = message => { byId('status').textContent = message; };
let voices = [];
let task;
let playback;
let loading;
let voiceCheck = 0;
const setup = byId('setup');
const progress = byId('progress');
const offlineId = 'sparksyntax-offline';
const isWindows = navigator.userAgentData?.platform === 'Windows';
const browserLanguage = navigator.language.split('-')[0];
const dictionary = attachDictionary({from,to,input,output,browser:browserLanguage,
  listen: word => { if (!loading) narrate(false,word); }});
const preferred = localStorage.learning;
const needsSetup = !Object.hasOwn(languages, preferred);
let chosen = !needsSetup;
setup.hidden = !needsSetup;
byId('reader').hidden = byId('settings').hidden = needsSetup;
byId('windows').hidden = !isWindows;

function showIntro() {
  byId('intro').textContent = input.value
    ? 'Hi, I’m Ember! I’ll read your selection in the language you choose.'
    : 'Hi, I’m Ember! Pick a language and I’ll help you find a voice.';
}

for (const [code, name] of Object.entries(languages)) {
  from.add(new Option(name, code));
  to.add(new Option(name, code));
  const button = document.createElement('button');
  button.dataset.lang = code;
  button.setAttribute('aria-pressed', 'false');
  button.textContent = name;
  const native = document.createElement('small');
  native.lang = code;
  native.textContent = new Intl.DisplayNames([code], { type: 'language' }).of(code);
  button.append(native);
  button.onclick = () => {
    chosen = true;
    to.value = code;
    for (const item of byId('choices').children) {
      item.setAttribute('aria-pressed', String(item === button));
    }
    setLanguage();
  };
  byId('choices').append(button);
}
from.value = localStorage.from || (Object.hasOwn(languages, browserLanguage) ? browserLanguage : 'auto');
to.value = needsSetup ? '' : preferred;
rate.value = localStorage.rate || '0.9';

function updateSpeed() {
  byId('speed').value = Number(rate.value) + '×';
}
updateSpeed();

function updateButtons() {
  const busy = !!loading;
  play.disabled = busy || !!task || !input.value.trim();
  stop.disabled = !task;
  byId('playLabel').textContent = output.textContent ? (voices.length ? 'Replay' : 'Translate again')
    : voices.length ? 'Narrate' : 'Translate';
  byId('sample').disabled = !voices.length || busy || !!task;
  byId('remove').disabled = busy || !!task;
  byId('download').disabled = busy;
  byId('start').disabled = busy;
  byId('skip').disabled = busy;
  byId('check').disabled = busy;
  progress.hidden = !busy;
  byId('setupAction').hidden = busy || !chosen;
}

async function refreshVoices() {
  if (!chosen) return;
  const check = ++voiceCheck;
  const lang = to.value;
  const name = languages[lang];
  const [all, cached] = await Promise.all([chrome.tts.getVoices(), hasPack(lang).catch(() => false)]);
  if (check !== voiceCheck) return;
  voices = nativeVoices(all, lang);
  const options = voices.map(v => new Option(v.voiceName + ' · ' + v.lang, v.voiceName));
  if (cached) {
    options.push(new Option('SparkSyntax · ' + name, offlineId));
    voices.push({ voiceName: offlineId });
  }
  voice.replaceChildren(...options);
  if (voices.some(v => v.voiceName === localStorage[lang])) voice.value = localStorage[lang];
  const available = voices.length > 0;
  byId('voiceLabel').hidden = byId('sample').hidden = !available;
  byId('remove').hidden = !cached;
  byId('missing').hidden = available;
  const description = 'Hear ' + name + ' offline. Download the voice once from Hugging Face (' +
    sizeMB(lang) + ' MB). No system setup needed.';
  byId('missingText').textContent = description;
  byId('download').textContent = 'Download ' + name + ' voice';
  byId('info').textContent = available ? 'Your ' + name + ' voice is ready.' : description;
  byId('skip').hidden = available;
  byId('start').textContent = available ? (input.value ? 'Listen in ' + name : 'Hear ' + name) : 'Download & listen';
  byId('guide').textContent = isWindows
    ? 'Prefer a Windows voice? Open Speech settings, choose Add voices and select ' + name + '. Then return here.'
    : 'You can also add a ' + name + ' voice in your system speech settings.';
  updateButtons();
}

function cancelDownload() {
  loading?.abort();
  loading = null;
  updateButtons();
}

async function getVoice() {
  if (loading) return;
  cancel();
  const lang = to.value;
  loading = new AbortController();
  const { signal } = loading;
  updateButtons();
  const bar = progress.querySelector('progress');
  bar.value = 0;
  status('Getting your ' + languages[lang] + ' voice…');
  // Start the first translation while the click still authorizes Chrome's model download.
  const passage = input.value.trim();
  const firstTranslation = !setup.hidden && passage
    ? translate(passage, from.value, lang, signal, () => {}).catch(() => null)
    : null;
  try {
    await download(lang, signal, percent => {
      if (bar.value !== percent) {
        bar.value = percent;
        status(percent === 100 ? 'Checking the voice file…' : 'Downloading… ' + percent + '%');
      }
    });
    signal.throwIfAborted();
    if (firstTranslation) {
      status('Preparing your translation…');
      const result = await firstTranslation;
      signal.throwIfAborted();
      if (result && input.value.trim() === passage) output.textContent = result;
    }
    await refreshVoices();
    signal.throwIfAborted();
    if (!voices.length) throw new Error('Voice unavailable');
    loading = null;
    finishSetup(true);
  } catch (error) {
    if (signal.aborted) return;
    loading.abort();
    loading = null;
    updateButtons();
    status(error.name === 'QuotaExceededError'
      ? 'Free up space and try again, or use an installed voice.'
      : 'Couldn’t download this voice. Check your connection and try again. You can still read translations.');
  }
}

function finishSetup(listen) {
  localStorage.learning = to.value;
  localStorage.from = from.value;
  setup.hidden = true;
  byId('reader').hidden = byId('settings').hidden = false;
  status('');
  updateButtons();
  if (input.value.trim()) {
    if (output.textContent) dictionary.selection();
    narrate();
  }
  else if (listen) narrate(true);
}

function cancel(clearOutput = false) {
  task?.abort();
  task = null;
  if (playback?.native) chrome.tts.stop();
  playback = null;
  if (clearOutput) {
    output.textContent = '';
    byId('language').textContent = languages[to.value] || '';
    dictionary.clear();
  }
  status('');
  updateButtons();
}

function say(part, selected, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    const finish = error => {
      signal.removeEventListener('abort', abort);
      if (error) reject(error);
      else resolve();
    };
    // Treat even XML-looking selections as plain text, never as SSML.
    chrome.tts.speak(part.replaceAll('<', '＜'), {
      voiceName: selected.voiceName, lang: selected.lang,
      rate: Number(rate.value), requiredEventTypes: ['end'],
      onEvent(event) {
        if (event.type === 'end') finish();
        if (['interrupted', 'cancelled', 'error'].includes(event.type)) {
          finish(new Error('Speech stopped. Try replaying with another installed voice.'));
        }
      },
    }).catch(() => finish(new Error('Chrome could not start this voice. Check your speech settings.')));
  });
}

async function narrate(sample = false, word = '') {
  cancel();
  const text = word || (sample ? samples[to.value] : input.value.trim());
  if (!text) return;
  task = new AbortController();
  const { signal } = task;
  updateButtons();
  try {
    if (!sample && !word && !output.textContent) {
      const fallback = dictionary.selection();
      let result;
      try {
        result = await translate(text, from.value, to.value, signal, status);
      } catch (error) {
        signal.throwIfAborted();
        result = await fallback;
        signal.throwIfAborted();
        if (!result) throw error;
        byId('language').textContent = languages[to.value]+' · Dictionary';
      }
      signal.throwIfAborted();
      if (!result) throw new Error('Chrome returned an empty translation. Try a different selection.');
      output.textContent = result;
      output.scrollTop = 0;
    }
    await refreshVoices();
    signal.throwIfAborted();
    const selected = voices.find(v => v.voiceName === voice.value);
    if (!selected) {
      status(word ? 'Choose a voice to hear this word.' : 'Translation ready.');
      return;
    }
    const spoken = sample || word ? text : output.textContent;
    const reading = 'Reading in ' + languages[to.value];
    playback = { sample, word, native: selected.voiceName !== offlineId };
    if (selected.voiceName === offlineId) {
      status('Preparing your voice…');
      await sayOffline(spoken, to.value, Number(rate.value), signal, () => status(reading + '…'));
    } else {
      const parts = chunks(spoken, to.value);
      for (const [i, part] of parts.entries()) {
        signal.throwIfAborted();
        status(reading + (parts.length > 1 ? ' · ' + (i + 1) + ' / ' + parts.length : '…'));
        await say(part, selected, signal);
      }
    }
    if (!signal.aborted) status(sample ? 'Ready! Select text on a page and choose “Narrate with SparkSyntax”.' : 'Finished reading.');
  } catch (error) {
    if (signal.aborted) return;
    if (playback && !playback.native) {
      status(error.name === 'NotAllowedError' ? 'Press play to allow audio.' :
        error.name === 'DataError' ? 'Select some words to read aloud.' :
        'Couldn’t play this voice. Try again or remove it in Voice settings and download it again.');
    } else if (error.name === 'NotAllowedError') {
      status('Click Narrate to let Chrome prepare the language model. First use may require a download.');
    } else if (error instanceof DOMException) {
      status('Chrome could not complete this translation. Check the language pair and the initial model download.');
    } else {
      status(error.message);
    }
  } finally {
    if (!signal.aborted) {
      playback = null;
      task = null;
      updateButtons();
    }
  }
}

async function setLanguage() {
  cancelDownload();
  cancel(true);
  release();
  if (!chosen) return;
  byId('setupAction').hidden = true;
  if (setup.hidden) {
    localStorage.from = from.value;
    localStorage.learning = to.value;
  }
  byId('language').textContent = languages[to.value];
  output.lang = to.value;
  input.lang = from.value === 'auto' ? '' : from.value;
  await refreshVoices();
}

from.onchange = to.onchange = setLanguage;
byId('start').onclick = () => voices.length ? finishSetup(true) : getVoice();
byId('skip').onclick = () => finishSetup(false);
byId('download').onclick = getVoice;
byId('cancel').onclick = () => {
  cancelDownload();
  status('Download canceled.');
};
byId('sample').onclick = () => narrate(true);
byId('remove').onclick = async () => {
  await removePack(to.value);
  await refreshVoices();
  status('Downloaded voice removed.');
};
byId('check').onclick = async () => {
  await refreshVoices();
  status(voices.length ? 'Voice ready.' : 'No matching voice yet. Restart Chrome if you just installed one.');
};
window.addEventListener('focus', () => { if (!loading && chosen) refreshVoices(); });
voice.onchange = () => {
  cancel();
  localStorage[to.value] = voice.value;
};
rate.oninput = () => {
  updateSpeed();
  localStorage.rate = rate.value;
};
rate.onchange = () => { if (playback) narrate(playback.sample, playback.word); };
input.oninput = () => cancel(true);
play.onclick = () => {
  if (!voices.length) cancel(true);
  narrate();
};
stop.onclick = () => { cancel(); status('Stopped.'); };
byId('clear').onclick = () => {
  input.value = '';
  cancel(true);
  input.focus();
};
window.addEventListener('pagehide', () => {
  cancelDownload();
  cancel(true);
  release();
});
showIntro();
setLanguage();

const { id: windowId } = await chrome.windows.getCurrent();
async function takeSelection() {
  const request = await chrome.runtime.sendMessage({ type: 'takeSelection', windowId });
  if (!request?.text) return;
  cancel(true);
  input.value = request.text;
  showIntro();
  if (setup.hidden && !loading) narrate();
  else if (!loading && chosen) refreshVoices();
}
chrome.runtime.onMessage.addListener(message => {
  if (message.type === 'selectionReady' && message.windowId === windowId) takeSelection();
});
takeSelection();
