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
  markCurrentDirInLeftPane();
});
updatePathBar();
window.windowControls.listStartup().then((entries) => {
  renderDirList('pane-center', entries);
  // При запуске рамка-подсветка сразу встаёт в средней колонке — на первом элементе
  if (entries.length) listNav['pane-center'].focusByName(entries[0].name);
});

// Рамка-подсветка в средней колонке: перемещается горячими клавишами из настроек
// (по умолчанию ↑/↓, настраиваются в окне настроек), выходящий за видимую
// область элемент подхватывается прокруткой.
// Возвращает функцию focusByName(name) — установить рамку на элемент по имени.
let listHotkeys = { cursorUp: ['ArrowUp'], cursorDown: ['ArrowDown'], cursorLeft: ['ArrowLeft', 'Backspace'], cursorRight: ['ArrowRight', 'Space', 'Enter'] };
window.windowControls.getSettings().then((s) => {
  currentDir = s.startupDir || '';
  // подсвечиваем в левой колонке стартовый каталог (если левая колонка уже отрисована)
  markCurrentDirInLeftPane();
  updatePathBar();
  // объединяем с дефолтами: если в сохранённых настройках нет какого-то
  // действия (например, оно добавлено новой версией) — используем дефолт
  if (s.hotkeys) listHotkeys = Object.assign({}, listHotkeys, s.hotkeys);
});
window.windowControls.onHotkeysChanged((h) => { listHotkeys = Object.assign({}, listHotkeys, h); });

// Какое пространство сейчас активно (в какой колонке работают стрелки ↑/↓)
let activePaneId = 'pane-center';
const listNav = {};

function setupListFocusNavigation(paneId) {
  let index = -1;

  // ставим рамку-подсветку на элемент i; рамка бывает только в одном пространстве
  function focusItem(i, items) {
    index = i;
    document.querySelectorAll('.dir-list-item.focused')
      .forEach((el) => el.classList.remove('focused'));
    activePaneId = paneId;
    if (items[i]) {
      items[i].classList.add('focused');
      items[i].scrollIntoView({ block: 'nearest' });
    }
  }

  listNav[paneId] = {
    focusByName(name) {
      const items = document.querySelectorAll(`#${paneId} .dir-list-item`);
      for (let i = 0; i < items.length; i++) {
        if (items[i].textContent === name) {
          focusItem(i, items);
          return true;
        }
      }
      return false;
    },
    focusFirst() {
      const items = document.querySelectorAll(`#${paneId} .dir-list-item`);
      if (items.length) focusItem(0, items);
    },
    // перемещение рамки на шаг вниз/вверх по списку этого пространства
    step(down) {
      const items = document.querySelectorAll(`#${paneId} .dir-list-item`);
      if (!items.length) return;
      const next = down
        ? Math.min(index + 1, items.length - 1)
        : Math.max(index - 1, 0);
      focusItem(next, items);
    },
  };
}
setupListFocusNavigation('pane-center');
setupListFocusNavigation('pane-left');

// Единственный обработчик клавиатуры для списков.
// Сравниваем по event.code (физический код клавиши) — не зависит от раскладки.
document.addEventListener('keydown', (e) => {
  // пока фокус в текстовом поле (например, редактирование пути),
  // горячие клавиши не срабатывают
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const up = (listHotkeys.cursorUp || []).includes(e.code);
  const down = (listHotkeys.cursorDown || []).includes(e.code);
  const left = (listHotkeys.cursorLeft || []).includes(e.code);
  const right = (listHotkeys.cursorRight || []).includes(e.code);
  if (left) {
    goUpDir();
    e.preventDefault();
    return;
  }
  if (right) {
    // каждая функция работает только в своём пространстве (фокус в левой —
    // открывает выбор в средней; фокус в средней — входит в каталог)
    openCenterSelection();
    openLeftSelection();
    e.preventDefault();
    return;
  }
  if (!up && !down) return;
  // стрелки ↑/↓ работают только в активном пространстве
  if (listNav[activePaneId]) listNav[activePaneId].step(down);
  e.preventDefault();
});

// Запоминание позиции курсора при уходе из каталога: при возврате
// в уже посещённый каталог курсор встаёт на то место, где был, когда
// мы из него уходили. Ключ — путь каталога, значение — индекс элемента.
const dirCursorPos = new Map();

