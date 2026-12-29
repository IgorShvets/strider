document.getElementById('btn-close').addEventListener('click', () => window.windowControls.close());

// Табы настроек
const tabButtons = document.querySelectorAll('.tab-btn');
const panels = document.querySelectorAll('.tab-panel');

function showTab(name) {
  tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  panels.forEach((p) => p.classList.toggle('hidden', p.dataset.panel !== name));
}

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    showTab(btn.dataset.tab);
    console.log('Вкладка настроек:', btn.dataset.tab);
  });
});

// Значения настроек хранятся в settings.json (главный процесс).
// При открытии окна загружаем то, что было в прошлой сессии.
// Текущий шрифт из настроек; значение селекта выставляем после наполнения опций
let savedFontFamily = '';
let savedFontSize = 0;
window.windowControls.getSettings().then((s) => {
  // s.opacity уже хранится в процентах (30..100); ползунок инвертирован: слева — максимум
  document.getElementById('opacity-slider').value = 130 - Math.round(s.opacity);
  document.getElementById('startup-dir').value = s.startupDir || '';
  savedFontFamily = s.fontFamily || '';
  applyFont(savedFontFamily);
  savedFontSize = s.fontSize || 0;
  applyFontSize(savedFontSize);
  populateFontSizeSelect(savedFontSize);
  loadHotkeys(s.hotkeys);
});

window.windowControls.onHotkeysChanged(loadHotkeys);

// Наполнение списка шрифтов: имена семейств из css-файлов папки fonts
window.windowControls.listFonts().then((fonts) => {
  const sys = document.createElement('option');
  sys.value = '';
  sys.textContent = t('systemFont');
  fontSelect.appendChild(sys);
  fonts.forEach((f) => {
    const o = document.createElement('option');
    o.value = f;
    o.textContent = f;
    fontSelect.appendChild(o);
  });
  fontSelect.value = savedFontFamily;
});

// Applying the font application-wide: CSS variable --app-font on the root element
function applyFont(family) {
  if (family) document.documentElement.style.setProperty('--app-font', `"${family}", "Segoe UI", Tahoma, sans-serif`);
  else document.documentElement.style.removeProperty('--app-font');
}
window.windowControls.onFontFamily(applyFont);

// Font selection: the list is taken from the fonts folder next to the program
const fontSelect = document.getElementById('font-select');
fontSelect.addEventListener('change', () => {
  applyFont(fontSelect.value);
  window.windowControls.setFontFamily(fontSelect.value);
});

// Размер шрифта всего приложения: CSS-переменная --app-font-size на корневом элементе
const FONT_SIZES = [10, 11, 12, 13, 14, 16, 18, 20];

function applyFontSize(size) {
  if (size > 0) document.documentElement.style.setProperty('--app-font-size', `${size}px`);
  else document.documentElement.style.removeProperty('--app-font-size');
}
window.windowControls.onFontSize(applyFontSize);

function populateFontSizeSelect(current) {
  const select = document.getElementById('font-size-select');
  const sizes = FONT_SIZES.slice();
  // сохранённый размер может быть не из стандартного списка — добавляем его
  if (current > 0 && !sizes.includes(current)) sizes.push(current);
  sizes.sort((a, b) => a - b);
  sizes.forEach((s) => {
    const o = document.createElement('option');
    o.value = String(s);
    o.textContent = `${s} px`;
    select.appendChild(o);
  });
  if (current > 0) select.value = String(current);
}

const fontSizeSelect = document.getElementById('font-size-select');
fontSizeSelect.addEventListener('change', () => {
  const size = Number(fontSizeSelect.value) || 0;
  applyFontSize(size);
  window.windowControls.setFontSize(size);
});

// Прозрачность интерфейса (ползунок справа налево: слева — максимальная непрозрачность)
const opacitySlider = document.getElementById('opacity-slider');
opacitySlider.addEventListener('input', (e) => {
  window.windowControls.setOpacity(130 - Number(e.target.value));
});
opacitySlider.addEventListener('change', (e) => {
  window.windowControls.saveSettings({ opacity: 130 - Number(e.target.value) });
});

