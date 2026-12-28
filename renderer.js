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

// Перетаскивание разделителей: изменение размеров частей.
// minLeft/minRight — минимальная дистанция от края окна до линии (пиксели).
// Во время перетаскивания фиксируются все части: двигаются только две,
// соседние с линией.
function setupSplitter(splitter, leftPane, rightPane, minLeft, minRight) {
  splitter.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const startX = e.clientX;

    // замораживаем все части. ВАЖНО: сначала читаем ВСЕ ширины, и только
    // потом переводим части в фиксированный режим — иначе пустая часть
    // с flex:none сразу схлопывается в 0 и мы запишем ноль.
    const paneList = Array.from(document.querySelectorAll('.pane'));
    const li = paneList.indexOf(leftPane);
    const ri = paneList.indexOf(rightPane);
    const frozen = paneList.map((p) => p.getBoundingClientRect().width);
    paneList.forEach((p, i) => {
      p.style.flex = 'none';
      p.style.width = `${frozen[i]}px`;
    });

    splitter.classList.add('dragging');

    function onMove(ev) {
      const dx = ev.clientX - startX;
      // сумма двух перетаскиваемых частей постоянна и равна ширине окна,
      // поэтому ограничения соблюдаются строго, без переполнения
      const pairTotal = frozen[li] + frozen[ri];
      const newLeft = Math.min(Math.max(minLeft, frozen[li] + dx), pairTotal - minRight);
      leftPane.style.width = `${newLeft}px`;
      rightPane.style.width = `${pairTotal - newLeft}px`;
    }

    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      splitter.classList.remove('dragging');
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

const MIN_EDGE = 100; // линия не ближе 100 px к краю окна
const MIN_CENTER = 100; // между линиями тоже не меньше 100 px

setupSplitter(document.getElementById('splitter-1'),
  document.getElementById('pane-left'),
  document.getElementById('pane-center'),
  MIN_EDGE, MIN_CENTER);
setupSplitter(document.getElementById('splitter-2'),
  document.getElementById('pane-center'),
  document.getElementById('pane-right'),
  MIN_CENTER, MIN_EDGE);

// Пункты меню
menu.addEventListener('click', (e) => {
  const item = e.target.closest('.menu-item');
  if (!item) return;
  toggleMenu(false);
  const action = item.dataset.action;
  if (action === 'settings') window.windowControls.openSettings();
  console.log('Меню:', action);
});