// запоминаем позицию курсора в средней колонке для каталога dir
// (средняя колонка в этот момент показывает его содержимое)
function rememberCursorPos(dir) {
  const items = document.querySelectorAll('#pane-center .dir-list-item');
  for (let i = 0; i < items.length; i++) {
    if (items[i].classList.contains('focused')) {
      dirCursorPos.set(dir, i);
      return;
    }
  }
}

// показать содержимое каталога dir в средней колонке и поставить рамку:
// на запомненную позицию (если каталог уже посещали), иначе на первый элемент.
// preferName — имя элемента, на котором поставить рамку в незнакомом
// каталоге (используется при движении «влево»: курсор встаёт на папку,
// из которой мы вышли)
function showCenterDir(dir, preferName) {
  window.windowControls.listDirectory(dir).then((entries) => {
    renderDirList('pane-center', entries);
    if (entries.length) {
      let pos = 0;
      if (dirCursorPos.has(dir)) {
        pos = Math.min(dirCursorPos.get(dir), entries.length - 1);
      } else if (preferName) {
        const idx = entries.findIndex((e) => e.name === preferName);
        if (idx >= 0) pos = idx;
      }
      listNav['pane-center'].focusByName(entries[pos].name);
    }
  });
}

// Корень файловой системы: Windows-раздел диска (C:\) или Unix-root (/).
// Выше корня каталога нет — подниматься некуда.
function isRootDir(p) {
  const s = String(p || '').replace(/[\\/]+$/, '');
  if (/^[A-Za-z]:$/.test(s)) return true;
  return s === '/' || s === '';
}

// «Курсор влево»: средняя колонка переходит в каталог уровнем выше,
// левая — в каталог ещё на уровень выше. На уровне корня среднее
// пространство не меняется — фокус переходит в левое пространство.
function goUpDir() {
  // когда фокус уже в левом пространстве — подняться выше некуда
  if (activePaneId === 'pane-left') return;
  if (!currentDir) return;
  // подняться выше корня нельзя — переводим фокус в левое пространство.
  // Запоминаем позицию курсора в средней колонке: когда фокус вернётся
  // обратно в среднюю колонку (стрелка «вправо» из левой), курсор встанет
  // на то место, где был, когда мы уходили в левую часть.
  if (isRootDir(currentDir)) {
    rememberCursorPos(currentDir);
    listNav['pane-left'].focusFirst();
    return;
  }
  rememberCursorPos(currentDir);
  // имя папки, из которой выходим: в незнакомом родителе курсор
  // встанет на неё
  const exitedName = baseNameOf(currentDir);
  currentDir = parentPathOf(currentDir);
  showCenterDir(currentDir, exitedName);
  // левая колонка: содержимое каталога уровнем выше (с обработкой корня — диски)
  window.windowControls.listParentOf(currentDir).then((entries) => {
    renderDirList('pane-left', entries);
    markCurrentDirInLeftPane();
  });
  updatePathBar();
}

// Полный путь элемента, выбранного в списке: имя вложенного элемента
// внутри каталога base. Имена-корни диска («C:») и абсолютные пути
// (Linux) используются как есть.
function joinChildPath(base, name) {
  const n = String(name || '');
  // диск Windows: «C:» → «C:\»
  if (/^[A-Za-z]:$/.test(n)) return n + '\\';
  // абсолютный путь (Linux: точки монтирования, домашняя папка)
  if (n.startsWith('/')) return n;
  // обычный случай: base + имя
  const b = String(base || '');
  if (!b) return n;
  if (/[\\/]$/.test(b)) return b + n;
  return b + '\\' + n;
}

// Полный путь элемента, выбранного в левой колонке.
// Левая колонка показывает каталог уровнем выше текущего: содержимое
// родителя, а на корне диска — диски (C:, D: ...) или точки монтирования.
function leftEntryPath(name) {
  return joinChildPath(parentPathOf(currentDir), name);
}

// Подсветка в левой колонке того элемента, путь которого совпадает с
// currentDir — то есть каталога (диска), содержимое которого сейчас
// открыто в средней колонке. Класс снимается со всех элементов и
// ставится ровно одному.
function markCurrentDirInLeftPane() {
  const norm = (p) => String(p || '').replace(/[\\/]+$/, '');
  const cur = norm(currentDir);
  document.querySelectorAll('#pane-left .dir-list-item').forEach((el) => {
    el.classList.toggle('current-dir', !!cur && norm(leftEntryPath(el.textContent)) === cur);
  });
}

