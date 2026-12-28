// Центральная карта ассоциаций «расширение файла → иконка».
// Расширение ищется как окончание имени файла (без учёта регистра),
// поэтому составные окончания (.env.local, .pkr.hcl и т.п.) работают.
// Ключи — типы иконок: класс .dir-icon-<тип> в style.css,
// файл иконки — icons/default/<тип>.svg, цвет — --color-icon-<тип> в темах.

const FILE_ICON_EXTS = {
  // конфигурационные и описательные форматы
  configuration: [
    '.json', '.jsonc', '.yaml', '.yml', '.toml', '.xml', '.ini', '.cfg',
    '.conf', '.config', '.env', '.properties', '.plist', '.hcl', '.tf',
    '.editorconfig', '.gitignore', '.htaccess',
  ],
  // простой текст
  txt: ['.txt'],
};

// Тип иконки для файла по имени; null — если ни одному расширению имя не соответствует.
function iconTypeForFile(name) {
  const lower = String(name).toLowerCase();
  for (const [type, exts] of Object.entries(FILE_ICON_EXTS)) {
    for (const ext of exts) {
      if (lower.endsWith(ext)) return type;
    }
  }
  return null;
}