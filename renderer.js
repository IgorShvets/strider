// Список файлов и папок в заданной панели. Папки первыми, внутри — по имени.
function renderDirList(paneId, entries) {
  const pane = document.getElementById(paneId);
  pane.innerHTML = '';
  if (!entries.length) return;
  const list = document.createElement('ul');
  list.className = 'dir-list';
  entries.forEach((entry) => {
    const li = document.createElement('li');
    // Иконки и имена групп файлов красятся цветом из темы оформления
    const iconType = entry.isDirectory ? 'folder' : iconTypeForFile(entry.name);
    li.className = 'dir-list-item'
      + (iconType ? ` name-${iconType}` : '')
      + (entry.isDirectory ? ' dir' : '');
    li.textContent = entry.name;
    li.title = entry.isDirectory ? `${entry.name}/` : entry.name;
    if (iconType) {
      const icon = document.createElement('span');
      icon.className = `dir-icon dir-icon-${iconType}`;
      li.prepend(icon);
    }
    list.appendChild(li);
  });
  pane.appendChild(list);
}

// Шрифт всего приложения: CSS-переменная --app-font на корневом элементе
function applyFont(family) {
  if (family) document.documentElement.style.setProperty('--app-font', `"${family}", "Segoe UI", Tahoma, sans-serif`);
  else document.documentElement.style.removeProperty('--app-font');
}
window.windowControls.onFontFamily(applyFont);

// Размер шрифта всего приложения: CSS-переменная --app-font-size на корневом элементе
function applyFontSize(size) {
  if (size > 0) document.documentElement.style.setProperty('--app-font-size', `${size}px`);
  else document.documentElement.style.removeProperty('--app-font-size');
}
window.windowControls.onFontSize(applyFontSize);

// Имя папки/файла из пути: разбираем и Windows-разделители, и Unix-слэши
function baseNameOf(p) {
  const s = String(p || '').replace(/[\\/]+$/, '');
  const i = Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'));
  return i >= 0 ? s.slice(i + 1) : s;
}

// Каталог, содержимое которого сейчас в средней колонке.
// Кнопка «влево» поднимает его на уровень выше (в настройки не пишется).
let currentDir = '';

// Родительский путь: Windows-разделители и Unix-слэши.
// Корень диска (C:\) выше себя ничего не имеет — путь остаётся тем же.
function parentPathOf(p) {
  const s = String(p || '').replace(/[\\/]+$/, '');
  if (!s) return s;
  // корень диска (C:\) выше себя ничего не имеет — родитель остаётся тем же.
  // ВАЖНО: без слэша «C:» — это текущий каталог на диске, а не корень!
  if (/^[A-Za-z]:$/.test(s)) return s + '\\';
  const i = Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'));
  if (i < 0) return s;
  // C:\Users → родитель корень диска: C:\
  if (i === 2 && /^[A-Za-z]:/.test(s)) return s.slice(0, 2) + '\\';
  if (s.startsWith('/')) return '/';
  return s.slice(0, i);
}

// Левая колонка: каталог на уровень выше стартового; по центру: стартовый каталог
window.windowControls.listStartupParent().then((entries) => {
  renderDirList('pane-left', entries);
});
window.windowControls.listStartup().then((entries) => {
  renderDirList('pane-center', entries);
  // При запуске рамка-подсветка сразу встаёт в средней колонке — на первом элементе
  if (entries.length) focusCenterItem(entries[0].name);
});

// Рамка-подсветка в средней колонке: перемещается горячими клавишами из настроек
// (по умолчанию ↑/↓, настраиваются в окне настроек), выходящий за видимую
// область элемент подхватывается прокруткой.
// Возвращает функцию focusByName(name) — установить рамку на элемент по имени.
let listHotkeys = { cursorUp: ['ArrowUp'], cursorDown: ['ArrowDown'], cursorLeft: ['ArrowLeft'] };
window.windowControls.getSettings().then((s) => {
  currentDir = s.startupDir || '';
  if (s.hotkeys) listHotkeys = s.hotkeys;
});
window.windowControls.onHotkeysChanged((h) => { listHotkeys = h; });