// Строка пути под заголовком: показывает путь текущего каталога
// (содержимого средней колонки) кликабельными сегментами. Клик по
// сегменту открывает этот каталог в средней колонке; в левой колонке
// появляется его родитель. Клик по корневому сегменту — как при
// движении «выше корня»: фокус уходит в левую колонку.
function updatePathBar() {
  const bar = document.getElementById('pathbar');
  if (!bar) return;
  // удаляем только сегменты пути. НЕ bar.textContent = '' — это
  // удалило бы из DOM поле ввода (оно потомок строки), и оно стало бы
  // «призрачным»: невидимым, без фокуса, а класс .editing скрывал бы
  // сегменты — строка выглядела бы пустой навсегда.
  bar.querySelectorAll('.path-seg, .path-sep').forEach((el) => el.remove());
  bar.title = currentDir || '';
  const parts = String(currentDir || '').split(/[\\/]+/).filter(Boolean);
  if (!parts.length) return;
  const isWin = /^[A-Za-z]:$/.test(parts[0]);
  const sep = isWin ? '\\' : '/';
  parts.forEach((name, i) => {
    if (i > 0) {
      const s = document.createElement('span');
      s.className = 'path-sep';
      s.textContent = sep;
      bar.appendChild(s);
    }
    const span = document.createElement('span');
    span.className = 'path-seg';
    span.textContent = name;
    // префикс пути до этого сегмента включительно
    span.dataset.path = isWin
      ? (i === 0 ? parts[0] + '\\' : parts.slice(0, i + 1).join('\\'))
      : '/' + parts.slice(0, i + 1).join('/');
    span.title = span.dataset.path;
    bar.appendChild(span);
  });
}

// Клик по сегменту строки пути: переход в этот каталог.
// Клик по пустому месту строки и правая кнопка мыши — переход
// в режим редактирования пути текстом.
document.getElementById('pathbar').addEventListener('click', (e) => {
  if (e.target.id === 'pathbar') {
    startPathEdit();
    return;
  }
  const seg = e.target.closest('.path-seg');
  if (!seg || !seg.dataset.path) return;
  const p = seg.dataset.path;
  rememberCursorPos(currentDir);
  // корневой сегмент: как при движении «выше корня» — фокус в левую колонку
  if (isRootDir(p)) {
    listNav['pane-left'].focusFirst();
    return;
  }
  currentDir = p;
  showCenterDir(currentDir);
  // левая колонка: родитель открытый каталог
  window.windowControls.listParentOf(currentDir).then((entries) => {
    renderDirList('pane-left', entries);
    markCurrentDirInLeftPane();
  });
  updatePathBar();
});
document.getElementById('pathbar').addEventListener('contextmenu', (e) => {
  e.preventDefault();
  startPathEdit();
});

// ─── Режим редактирования строки пути ───────────────────────────────
// Правая кнопка мыши по строке пути (или левая — по её пустому месту)
// включает редактирование: путь правится текстом. Backspace стирает
// каталоги целыми объектами (не по буквам); при наборе имени появляется
// выпадающий список существующих файлов и папок текущего каталога.
// Вставленный путь проверяется и затем обрабатывается штатно.

let pathEditInput = null;
let pathSuggestBox = null;
let pathSuggestEntries = [];
let pathSuggestIndex = -1;

function ensurePathEditUI() {
  if (pathEditInput) return;
  const bar = document.getElementById('pathbar');
  pathEditInput = document.createElement('input');
  pathEditInput.id = 'path-edit';
  pathEditInput.spellcheck = false;
  pathEditInput.style.display = 'none';
  pathEditInput.addEventListener('input', () => { updatePathSuggestions(); logPathEdit('ввод текста'); });
  pathEditInput.addEventListener('keydown', onPathEditKeydown);
  pathEditInput.addEventListener('blur', stopPathEdit);
  bar.appendChild(pathEditInput);

  pathSuggestBox = document.createElement('div');
  pathSuggestBox.id = 'path-suggest';
  pathSuggestBox.addEventListener('mousedown', (e) => {
    const item = e.target.closest('.path-suggest-item');
    if (!item) return;
    e.preventDefault(); // не отдаём фокус полю ввода
    applySuggestion(Number(item.dataset.idx));
  });
  document.body.appendChild(pathSuggestBox);
}

