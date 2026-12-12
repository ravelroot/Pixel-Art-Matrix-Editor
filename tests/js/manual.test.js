import test from 'node:test';
import assert from 'node:assert/strict';
import { MANUAL_FILE, MANUAL_ONLINE, MANUAL_ORIGIN, manualSources, viewerUrl, isOnline } from '../../editor/static/editor/js/core/manual.js';

test('the manual next to the page comes first and the online copy is the fallback', () => {
  assert.deepEqual(manualSources('http://127.0.0.1:8000/'), ['http://127.0.0.1:8000/Manual-Crivo.pdf', MANUAL_ONLINE]);
  assert.deepEqual(manualSources('file:///C:/Users/ana/Downloads/Crivo.html'), ['file:///C:/Users/ana/Downloads/Manual-Crivo.pdf', MANUAL_ONLINE]);
  assert.deepEqual(manualSources('file:///C:/Users/ana/AppData/Local/Crivo/Crivo.html?x=1#tela'), ['file:///C:/Users/ana/AppData/Local/Crivo/Manual-Crivo.pdf', MANUAL_ONLINE]);
});

test('on GitHub Pages the local manual is the online one, so it is tried once', () => {
  assert.deepEqual(manualSources('https://ravelroot.github.io/Pixel-Art-Matrix-Editor/'), [MANUAL_ONLINE]);
  assert.deepEqual(manualSources('https://ravelroot.github.io/Pixel-Art-Matrix-Editor/index.html'), [MANUAL_ONLINE]);
});

test('the viewer opens the PDF fitted to the width and knows which source is online', () => {
  assert.equal(viewerUrl('file:///x/Manual-Crivo.pdf'), 'file:///x/Manual-Crivo.pdf#view=FitH');
  assert.ok(isOnline(MANUAL_ONLINE));
  assert.ok(!isOnline('http://127.0.0.1:8000/Manual-Crivo.pdf'));
  assert.ok(MANUAL_ONLINE.startsWith(`${MANUAL_ORIGIN}/`));
  assert.ok(MANUAL_ONLINE.endsWith(`/${MANUAL_FILE}`));
});