// Стартовый каталог: текстовое поле + кнопка «Обзор» с диалогом выбора
const startupDirInput = document.getElementById('startup-dir');
startupDirInput.addEventListener('change', (e) => {
  window.windowControls.saveSettings({ startupDir: e.target.value.trim() });
});
document.getElementById('btn-browse-dir').addEventListener('click', async () => {
  const dir = await window.windowControls.pickDirectory();
  if (dir) {
    startupDirInput.value = dir;
    window.windowControls.saveSettings({ startupDir: dir });
  }
});

// ===== Горячие клавиши =====
// У каждого действия три слота для клавиш. Клик по слоту — захват следующего
// нажатия. Escape — отмена захвата; сами модификаторы не записываются,
// а ждут основную клавишу — так записываются комбинации вроде Ctrl+F.
// Комбинации хранятся как строка модификаторов + кода, напр. 'Ctrl+KeyF'
const DEFAULT_HOTKEYS = { cursorUp: ['ArrowUp'], cursorDown: ['ArrowDown'], cursorLeft: ['ArrowLeft', 'Backspace'], cursorRight: ['ArrowRight', 'Space', 'Enter'], search: ['Ctrl+KeyF'] };
const SLOTS_PER_ACTION = 3;
let hotkeys = {};
let capturingSlot = null;

// Привязки хранятся как event.code — физический код клавиши. Он не зависит
// от раскладки системы: код один и тот же и при русской, и при английской
// раскладке, поэтому клавиша работает при любой активной раскладке.
// Комбинации — как 'Ctrl+KeyF' (модификаторы словами + код клавиши).
const KEY_LABELS = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Space: 'Space', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab',
  Backspace: 'Backspace', Delete: 'Del', Insert: 'Ins', Home: 'Home', End: 'End',
  PageUp: 'PageUp', PageDown: 'PageDown',
};

// Соответствие русских букв физическим кодам QWERTY — для миграции старых
// привязок, сохранённых как event.key в раскладке.
const RU_CODE_MAP = {
  'й': 'KeyQ', 'ц': 'KeyW', 'у': 'KeyE', 'к': 'KeyR', 'е': 'KeyT', 'н': 'KeyY',
  'г': 'KeyU', 'ш': 'KeyI', 'щ': 'KeyO', 'з': 'KeyP', 'х': 'KeyBracketLeft',
  'ъ': 'KeyBackslash', 'ф': 'KeyA', 'ы': 'KeyS', 'в': 'KeyD', 'а': 'KeyF',
  'п': 'KeyG', 'р': 'KeyH', 'о': 'KeyJ', 'л': 'KeyK', 'д': 'KeyL',
  'ж': 'KeySemicolon', 'э': 'KeyQuote', 'я': 'KeyZ', 'ч': 'KeyX',
  'с': 'KeyC', 'м': 'KeyV', 'и': 'KeyB', 'т': 'KeyN', 'ь': 'KeyM',
  'б': 'Comma', 'ю': 'Period',
};

// Миграция старого значения (event.key) в физический код (event.code).
function toKeyCode(value) {
  if (/^(Key|Digit|Arrow|Space|Escape|Enter|Tab|Backspace|Delete|Insert|Home|End|Page)/.test(value)) return value;
  if (value.length === 1) {
    const lower = value.toLowerCase();
    if (RU_CODE_MAP[lower]) return RU_CODE_MAP[lower];
    if (/[a-z]/.test(lower)) return 'Key' + value.toUpperCase();
    if (/[0-9]/.test(value)) return 'Digit' + value;
  }
  return value;
}

function keyLabel(code) {
  if (code.includes('+')) return code.split('+').map(keyLabel).join('+');
  if (KEY_LABELS[code]) return KEY_LABELS[code];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (code.length === 1) return code.toUpperCase();
  return code;
}

