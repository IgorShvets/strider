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

// Прозрачность интерфейса (ползунок справа налево: слева — максимальная непрозрачность)
document.getElementById('opacity-slider').addEventListener('input', (e) => {
  window.windowControls.setOpacity(130 - Number(e.target.value));
});