// Временное логирование действий с путём (файл PATH_EDIT_LOG.txt, удалить потом)
function logPathEdit(action) {
  try {
    const v = pathEditInput ? pathEditInput.value : '';
    const t = new Date().toISOString().slice(11, 23);
    window.windowControls.logPathEdit(`${t} ${action} | путь: ${v}`);
  } catch (_) {}
}

function startPathEdit() {
  ensurePathEditUI();
  const bar = document.getElementById('pathbar');
  bar.classList.add('editing');
  pathEditInput.style.display = '';
  pathEditInput.value = currentDir || '';
  pathEditInput.focus();
  // курсор в конец пути: Backspace затем стирает каталоги по одному,
  // а не вырезает весь путь сразу (как это было с выделением всего)
  pathEditInput.setSelectionRange(pathEditInput.value.length, pathEditInput.value.length);
  logPathEdit('старт редактирования');
  updatePathSuggestions();
}

function stopPathEdit() {
  hidePathSuggestions();
  if (!pathEditInput) return;
  pathEditInput.style.display = 'none';
  const bar = document.getElementById('pathbar');
  if (bar) bar.classList.remove('editing');
  updatePathBar();
}

function onPathEditKeydown(e) {
  logPathEdit(`клавиша: ${e.key}`);
  if (e.key === 'Enter') {
    e.preventDefault();
    if (pathSuggestEntries.length && pathSuggestIndex >= 0) {
      const en = pathSuggestEntries[pathSuggestIndex];
      applySuggestion(pathSuggestIndex);
      // выбор подсказки-каталога сразу ведёт в этот каталог —
      // штатная навигация, как при подтверждении введённого пути
      if (en && en.isDirectory) confirmPathEdit();
    } else {
      confirmPathEdit();
    }
    return;
  }
  if (e.key === 'Escape') {
    e.preventDefault();
    stopPathEdit();
    return;
  }
  if (e.key === 'Backspace') {
    e.preventDefault();
    backspacePathSegment();
    applyEditedPathToPanes();
    updatePathSuggestions();
    logPathEdit(`после Backspace | путь: ${pathEditInput.value}`);
    return;
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (!pathSuggestEntries.length) {
      // по нажатию «вниз» с фокусом в строке пути показываем подсказки,
      // даже если вводить имя ещё не начали
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        updatePathSuggestions(true);
      }
      return;
    }
    e.preventDefault();
    movePathSuggestSelection(e.key === 'ArrowDown' ? 1 : -1);
  }
}

// Backspace стирает каталог как объект: удаляется последний сегмент пути
// (всё после последнего разделителя, включая недописанный сегмент).
// Если сегмент стирать не из чего — обычный посимвольный Backspace.
function backspacePathSegment() {
  const v = pathEditInput.value;
  let start = pathEditInput.selectionStart;
  const end = pathEditInput.selectionEnd;
  if (start !== end) {
    pathEditInput.value = v.slice(0, start) + v.slice(end);
    start = end = start;
  }
  if (start === 0) return;
  const before = v.slice(0, start);
  // стирать только каталоги, до корня: путь заканчивается на \ или /
  if (/^[\\/]$/.test(before)) return;
  // корень диска (C: или C:\) → сводим к голому корню (\ или /)
  if (/^[A-Za-z]:[\\/]?$/.test(before)) {
    if (start !== before.length) return; // курсор не в конце — не трогаем
    pathEditInput.value = '\\'; // виндовый корень диска — одна \
    pathEditInput.setSelectionRange(1, 1);
    return;
  }
  const m = before.match(/^(.*[\\/])([^\\/]*)$/);
  // m[1] — всё до последнего разделителя включительно; его длина —
  // позиция среза (m.index здесь не подходит: он всегда 0)
  if (m && m[1].length < start) {
    // стираем имя каталога целиком, но сам разделитель оставляем:
    // после каждого стирания путь заканчивается на «\» (или «/»)
    pathEditInput.value = m[1] + v.slice(end);
    pathEditInput.setSelectionRange(m[1].length, m[1].length);
  } else if (m) {
    // путь заканчивается на разделитель: стираем имя перед ним,
    // разделитель остаётся на месте
    const base = before.slice(0, start - 1);
    const m2 = base.match(/^(.*[\\/])([^\\/]*)$/);
    if (m2) {
      pathEditInput.value = m2[1] + v.slice(end);
      pathEditInput.setSelectionRange(m2[1].length, m2[1].length);
    } else {
      // стирать уже нечего — обычный посимвольный Backspace
      pathEditInput.value = before.slice(0, start - 1) + v.slice(end);
      pathEditInput.setSelectionRange(start - 1, start - 1);
    }
  } else {
    // стирать уже нечего — обычный посимвольный Backspace
    pathEditInput.value = before.slice(0, start - 1) + v.slice(end);
    pathEditInput.setSelectionRange(start - 1, start - 1);
  }
}

