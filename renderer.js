document.getElementById('btn-minimize').addEventListener('click', () => window.windowControls.minimize());
document.getElementById('btn-maximize').addEventListener('click', () => window.windowControls.maximize());
document.getElementById('btn-close').addEventListener('click', () => window.windowControls.close());

// Меню
const menu = document.getElementById('menu');
const btnMenu = document.getElementById('btn-menu');

function toggleMenu(open) {
  menu.classList.toggle('hidden', !open);
}

btnMenu.addEventListener('click', () => {
  toggleMenu(menu.classList.contains('hidden'));
});

// Закрытие по клику вне меню
document.addEventListener('click', (e) => {
  if (!menu.classList.contains('hidden') && !menu.contains(e.target) && e.target !== btnMenu) {
    toggleMenu(false);
  }
});

// Закрытие по Esc
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleMenu(false);
});

// Пункты меню
menu.addEventListener('click', (e) => {
  const item = e.target.closest('.menu-item');
  if (!item) return;
  toggleMenu(false);
  const action = item.dataset.action;
  if (action === 'settings') window.windowControls.openSettings();
  console.log('Меню:', action);
});