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
window.windowControls.getSettings().then((s) => {
  document.getElementById('opacity-slider').value = 130 - Math.round(s.opacity * 100);
  document.getElementById('startup-dir').value = s.startupDir || '';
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