// При стирании каталога BackSpace'ом синхронизируем панели так же,
// как при обычной навигации («Курсор влево»): оставшийся путь становится
// путём средней части, в левой части показываем его родительский каталог.
// Пустой путь или корень синхронизировать не нужно — стирать уже нечего,
// редактирование продолжается.
function applyEditedPathToPanes() {
  let p = String(pathEditInput.value || '').replace(/[\\/]+$/, '');
  if (/^[A-Za-z]:$/.test(p)) p += '\\';
  if (!p || isRootDir(p)) return;
  const snapshot = pathEditInput.value;
  window.windowControls.pathExists(p).then((exists) => {
    if (!exists) return;
    // пока ждали ответа, пользователь мог продолжить стирать —
    // не мешаем состоянию, которое уже устарело
    if (pathEditInput.value !== snapshot) return;
    rememberCursorPos(currentDir);
    // имя папки, которую только что стёрли: в незнакомом родителе
    // курсор встанет на неё — как при обычном движении «влево»
    const exitedName = baseNameOf(currentDir);
    currentDir = p;
    showCenterDir(currentDir, exitedName);
    // левая колонка: содержимое родительского каталога (корень — диски)
    window.windowControls.listParentOf(currentDir).then((entries) => {
      renderDirList('pane-left', entries);
      markCurrentDirInLeftPane();
    });
    updatePathBar();
  });
}

// Подтверждение введённого пути: проверяем, что он существует,
// и затем обрабатываем штатно — по логике строки пути.
function confirmPathEdit() {
  const raw = pathEditInput.value.trim();
  if (!raw) {
    stopPathEdit();
    return;
  }
  let p = raw.replace(/[\\/]+$/, '');
  if (!p) {
    // путь свёлся к голому \ или / — это корень: как «выше корня»
    stopPathEdit();
    rememberCursorPos(currentDir);
    listNav['pane-left'].focusFirst();
    return;
  }
  if (/^[A-Za-z]:$/.test(p)) p += '\\';
  window.windowControls.pathExists(p).then((exists) => {
    if (!exists) {
      // кратковременно подсвечиваем строку пути — путь не найден
      const bar = document.getElementById('pathbar');
      bar.classList.add('path-invalid');
      setTimeout(() => bar.classList.remove('path-invalid'), 600);
      return;
    }
    stopPathEdit();
    rememberCursorPos(currentDir);
    if (isRootDir(p)) {
      // корень: как при движении «выше корня» — фокус в левую колонку
      listNav['pane-left'].focusFirst();
      return;
    }
    currentDir = p;
    showCenterDir(currentDir);
    window.windowControls.listParentOf(currentDir).then((entries) => {
      renderDirList('pane-left', entries);
      markCurrentDirInLeftPane();
    });
    updatePathBar();
  });
}

// При наборе имени показываем существующие каталоги, в котором
// находится недособранный последний сегмент пути. По нажатию «вниз»
// подсказки открываются принудительно (showAllDirs=true) — даже когда
// имя ещё не вводится и показываются все каталоги родителя.
function updatePathSuggestions(showAllDirs) {
  const v = pathEditInput.value;
  const i = Math.max(v.lastIndexOf('\\'), v.lastIndexOf('/'));
  const parent = i >= 0 ? v.slice(0, i) : '';
  const prefix = v.slice(i + 1);
  if ((!prefix && !showAllDirs) || !parent) {
    hidePathSuggestions();
    return;
  }
  window.windowControls.listDirectory(parent).then((entries) => {
    // в подсказках пути показываем только каталоги — файлы в путь не входят
    const matches = entries.filter(
      (en) => en.isDirectory && en.name.toLowerCase().startsWith(prefix.toLowerCase())
    );
    showPathSuggestions(matches);
  }).catch(() => hidePathSuggestions());
}

