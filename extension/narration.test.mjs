import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { chunks, nativeVoices, translate, languages } from './narration.mjs';
import { download, sizeMB } from './offline.mjs';
import voices from './voices.json' with { type: 'json' };

test('each learning language has a pinned, verifiable voice', () => {
  assert.deepEqual(Object.keys(voices).sort(), Object.keys(languages).sort());
  for (const [lang, pack] of Object.entries(voices)) {
    assert.ok(pack.path.startsWith(lang + '/') && pack.path.endsWith('.onnx'));
    assert.match(pack.hash, /^[a-f0-9]{64}$/);
    assert.equal(pack.voice.split('-')[0], lang);
    assert.equal(sizeMB(lang), Math.round(pack.bytes / 1e6));
  }
});

test('a truncated download cannot become a saved voice', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(url.endsWith(voices.es.path));
    assert.equal(options.credentials, 'omit');
    return new Response(new Uint8Array([1, 2, 3]));
  });
  await assert.rejects(download('es', new AbortController().signal, () => {}), /verification failed/);
});

test('long selections keep order, whitespace and Unicode intact', () => {
  const text = 'One sentence. Two sentences!\n' + '🦉'.repeat(4000);
  const parts = chunks(text, 'en', 151);
  assert.equal(parts.join(''), text);
  assert.ok(parts.every(part => part.length <= 151 && part.isWellFormed()));
});

test('voice selection excludes online, third-party and unrelated voices', () => {
  const voice = { lang: 'es-MX', voiceName: 'Spanish' };
  const list = [voice, { ...voice, remote: true }, { ...voice, extensionId: 'third-party' },
    { ...voice, lang: 'en-US' }];
  assert.deepEqual(nativeVoices(list, 'es'), [voice]);
  assert.deepEqual(nativeVoices(list, 'fr'), []);
});

test('same-language playback does not require a translator', async () => {
  const result = await translate('Ciao!', 'it', 'it', new AbortController().signal, () => {});
  assert.equal(result, 'Ciao!');
});

test('the menu opens the correct window and delivers the latest selection once', () => {
  let menu, clicked, receive;
  const opened = [];
  const chrome = {
    runtime: {
      onInstalled: { addListener: fn => fn() },
      onMessage: { addListener: fn => { receive = fn; } },
      getURL: path => path, sendMessage: async () => {},
    },
    contextMenus: {
      create: item => { menu = item; },
      onClicked: { addListener: fn => { clicked = fn; } },
    },
    sidePanel: { open: async ({ windowId }) => { opened.push(windowId); } },
    action: { onClicked: { addListener() {} } },
  };
  runInNewContext(readFileSync(new URL('./worker.js', import.meta.url), 'utf8'), { chrome, setTimeout() {} });
  const take = windowId => {
    let text;
    receive({ type: 'takeSelection', windowId }, { url: 'panel.html' }, response => { text = response?.text; });
    return text;
  };
  assert.equal(menu.title, 'Narrate with SparkSyntax');
  assert.equal(menu.contexts.join(), 'selection');
  clicked({ menuItemId: menu.id, selectionText: 'uno' }, { windowId: 1 });
  clicked({ menuItemId: menu.id, selectionText: 'dos' }, { windowId: 1 });
  clicked({ menuItemId: menu.id, selectionText: 'tres' }, { windowId: 2 });
  assert.deepEqual(opened, [1, 1, 2]);
  assert.equal(take(1), 'dos');
  assert.equal(take(1), undefined);
  assert.equal(take(2), 'tres');
});
