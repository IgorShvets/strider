document.getElementById('btn-close').addEventListener('click', () => window.windowControls.close());

// Табы настроек
const tabButtons = document.querySelectorAll('.tab-btn');
tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    console.log('Вкладка настроек:', btn.dataset.tab);
  });
});