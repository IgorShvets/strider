// Тесты preload.js: мост windowControls должен экспортировать все методы.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');

const PRELOAD_PATH = path.join(__dirname, '..', 'preload.js');

function loadPreload() {
  delete require.cache[PRELOAD_PATH];
  const sent = [];
  const invoked = [];
  let exposed = null;

  const electronMock = {
    contextBridge: {
      exposeInMainWorld: (_name, api) => { exposed = api; },
    },
    ipcRenderer: {
      send: (channel, ...args) => sent.push({ channel, args }),
      invoke: (channel, ...args) => { invoked.push({ channel, args }); return Promise.resolve(); },
    },
  };

  const Module = require('module');
  const origLoad = Module._load;
  Module._load = function (request, ...rest) {
    if (request === 'electron') return electronMock;
    return origLoad.call(this, request, ...rest);
  };
  try { require(PRELOAD_PATH); } finally { Module._load = origLoad; }
  return { exposed, sent, invoked };
}

test('preload экспонирует windowControls со всеми методами', () => {
  const { exposed } = loadPreload();
  assert.ok(exposed);
  const methods = ['minimize', 'maximize', 'close', 'openSettings',
    'setOpacity', 'pickDirectory', 'getSettings', 'saveSettings', 'listStartupParent',
    'listStartup', 'listDirectory', 'listParentOf', 'listFonts', 'setFontFamily', 'onFontFamily', 'setFontSize', 'onFontSize',
    'onHotkeysChanged'];
  methods.forEach((m) => assert.strictEqual(typeof exposed[m], 'function', `нет метода ${m}`));
});

test('методы шлют правильные IPC-каналы', () => {
  const { exposed, sent, invoked } = loadPreload();
  exposed.minimize();
  exposed.maximize();
  exposed.close();
  exposed.openSettings();
  exposed.setOpacity(50);
  assert.deepStrictEqual(sent.map((s) => s.channel),
    ['window-minimize', 'window-maximize', 'window-close', 'open-settings', 'set-opacity']);
  assert.deepStrictEqual(sent[4].args, [50]);

  exposed.pickDirectory();
  const s = exposed.getSettings();
  exposed.saveSettings({ opacity: 30 });
  exposed.listStartupParent();
  exposed.listStartup();
  exposed.listFonts();
  assert.deepStrictEqual(invoked.map((i) => i.channel),
    ['pick-directory', 'get-settings', 'save-settings', 'list-startup-parent', 'list-startup', 'list-fonts']);
  exposed.setFontFamily('Inter');
  exposed.setFontSize(14);
  assert.deepStrictEqual(sent.map((s) => s.channel),
    ['window-minimize', 'window-maximize', 'window-close', 'open-settings',
      'set-opacity', 'set-font-family', 'set-font-size']);
  assert.deepStrictEqual(invoked[2].args, [{ opacity: 30 }]);
});