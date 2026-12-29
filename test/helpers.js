// Общий хелпер: загружает HTML и скрипты приложения в jsdom.
// jsdom не умеет в раскладку (все ширины 0), поэтому ширины частей
// и clientWidth контента подменяем стабами.
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');

function readScript(name) {
  return fs.readFileSync(path.join(ROOT, name), 'utf8');
}

// paneWidthFallback — какой шириной «ответит» часть без явной ширины
// (имитация flex:1 — равные трети). contentWidth — ширина #content.
function makeWindow(htmlFile, { controls = {}, paneWidthFallback = 331.333, contentWidth = 1000 } = {}) {
  const html = fs.readFileSync(path.join(ROOT, htmlFile), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;

  // jsdom не реализует scrollIntoView — стаб-заглушка
  window.Element.prototype.scrollIntoView = function () {};

  window.Element.prototype.getBoundingClientRect = function () {
    const w = parseFloat(this.style && this.style.width) || paneWidthFallback;
    return { left: 0, top: 0, right: w, bottom: w, width: w, height: w, x: 0, y: 0 };
  };

  const content = window.document.getElementById('content');
  if (content) {
    Object.defineProperty(content, 'clientWidth', { get: () => contentWidth.value });
  }

  window.windowControls = controls;
  return { window, contentWidth };
}

function evalScripts(window, names) {
  for (const name of names) window.eval(readScript(name));
}

// Ждём выполнения промисов в window-контексте
function tick() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

module.exports = { makeWindow, evalScripts, readScript, tick };