// Нормализация привязок: фиксированные три слота на действие, пустые — null.
// Клик по слоту заменяет именно его значение, а не дописывает следующий.
function normalizeHotkeys(h) {
  const result = {};
  Object.keys(DEFAULT_HOTKEYS).forEach((action) => {
    const src = h && Array.isArray(h[action]) ? h[action] : DEFAULT_HOTKEYS[action];
    result[action] = Array.from({ length: SLOTS_PER_ACTION }, (_, i) => {
      return typeof src[i] === 'string' ? toKeyCode(src[i]) : null;
    });
  });
  return result;
}

function loadHotkeys(h) {
  hotkeys = normalizeHotkeys(h);
  renderHotkeySlots();
}

function renderHotkeySlots() {
  document.querySelectorAll('.hotkey-slots').forEach((container) => {
    const bound = hotkeys[container.dataset.action] || [];
    const slots = container.querySelectorAll('.hotkey-key');
    slots.forEach((slot, i) => {
      if (bound[i]) {
        slot.textContent = keyLabel(bound[i]);
        slot.classList.remove('empty');
      } else {
        slot.textContent = '—';
        slot.classList.add('empty');
      }
    });
  });
}

document.querySelectorAll('.hotkey-key').forEach((slot) => {
  slot.addEventListener('click', () => {
    if (capturingSlot === slot) return;
    if (capturingSlot) capturingSlot.classList.remove('capturing');
    capturingSlot = slot;
    slot.classList.add('capturing');
    slot.textContent = '…';
  });
  // Правый клик по значению — полностью убрать привязку клавиши в этой позиции
  slot.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const container = slot.closest('.hotkey-slots');
    const action = container.dataset.action;
    const slotIndex = Array.prototype.indexOf.call(container.querySelectorAll('.hotkey-key'), slot);
    if (!hotkeys[action] || !hotkeys[action][slotIndex]) return; // уже пусто — ничего не делаем
    if (capturingSlot === slot) {
      capturingSlot = null;
      slot.classList.remove('capturing');
    }
    hotkeys[action] = hotkeys[action].map((k, i) => (i === slotIndex ? null : k));
    window.windowControls.saveSettings({ hotkeys });
    renderHotkeySlots();
  });
});

document.addEventListener('keydown', (e) => {
  if (!capturingSlot) return;
  e.preventDefault();
  e.stopPropagation();
  const slot = capturingSlot;
  // Escape — отмена захвата
  if (e.code === 'Escape') {
    capturingSlot = null;
    slot.classList.remove('capturing');
    renderHotkeySlots();
    return;
  }
  // Сами CapsLock/NumLock не записываем — просто ждём клавишу
  if (e.code === 'CapsLock' || e.code === 'NumLock') return;
  capturingSlot = null;
  slot.classList.remove('capturing');
  // С зажатым модификатором записываем комбинацию, напр. 'Ctrl+KeyF'
  let binding = e.code;
  if (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) {
    const mods = [];
    if (e.ctrlKey) mods.push('Ctrl');
    if (e.altKey) mods.push('Alt');
    if (e.shiftKey) mods.push('Shift');
    if (e.metaKey) mods.push('Meta');
    binding = mods.join('+') + '+' + e.code;
  }
  const container = slot.parentElement;
  const action = container.dataset.action;
  const slotIndex = Array.prototype.indexOf.call(container.querySelectorAll('.hotkey-key'), slot);
  // Клавиша заменяет значение нажатого слота; если та же клавиша была
  // на другом слоте того же действия — тот слот опустошается
  hotkeys[action] = hotkeys[action].map((k, i) => (i === slotIndex ? binding : (k === binding ? null : k)));
  window.windowControls.saveSettings({ hotkeys });
  renderHotkeySlots();
}, true);

// Сброс горячих клавиш к значениям по умолчанию
document.getElementById('btn-reset-hotkeys').addEventListener('click', () => {
  hotkeys = normalizeHotkeys(null);
  window.windowControls.saveSettings({ hotkeys });
  renderHotkeySlots();
});

renderHotkeySlots();