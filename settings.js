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
});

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