function setupListFocusNavigation(paneId) {
  let index = -1;
  document.addEventListener('keydown', (e) => {
    // Сравниваем по event.code (физический код клавиши) — не зависит от раскладки
    const up = (listHotkeys.cursorUp || []).includes(e.code);
    const down = (listHotkeys.cursorDown || []).includes(e.code);
    const left = (listHotkeys.cursorLeft || []).includes(e.code);
    if (left) {
      goUpDir();
      e.preventDefault();
      return;
    }
    if (!up && !down) return;
    const items = document.querySelectorAll(`#${paneId} .dir-list-item`);
    if (!items.length) return;
    index = down
      ? Math.min(index + 1, items.length - 1)
      : Math.max(index - 1, 0);
    items.forEach((item, i) => item.classList.toggle('focused', i === index));
    items[index].scrollIntoView({ block: 'nearest' });
    e.preventDefault();
  });
  return function focusByName(name) {
    const items = document.querySelectorAll(`#${paneId} .dir-list-item`);
    for (let i = 0; i < items.length; i++) {
      if (items[i].textContent === name) {
        index = i;
        items.forEach((item, j) => item.classList.toggle('focused', j === index));
        items[i].scrollIntoView({ block: 'nearest' });
        return true;
      }
    }
    return false;
  };
}
const focusCenterItem = setupListFocusNavigation('pane-center');

// Корень файловой системы: Windows-раздел диска (C:\) или Unix-root (/).
// Выше корня каталога нет — подниматься некуда.
function isRootDir(p) {
  const s = String(p || '').replace(/[\\/]+$/, '');
  if (/^[A-Za-z]:$/.test(s)) return true;
  return s === '/' || s === '';
}

// «Курсор влево»: средняя колонка переходит в каталог уровнем выше,
// левая — в каталог ещё на уровень выше. На уровне корня — ничего не меняет.
function goUpDir() {
  if (!currentDir) return;
  // подняться выше уже нельзя — оставляем как есть
  if (isRootDir(currentDir)) return;
  currentDir = parentPathOf(currentDir);
  window.windowControls.listDirectory(currentDir).then((entries) => {
    renderDirList('pane-center', entries);
    // рамка-подсветка встаёт на первый элемент средней колонки
    if (entries.length) focusCenterItem(entries[0].name);
  });
  // левая колонка: содержимое каталога уровнем выше (с обработкой корня — диски)
  window.windowControls.listParentOf(currentDir).then((entries) => {
    renderDirList('pane-left', entries);
  });
}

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

// Закрытие по клику вне меню.
// ВАЖНО: клик по иконке (SVG внутри кнопки) даёт target = SVG, а не кнопку,
// поэтому проверяем через contains — иначе меню мгновенно закрывается.
document.addEventListener('click', (e) => {
  if (!menu.classList.contains('hidden') && !menu.contains(e.target) && !btnMenu.contains(e.target)) {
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
// Ширины частей храним в settings.json (ключ paneWidths).
function savePaneWidths() {
  const widths = Array.from(document.querySelectorAll('.pane'))
    .map((p) => Math.round(p.getBoundingClientRect().width));
  window.windowControls.saveSettings({ paneWidths: widths });
}

// При запуске восстанавливаем ширины частей как в прошлой сессии
window.windowControls.getSettings().then((s) => {
  applyFont(s.fontFamily || '');
  applyFontSize(s.fontSize || 0);
  if (Array.isArray(s.paneWidths) && s.paneWidths.length === 3) {
    document.querySelectorAll('.pane').forEach((p, i) => {
      p.style.flex = 'none';
      p.style.width = `${s.paneWidths[i]}px`;
    });
  }
});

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
      savePaneWidths(); // запоминаем положение линий
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

const MIN_EDGE = 100; // линия не ближе 100 px к краю окна
const MIN_CENTER = 100; // между линиями тоже не меньше 100 px

// При изменении размера окна фиксированные ширины частей пересчитываются
// пропорционально, с соблюдением минимума MIN_EDGE у каждой части.
let lastContentW = document.getElementById('content').clientWidth;
window.addEventListener('resize', () => {
  const panes = Array.from(document.querySelectorAll('.pane'));
  if (!panes[0].style.width) return; // ширины ещё не фиксированы — flex делит сам
  const contentW = document.getElementById('content').clientWidth;
  if (contentW === lastContentW) return;
  const ratio = contentW / lastContentW;
  lastContentW = contentW;
  let widths = panes.map((p) => Math.max(MIN_EDGE, p.getBoundingClientRect().width * ratio));
  // приводим сумму точно к ширине окна: разницу забираём у самой большой части
  const diff = contentW - 6 - widths.reduce((a, b) => a + b, 0); // 6 px — две линии по 3 px
  const maxI = widths.indexOf(Math.max(...widths));
  widths[maxI] = Math.max(MIN_EDGE, widths[maxI] + diff);
  panes.forEach((p, i) => { p.style.width = `${widths[i]}px`; });
});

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