function showPathSuggestions(entries) {
  pathSuggestEntries = entries;
  pathSuggestIndex = -1;
  renderPathSuggestions();
}

function renderPathSuggestions() {
  if (!pathSuggestEntries.length) {
    hidePathSuggestions();
    return;
  }
  pathSuggestBox.textContent = '';
  pathSuggestEntries.forEach((en, idx) => {
    const div = document.createElement('div');
    div.className = 'path-suggest-item' + (idx === pathSuggestIndex ? ' active' : '');
    div.dataset.idx = idx;
    div.textContent = en.name;
    pathSuggestBox.appendChild(div);
  });
  const r = document.getElementById('pathbar').getBoundingClientRect();
  pathSuggestBox.style.display = 'block';
  pathSuggestBox.style.left = r.left + 'px';
  pathSuggestBox.style.top = r.bottom + 'px';
  pathSuggestBox.style.minWidth = Math.max(r.width, 220) + 'px';
}

function hidePathSuggestions() {
  pathSuggestEntries = [];
  pathSuggestIndex = -1;
  if (pathSuggestBox) pathSuggestBox.style.display = 'none';
}

function movePathSuggestSelection(d) {
  if (!pathSuggestEntries.length) return;
  pathSuggestIndex = (pathSuggestIndex + d + pathSuggestEntries.length) % pathSuggestEntries.length;
  renderPathSuggestions();
  const act = pathSuggestBox.querySelector('.active');
  if (act) act.scrollIntoView({ block: 'nearest' });
}

// Подстановка выбранного предложения: имя целиком; у каталогов
// добавляется разделитель, чтобы можно было продолжать набор.
function applySuggestion(idx) {
  const en = pathSuggestEntries[idx];
  if (!en) return;
  const v = pathEditInput.value;
  const i = Math.max(v.lastIndexOf('\\'), v.lastIndexOf('/'));
  const sep = v.includes('\\') ? '\\' : '/';
  const parent = i >= 0 ? v.slice(0, i + 1) : '';
  pathEditInput.value = parent + en.name + (en.isDirectory ? sep : '');
  pathEditInput.focus();
  updatePathSuggestions();
}

// «Курсор вправо» в средней колонке: вход в выбранный каталог.
// Средняя колонка переходит в него; левая колонка показывает каталог
// уровнем выше содержимого средней (родителя вошедшего каталога) —
// та же инвариантность, что и при движении «←».
function openCenterSelection() {
  if (activePaneId !== 'pane-center') return;
  const focused = document.querySelector('#pane-center .dir-list-item.focused');
  if (!focused || !focused.classList.contains('dir')) return;
  rememberCursorPos(currentDir);
  const dirPath = joinChildPath(currentDir, focused.textContent);
  currentDir = dirPath;
  showCenterDir(dirPath);
  // левая колонка: каталог уровнем выше содержимого средней колонки
  // (родитель вошедшего каталога — тот каталог, из которого мы в него вошли)
  window.windowControls.listParentOf(dirPath).then((entries) => {
    renderDirList('pane-left', entries);
    markCurrentDirInLeftPane();
  });
  updatePathBar();
}

// «Курсор вправо»: открыть каталог, выбранный в левой колонке, в средней части окна.
// Работает только когда фокус в левом пространстве и выбран каталог (не файл).
function openLeftSelection() {
  if (activePaneId !== 'pane-left') return;
  const focused = document.querySelector('#pane-left .dir-list-item.focused');
  if (!focused || !focused.classList.contains('dir')) return;
  rememberCursorPos(currentDir);
  const dirPath = leftEntryPath(focused.textContent);
  currentDir = dirPath;
  showCenterDir(dirPath);
  // левая колонка не перерисовывается, но подсветка переходит на открытый элемент
  markCurrentDirInLeftPane();
  updatePathBar();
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