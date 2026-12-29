// Центральная карта ассоциаций «расширение файла → иконка».
// Расширение ищется как окончание имени файла (без учёта регистра),
// поэтому составные окончания (.env.local, .fb2.zip и т.п.) работают.
// При пересечениях (.nii.gz и .gz, .td.cfg и .cfg и т.п.) побеждает
// самое длинное окончание; при равной длине — группа, объявленная раньше.
// Ключи — типы иконок: класс .dir-icon-<тип> в style.css,
// файл иконки — icons/default/<тип>.svg, цвет — --color-icon-<тип> в темах.
// Состав групп — из justTry/DELE_LATER.txt (дедуплицирован: каждое
// расширение встречается один раз, порядок групп = порядок проверки).

const FILE_ICON_EXTS = {
  // конфигурационные и описательные форматы
  configuration: [
    '.json', '.jsonc', '.yaml', '.yml', '.toml', '.xml', '.ini', '.cfg',
    '.conf', '.config', '.env', '.properties', '.plist', '.hcl', '.tf',
    '.editorconfig', '.gitignore', '.htaccess',
  ],
  // документы и офисные форматы
  doc: [
    '.doc', '.docx', '.docm', '.dot', '.dotx', '.rtf', '.odt', '.txt',
    '.pdf', '.xls', '.xlsx', '.xlsm', '.xlsb', '.xlt', '.xltx', '.ods',
    '.csv', '.tsv', '.ppt', '.pptx', '.pptm', '.pps', '.ppsx', '.odp',
    '.md', '.one', '.vsdx', '.mpp', '.pub',
  ],
  // книги и электронные издания
  epub: [
    '.epub', '.djvu', '.fb2', '.fb2.zip', '.mobi', '.azw', '.azw3', '.kfx',
    '.lit', '.lrf', '.pdb', '.cbr', '.cbz', '.chm',
  ],
  // изображения
  image: [
    '.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.avif', '.heic',
    '.heif', '.bmp', '.tiff', '.tif', '.ico', '.psd', '.ai', '.eps', '.cdr',
    '.raw', '.cr2', '.cr3', '.nef', '.arw', '.dng', '.tga', '.exr', '.hdr',
    '.jfif',
  ],
  // аудио
  audio: [
    '.mp3', '.wav', '.flac', '.aac', '.ogg', '.oga', '.opus', '.m4a', '.m4b',
    '.wma', '.alac', '.aiff', '.aif', '.ape', '.wv', '.dsf', '.dff', '.ac3',
    '.dts', '.amr', '.mid', '.midi', '.mod', '.xm', '.it', '.s3m',
  ],
  // видео
  video: [
    '.mp4', '.mkv', '.avi', '.mov', '.wmv', '.webm', '.flv', '.m4v', '.mpg',
    '.mpeg', '.3gp', '.3g2', '.ts', '.m2ts', '.mts', '.vob', '.ogv', '.divx',
    '.xvid', '.asf', '.rm', '.rmvb', '.swf', '.f4v',
  ],
  // субтитры
  subtitles: [
    '.srt', '.ass', '.ssa', '.vtt', '.sub', '.idx', '.smi', '.sami', '.sbv',
    '.dfxp', '.ttml', '.stl', '.lrc', '.usf', '.sup',
  ],
  // архивы
  archive: [
    '.zip', '.rar', '.7z', '.tar', '.gz', '.tgz', '.bz2', '.tbz2', '.xz',
    '.txz', '.zst', '.tzst', '.lz', '.lzma', '.lz4', '.cab', '.arj', '.ace',
    '.lzh', '.lha', '.jar', '.war', '.ear', '.apk', '.ipa', '.deb', '.rpm',
    '.cpio', '.z', '.arc', '.pak',
  ],
  // образы дисков
  diskimage: [
    '.iso', '.img', '.dmg', '.vhd', '.vhdx', '.vmdk', '.vdi', '.qcow2',
    '.qcow', '.bin', '.cue', '.nrg', '.mdf', '.mds', '.ccd', '.daa', '.uif',
    '.isz', '.wim', '.esd', '.toast', '.hdd',
  ],
  // исполняемые файлы и скрипты запуска
  exe: [
    '.exe', '.msi', '.msix', '.appx', '.com', '.scr', '.bat', '.cmd', '.ps1',
    '.vbs', '.wsf', '.sh', '.bash', '.zsh', '.run', '.appimage', '.snap',
    '.flatpak', '.app', '.pkg', '.command', '.aab', '.xapk', '.pyc', '.pyo',
    '.elf', '.out', '.xbe', '.xex', '.nro', '.nsp', '.cia',
  ],
  // системные файлы
  system: [
    '.sys', '.dll', '.drv', '.so', '.dylib', '.ocx', '.cpl', '.msc', '.inf',
    '.cat', '.reg', '.dat', '.dmp', '.hdmp', '.mdmp', '.efi', '.rom', '.bios',
    '.ko', '.service', '.socket', '.timer', '.target', '.desktop', '.kext',
    '.bundle', '.framework', '.lnk', '.url', '.pif', '.manifest', '.mui',
    '.nls', '.tlb', '.vxd', '.386', '.msu', '.swap', '.swp', '.pagefile',
  ],
  // шрифты
  font: [
    '.ttf', '.otf', '.woff', '.woff2', '.eot', '.ttc', '.otc', '.pfb', '.pfm',
    '.pfa', '.afm', '.fon', '.fnt', '.bdf', '.pcf', '.sfd', '.dfont', '.suit',
    '.glif', '.ufo',
  ],
  // исходный код
  code: [
    '.py', '.pyw', '.js', '.jsx', '.mjs', '.cjs', '.tsx', '.c', '.h', '.cpp',
    '.hpp', '.cc', '.cxx', '.hh', '.cs', '.java', '.kt', '.kts', '.go', '.rs',
    '.swift', '.m', '.mm', '.php', '.rb', '.pl', '.pm', '.lua', '.r', '.jl',
    '.scala', '.groovy', '.dart', '.ex', '.exs', '.erl', '.hrl', '.hs', '.lhs',
    '.clj', '.cljs', '.cljc', '.fs', '.fsi', '.fsx', '.vb', '.pas', '.dpr',
    '.asm', '.s', '.v', '.sv', '.vhdl', '.sql', '.fish', '.psm1', '.zig',
    '.nim', '.cr', '.d', '.ada', '.adb', '.ads', '.f', '.f90', '.f95', '.cob',
    '.cbl', '.lisp', '.lsp', '.el', '.scm', '.rkt', '.ml', '.mli', '.sol',
    '.gd', '.glsl', '.hlsl', '.wgsl',
  ],
  // базы данных
  database: [
    '.db', '.sqlite', '.sqlite3', '.db3', '.s3db', '.sl3', '.mdb', '.accdb',
    '.accde', '.accdt', '.dump', '.bak', '.ldf', '.ndf', '.ibd', '.frm',
    '.myd', '.myi', '.odb', '.fdb', '.gdb', '.nsf', '.dbf', '.dbc', '.dbt',
    '.fpt', '.cdx', '.ntx', '.rdb', '.aof', '.wal', '.shm', '.journal',
    '.bson', '.realm', '.kdbx', '.leveldb', '.sst', '.parquet', '.avro',
    '.orc', '.feather', '.arrow', '.h5', '.hdf5', '.duckdb',
  ],
  // резервные копии
  backup: [
    '.backup', '.bkp', '.old', '.orig', '.sav', '.sql.gz', '.tar.gz',
    '.tar.zst', '.tib', '.tibx', '.vbk', '.vib', '.vbm', '.mrimg', '.adi',
    '.pbd', '.gho', '.ghs', '.spf', '.spi', '.swm', '.bkf', '.nbu', '.ab',
    '.ipsw', '.sparsebundle', '.sparseimage', '.ova', '.ovf', '.snapshot',
    '.qbb', '.qbw', '.1cd', '.dt', '.cf',
  ],
  // веб-страницы
  webpage: [
    '.html', '.htm', '.xhtml', '.xht', '.shtml', '.shtm', '.mhtml',
  ],
  // 3D-модели
  model3d: [
    '.obj', '.fbx', '.gltf', '.glb', '.blend', '.max', '.3ds', '.ma', '.mb',
    '.c4d', '.dae', '.usd', '.usda', '.usdc', '.usdz', '.abc', '.ply', '.x3d',
    '.wrl', '.vrml', '.3mf', '.amf', '.gcode', '.ztl', '.zpr', '.lwo', '.lws',
    '.xsi', '.skp', '.vrm', '.pmd', '.pmx', '.mdl', '.md2', '.md3', '.md5mesh',
    '.smd', '.b3d', '.ms3d', '.ac', '.ase', '.off', '.mtl', '.spp', '.sbs',
    '.sbsar',
  ],
  // чертежи и САПР
  cad: [
    '.dwg', '.dxf', '.dwf', '.dwfx', '.dwt', '.dws', '.step', '.stp', '.iges',
    '.igs', '.sat', '.sab', '.3dm', '.sldprt', '.sldasm', '.slddrw', '.prt',
    '.drw', '.ipt', '.iam', '.idw', '.ipn', '.catpart', '.catproduct',
    '.catdrawing', '.cgr', '.par', '.psm', '.dft', '.cdw', '.m3d', '.a3d',
    '.spw', '.frw', '.f3d', '.f3z', '.fcstd', '.rvt', '.rfa', '.rte', '.rft',
    '.ifc', '.nwd', '.nwc', '.nwf', '.pln', '.pla', '.gsm', '.dgn', '.plt',
    '.hpgl',
  ],
  // проекты мультимедиа
  project: [
    '.drp', '.dra', '.prproj', '.aep', '.aet', '.veg', '.vf', '.fcp',
    '.fcpxml', '.fcpbundle', '.motn', '.avp', '.avb', '.aaf', '.omf', '.edl',
    '.mlt', '.kdenlive', '.osp', '.camproj', '.tscproj', '.wlmp', '.mswmm',
    '.vproj', '.flp', '.als', '.alp', '.ptx', '.ptf', '.cpr', '.npr',
    '.logicx', '.band', '.rpp', '.rpp-bak', '.sesx', '.aup', '.aup3',
    '.ardour', '.xrns', '.reason', '.sng', '.nki', '.fxp', '.fxb', '.vst',
    '.vst3', '.au',
  ],
  // ключи и сертификаты
  certkey: [
    '.pem', '.crt', '.cer', '.der', '.p7b', '.p7c', '.p7s', '.p12', '.pfx',
    '.key', '.csr', '.jks', '.keystore', '.bks', '.kdb', '.asc', '.gpg',
    '.pgp', '.sig', '.p8', '.pk8', '.ppk', '.ovpn', '.mobileprovision',
    '.provisionprofile', '.crl', '.spc', '.age', '.enc',
  ],
  // торренты
  torrent: [
    '.torrent', '.fastresume', '.!qb', '.!ut', '.part', '.aria2', '.resume',
    '.bc!', '.bt!', '.td', '.td.cfg', '.dlc', '.ccf', '.rsdf', '.magnet',
    '.p2p', '.emulecollection', '.met',
  ],
  // журналы (логи)
  log: [
    '.log', '.logs', '.err', '.trace', '.trc', '.evtx', '.evt', '.etl',
    '.syslog', '.crash', '.ips', '.diag', '.wer', '.rpt', '.har', '.pcap',
    '.pcapng', '.cap', '.audit', '.debug', '.xlog', '.tlog', '.ulog', '.alog',
    '.blog', '.jsonl', '.ndjson',
  ],
  // временные файлы
  temp: [
    '.tmp', '.temp', '.cache', '.swo', '.swn', '.~', '.lock', '.lck', '.pid',
    '.crdownload', '.download', '.partial', '.opdownload', '.asd', '.wbk',
    '.tmp$', '.$$$', '.chk', '.gid', '.fts', '.ftg', '.thumbs.db', '.ds_store',
  ],
  // геодезия и карты
  geo: [
    '.gpx', '.kml', '.kmz', '.geojson', '.topojson', '.shp', '.shx', '.prj',
    '.cpg', '.qpj', '.gpkg', '.mbtiles', '.pmtiles', '.osm', '.pbf',
    '.osm.pbf', '.gml', '.wkt', '.wkb', '.mif', '.tab', '.map', '.geotiff',
    '.ecw', '.jp2', '.sid', '.dem', '.hgt', '.dt0', '.dt1', '.dt2', '.las',
    '.laz', '.e57', '.xyz', '.nmea', '.fit', '.tcx', '.wpt', '.trk', '.mp',
    '.nm2', '.nm7', '.qgs', '.qgz', '.mxd', '.aprx', '.lyr', '.lyrx', '.sld',
    '.qml',
  ],
  // наука и данные исследований
  science: [
    '.mat', '.npy', '.npz', '.hdf', '.he5', '.nc', '.cdf', '.grib', '.grib2',
    '.grb', '.fits', '.zsav', '.por', '.dta', '.rds', '.rda', '.rdata',
    '.sas7bdat', '.xpt', '.ipynb', '.rmd', '.qmd', '.nb', '.wl', '.mlx',
    '.slx', '.mcdx', '.xmcd', '.sm', '.smath', '.root', '.edf', '.gdf',
    '.eeg', '.set', '.fif', '.fasta', '.fa', '.fna', '.faa', '.fastq', '.fq',
    '.sam', '.bam', '.cram', '.vcf', '.bcf', '.gff', '.gtf', '.bed', '.cif',
    '.mmcif', '.mol', '.mol2', '.sdf', '.tdms', '.lvm', '.arff', '.zarr',
    '.mtx', '.biom',
  ],
  // медицина
  medical: [
    '.dcm', '.dicom', '.nii', '.nii.gz', '.nrrd', '.nhdr', '.mha', '.mhd',
    '.zraw', '.mgz', '.mgh', '.minc', '.mnc', '.gipl', '.vti', '.vtk', '.vtp',
    '.svs', '.scn', '.ndpi', '.vms', '.vmu', '.mrxs', '.czi', '.lif', '.lsm',
    '.oib', '.oif', '.j2k', '.acr', '.ima', '.rec', '.brik', '.head',
  ],
  // игровые модификации и файлы игр
  gamemod: [
    '.pk3', '.pk4', '.vpk', '.gcf', '.ncf', '.bsp', '.wad', '.esp', '.esm',
    '.esl', '.bsa', '.ba2', '.nif', '.dds', '.uasset', '.umap', '.upk', '.ukx',
    '.utx', '.uax', '.unity3d', '.assets', '.asset', '.resource', '.resS',
    '.forge', '.big', '.mix', '.mpq', '.casc', '.grp', '.rpf', '.ytd', '.ydr',
    '.yft', '.ybn', '.ymap', '.ytyp', '.asi', '.cleo', '.txd', '.col', '.ipl',
    '.ide', '.pbo', '.bisign', '.bikey', '.scs', '.gr2', '.xnb', '.save',
    '.ess', '.fos', '.mcr', '.srm', '.nes', '.sfc', '.smc', '.gba', '.gbc',
    '.gb', '.nds', '.xci', '.cso', '.chd', '.wbfs', '.rvz', '.gcz', '.vdf',
    '.acf', '.replay', '.rofl',
  ],
  // шаблоны кода и оформления
  template: [
    '.css', '.scss', '.sass', '.less', '.styl', '.stylus', '.pcss', '.postcss',
    '.ejs', '.pug', '.jade', '.hbs', '.handlebars', '.mustache', '.twig',
    '.jinja', '.jinja2', '.j2', '.njk', '.nunjucks', '.liquid', '.erb',
    '.haml', '.slim', '.razor', '.cshtml', '.vbhtml', '.jsp', '.jspx', '.asp',
    '.aspx', '.tpl', '.smarty', '.vm', '.ftl', '.potx', '.ott', '.ots',
    '.otp', '.indt', '.idml', '.ait', '.fig', '.sketch', '.xd', '.theme',
    '.themepack', '.msstyles', '.qss', '.xaml', '.xsl', '.xslt',
  ],
};

// Тип иконки для файла по имени.
// Побеждает самое длинное совпавшее окончание (.nii.gz → medical, а не archive).
// Если расширение не найдено в ассоциациях — возвращается 'blank':
// нейтральная иконка-заглушка для всех нераспознанных файлов.
function iconTypeForFile(name) {
  const lower = String(name).toLowerCase();
  let bestType = null;
  let bestLen = 0;
  for (const [type, exts] of Object.entries(FILE_ICON_EXTS)) {
    for (const ext of exts) {
      if (lower.endsWith(ext) && ext.length > bestLen) {
        bestType = type;
        bestLen = ext.length;
      }
    }
  }
  return bestType || 'blank';
}