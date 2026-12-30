import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const METADATA_PATH = path.join(DATA_DIR, 'metadata.json');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');
const CURATION_DIR = path.join(PROJECT_ROOT, 'curation');
const CURATION_THUMBS_DIR = path.join(CURATION_DIR, 'thumbs');
const CURATION_INDEX_PATH = path.join(CURATION_DIR, 'index.json');
const CURATION_LOGS_DIR = path.join(CURATION_DIR, 'logs');
const APP_VERSION = '2.1.0';

const PHOTO_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.heic', '.heif']);
const VIDEO_EXTS = new Set(['.mp4', '.mov', '.webm', '.m4v', '.ogg']);
const FILE_COLLATOR = new Intl.Collator(undefined, { numeric: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.m4v': 'video/x-m4v',
  '.ogg': 'video/ogg',
};

// Gentle, non-fabricating first-person baby-tone daily messages (fallback when offline / no AI key)
const BABY_TONE_PHOTO_LINES = [
  '今天也有好好长大一点点，被温暖地记录下来啦。',
  '把今天亮晶晶的一瞬间偷偷藏进时光机里。',
  '镜头咔嚓一下，今天的我又比昨天长高一点点咯。',
  '这一刻暖暖的，以后翻出来看一定还会笑起来。',
  '今天的风和小光斑都软软的，留一张照片给以后的自己。',
  '慢慢长大的一天，谢谢你们一直在我身边陪着我。',
  '今日份的小成长已签收，放进时光机好好收着。',
];

const BABY_TONE_VIDEO_LINES = [
  '把今天会动的小瞬间收进时光机，以后一起回放呀。',
  '叮咚，今日份会动、会呼吸的小日常已存好啦。',
  '这一小段画面暖呼呼的，留给以后长大再慢慢看。',
];

// ============================================================================
// Config & Metadata Persistence Helpers
// ============================================================================
function normalizeConfig(parsed) {
  parsed = parsed || {};
  return {
    mediaDir: process.env.MEDIA_DIR || process.env.TIME_MACHINE_MEDIA_DIR || parsed.mediaDir || '',
    port: Number(process.env.API_PORT || parsed.port || 3001),
    host: process.env.HOST || parsed.host || '127.0.0.1',
    birthDate: process.env.TIME_MACHINE_BIRTH_DATE || parsed.birthDate || '',
    dailyAutoUpdate: parsed.dailyAutoUpdate !== false,
    dailyUpdateHour: Number.isFinite(Number(parsed.dailyUpdateHour)) ? Number(parsed.dailyUpdateHour) : 0,
    dailyUpdateMinute: Number.isFinite(Number(parsed.dailyUpdateMinute)) ? Number(parsed.dailyUpdateMinute) : 0,
  };
}

function readConfigSync() {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
    return normalizeConfig(JSON.parse(raw));
  } catch {
    return normalizeConfig(null);
  }
}

let cachedConfig = readConfigSync();
let cachedConfigCheckedAt = 0;

function readConfig(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && now - cachedConfigCheckedAt < 3000) return cachedConfig;
  cachedConfigCheckedAt = now;
  cachedConfig = readConfigSync();
  return cachedConfig;
}

function writeConfig(partial) {
  let existing = {};
  try {
    existing = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch {
    existing = {};
  }
  const merged = { ...existing, ...partial };
  const tmpPath = `${CONFIG_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(merged, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, CONFIG_PATH);
  cachedConfigCheckedAt = 0;
  return readConfig(true);
}

const EMPTY_METADATA = () => ({
  covers: {},
  messages: {},
  picks: {},
  pickThumbs: {},
  hidden: {},
});

function parseMetadata(parsed) {
  parsed = parsed || {};
  return {
    covers: parsed.covers && typeof parsed.covers === 'object' ? parsed.covers : {},
    messages: parsed.messages && typeof parsed.messages === 'object' ? parsed.messages : {},
    picks: parsed.picks && typeof parsed.picks === 'object' ? parsed.picks : {},
    pickThumbs: parsed.pickThumbs && typeof parsed.pickThumbs === 'object' ? parsed.pickThumbs : {},
    hidden: parsed.hidden && typeof parsed.hidden === 'object' ? parsed.hidden : {},
  };
}

let cachedMeta = EMPTY_METADATA();
let cachedMetaSig = '';
let metaCheckedAt = 0;

function statSignature(stat) {
  return stat ? `${stat.size}:${Math.round(stat.mtimeMs)}` : '';
}

function readMetadata() {
  const now = Date.now();
  if (now - metaCheckedAt < 1500) return cachedMeta;
  metaCheckedAt = now;
  try {
    const st = fs.statSync(METADATA_PATH);
    const sig = statSignature(st);
    if (sig === cachedMetaSig) return cachedMeta;
    const parsed = JSON.parse(fs.readFileSync(METADATA_PATH, 'utf8'));
    cachedMeta = parseMetadata(parsed);
    cachedMetaSig = sig;
  } catch {
    if (!cachedMetaSig) cachedMeta = EMPTY_METADATA();
  }
  return cachedMeta;
}

function writeMetadata(meta, { backupTag = '' } = {}) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (backupTag && fs.existsSync(METADATA_PATH)) {
    const bakPath = `${METADATA_PATH}.bak-${backupTag}`;
    try {
      fs.copyFileSync(METADATA_PATH, bakPath);
    } catch {
      // Best-effort backup
    }
  }
  const tmpPath = `${METADATA_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, METADATA_PATH);
  cachedMeta = meta;
  try {
    cachedMetaSig = statSignature(fs.statSync(METADATA_PATH));
    metaCheckedAt = Date.now();
  } catch {
    cachedMetaSig = '';
    metaCheckedAt = 0;
  }
}

// ============================================================================
// Thumbnail ID lookup (curation/index.json: relative posix path -> mXXXXX id)
// ============================================================================
let thumbMapByRel = new Map();
let thumbIndexSig = '';
let thumbIndexCheckedAt = 0;

function getThumbMap() {
  const now = Date.now();
  if (now - thumbIndexCheckedAt < 15000) return thumbMapByRel;
  thumbIndexCheckedAt = now;
  try {
    const st = fs.statSync(CURATION_INDEX_PATH);
    const sig = statSignature(st);
    if (sig === thumbIndexSig) return thumbMapByRel;
    const parsed = JSON.parse(fs.readFileSync(CURATION_INDEX_PATH, 'utf8'));
    const next = new Map();
    const items = Array.isArray(parsed.items) ? parsed.items : [];
    for (const item of items) {
      if (item && item.rel && typeof item.id === 'string' && /^m\d+$/.test(item.id)) {
        next.set(item.rel, item.id);
      }
    }
    thumbMapByRel = next;
    thumbIndexSig = sig;
  } catch {
    // Keep previous map on transient read errors
  }
  return thumbMapByRel;
}

// ============================================================================
// Smart Date Extraction & Local Folder Media Indexer (async, non-blocking)
// ============================================================================
function pad2(n) {
  return String(n).padStart(2, '0');
}

function isValidDateParts(y, m, d) {
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

const DATE_SEP_RE = /(?:^|[^0-9])(20\d{2})[-_./](0?[1-9]|1[0-2])[-_./](0?[1-9]|[12]\d|3[01])(?:[^0-9]|$)/;
const DATE_COMPACT_RE = /(?:^|[^0-9])(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:[^0-9]|$)/;

function extractDateKeyFromPath(relPosixPath, stat) {
  const sepMatch = relPosixPath.match(DATE_SEP_RE);
  if (sepMatch) {
    const y = Number(sepMatch[1]);
    const m = Number(sepMatch[2]);
    const d = Number(sepMatch[3]);
    if (isValidDateParts(y, m, d)) return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  const compactMatch = relPosixPath.match(DATE_COMPACT_RE);
  if (compactMatch) {
    const y = Number(compactMatch[1]);
    const m = Number(compactMatch[2]);
    const d = Number(compactMatch[3]);
    if (isValidDateParts(y, m, d)) return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  const ts = stat.birthtimeMs && stat.birthtimeMs > 0 ? Math.min(stat.birthtimeMs, stat.mtimeMs) : stat.mtimeMs;
  const dt = new Date(ts);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function encodeMediaUrl(relPosixPath) {
  return `/api/media/${relPosixPath.split('/').map((seg) => encodeURIComponent(seg)).join('/')}`;
}

function getMediaRoot() {
  const cfg = readConfig();
  const resolvedRoot = cfg.mediaDir ? path.resolve(cfg.mediaDir) : '';
  let exists = false;
  if (resolvedRoot) {
    try {
      exists = fs.statSync(resolvedRoot).isDirectory();
    } catch {
      exists = false;
    }
  }
  return { mediaDir: cfg.mediaDir, resolvedRoot, exists };
}

let cachedIndex = null;
let cachedAt = 0;
let indexRefreshPromise = null;
const INDEX_TTL_MS = 60000;

async function buildMediaIndexAsync() {
  const rootInfo = getMediaRoot();
  const byDate = {};
  let totalFiles = 0;

  if (rootInfo.exists) {
    const walk = async (dirPath) => {
      let entries;
      try {
        entries = await fsp.readdir(dirPath, { withFileTypes: true });
      } catch {
        return;
      }

      const subdirs = [];
      const fileEntries = [];
      for (const entry of entries) {
        if (entry.name.startsWith('.') || entry.name === '@eaDir') continue;
        if (entry.isDirectory()) subdirs.push(entry);
        else if (entry.isFile()) fileEntries.push(entry);
      }

      await Promise.all(
        fileEntries.map(async (entry) => {
          const ext = path.extname(entry.name).toLowerCase();
          const isPhoto = PHOTO_EXTS.has(ext);
          const isVideo = VIDEO_EXTS.has(ext);
          if (!isPhoto && !isVideo) return;

          const fullPath = path.join(dirPath, entry.name);
          try {
            const stat = await fsp.stat(fullPath);
            const relPosixPath = path.relative(rootInfo.resolvedRoot, fullPath).split(path.sep).join('/');
            const dateKey = extractDateKeyFromPath(relPosixPath, stat);
            if (!byDate[dateKey]) byDate[dateKey] = [];
            byDate[dateKey].push({
              file: relPosixPath,
              name: entry.name,
              type: isPhoto ? 'photo' : 'video',
              ext,
              size: stat.size,
              mtimeMs: stat.mtimeMs,
              url: encodeMediaUrl(relPosixPath),
            });
            totalFiles += 1;
          } catch {
            // Skip transient sync files
          }
        })
      );

      for (const entry of subdirs) {
        await walk(path.join(dirPath, entry.name));
      }
    };

    await walk(rootInfo.resolvedRoot);

    for (const dateKey of Object.keys(byDate)) {
      byDate[dateKey].sort((a, b) => {
        if (a.type !== b.type) return a.type === 'photo' ? -1 : 1;
        return FILE_COLLATOR.compare(a.name, b.name);
      });
    }
  }

  cachedIndex = {
    mediaDir: rootInfo.mediaDir,
    resolvedRoot: rootInfo.resolvedRoot,
    exists: rootInfo.exists,
    totalFiles,
    byDate,
  };
  cachedAt = Date.now();
  return cachedIndex;
}

function triggerBackgroundIndexRefresh() {
  if (indexRefreshPromise) return indexRefreshPromise;
  indexRefreshPromise = buildMediaIndexAsync()
    .catch((err) => {
      console.error('[Time Machine Index Refresh Error]', err);
      return cachedIndex;
    })
    .finally(() => {
      indexRefreshPromise = null;
    });
  return indexRefreshPromise;
}

function scanMediaFolder(force = false) {
  const now = Date.now();
  if (!cachedIndex) {
    return { mediaDir: '', resolvedRoot: '', exists: false, totalFiles: 0, byDate: {}, ready: false };
  }
  if (force || now - cachedAt >= INDEX_TTL_MS || cachedIndex.mediaDir !== readConfig().mediaDir) {
    triggerBackgroundIndexRefresh();
  }
  return cachedIndex;
}

async function rescanMediaFolderAsync() {
  if (indexRefreshPromise) await indexRefreshPromise.catch(() => {});
  return triggerBackgroundIndexRefresh();
}

function buildDayRecord(dateKey, index, meta) {
  const allItems = (index.byDate && index.byDate[dateKey]) || [];

  if (meta.hidden?.[dateKey]) {
    return { dateKey, cover: null, items: [], message: '', picked: false, hidden: true };
  }

  const thumbMap = getThumbMap();
  const pickedFile = meta.picks?.[dateKey] || null;
  const pickedItem = pickedFile ? allItems.find((item) => item.file === pickedFile) : null;

  if (pickedItem) {
    const thumbId = meta.pickThumbs?.[dateKey] || thumbMap.get(pickedItem.file);
    const cover = thumbId
      ? {
          ...pickedItem,
          posterUrl: `/api/picks/${dateKey}/thumb`,
          thumbUrl: `/api/thumbs/${thumbId}`,
        }
      : pickedItem;
    return {
      dateKey,
      cover,
      items: [cover],
      message: meta.messages[dateKey] || '',
      picked: true,
    };
  }

  let cover = null;
  const savedCoverFile = meta.covers[dateKey] || null;
  if (savedCoverFile) {
    cover = allItems.find((item) => item.file === savedCoverFile) || null;
  }
  if (!cover) {
    const photos = allItems.filter((item) => item.type === 'photo');
    cover = photos[0] || allItems[0] || null;
  }
  if (cover) {
    const thumbId = thumbMap.get(cover.file);
    if (thumbId && !cover.posterUrl) {
      cover = { ...cover, posterUrl: `/api/thumbs/${thumbId}`, thumbUrl: `/api/thumbs/${thumbId}` };
    }
  }

  return {
    dateKey,
    cover,
    items: allItems,
    message: meta.messages[dateKey] || '',
    picked: false,
  };
}

// ============================================================================
// Native OS Folder Picker (macOS AppleScript / Windows PowerShell FolderDialog)
// ============================================================================
function openNativeFolderPicker() {
  return new Promise((resolve, reject) => {
    const platform = process.platform;
    if (platform === 'darwin') {
      execFile(
        'osascript',
        ['-e', 'POSIX path of (choose folder with prompt "请选择存放宝宝照片和视频的文件夹")'],
        { timeout: 120000 },
        (err, stdout, stderr) => {
          if (err) {
            if (String(stderr || err.message).includes('-128') || String(stderr).includes('User canceled')) {
              return resolve({ cancelled: true, mediaDir: '' });
            }
            return reject(new Error(stderr || err.message));
          }
          const chosen = stdout.trim().replace(/\/+$/, '');
          resolve({ cancelled: !chosen, mediaDir: chosen });
        }
      );
      return;
    }

    if (platform === 'win32') {
      const psScript = `
        Add-Type -AssemblyName System.Windows.Forms
        $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
        $dlg.Description = '请选择存放宝宝照片和视频的文件夹'
        $dlg.ShowNewFolderButton = $false
        $owner = New-Object System.Windows.Forms.Form
        $owner.TopMost = $true
        $res = $dlg.ShowDialog($owner)
        if ($res -eq [System.Windows.Forms.DialogResult]::OK) {
          [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
          Write-Output $dlg.SelectedPath
        }
      `;
      execFile(
        'powershell.exe',
        ['-NoProfile', '-STA', '-Command', psScript],
        { timeout: 120000, encoding: 'utf8' },
        (err, stdout, stderr) => {
          if (err) return reject(new Error(stderr || err.message));
          const chosen = (stdout || '').trim();
          resolve({ cancelled: !chosen, mediaDir: chosen });
        }
      );
      return;
    }

    reject(new Error(`当前系统 (${platform}) 不支持弹窗选框，请直接粘贴文件夹路径。`));
  });
}

// ============================================================================
// 00:00 Midnight Auto-Update Engine (Python Curation Pipeline + Zero-Dep Fallback)
// ============================================================================
function findPythonExecutable() {
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(PROJECT_ROOT, '.venv', 'Scripts', 'python.exe'),
          'python',
          'py',
        ]
      : [
          path.join(PROJECT_ROOT, '.venv', 'bin', 'python'),
          'python3',
          'python',
        ];
  for (const cand of candidates) {
    if (cand.includes(path.sep) && fs.existsSync(cand)) return cand;
  }
  return candidates[1];
}

function runPythonAutoDaily() {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(CURATION_DIR, 'auto_daily_update.py');
    if (!fs.existsSync(scriptPath)) return reject(new Error('auto_daily_update.py missing'));
    const py = findPythonExecutable();
    execFile(
      py,
      [scriptPath],
      { cwd: PROJECT_ROOT, timeout: 180000, encoding: 'utf8' },
      (err, stdout, stderr) => {
        if (err) return reject(new Error(stderr || err.message));
        resolve({ stdout: (stdout || '').trim(), engine: 'python' });
      }
    );
  });
}

async function runNodeFallbackDailyPick() {
  const cfg = readConfig(true);
  const index = await rescanMediaFolderAsync();
  if (!index.exists) {
    return {
      ok: true,
      engine: 'node-fallback',
      pickedCount: 0,
      summary: '尚未连接有效的本地照片文件夹，跳过每日精选。',
    };
  }

  const meta = {
    ...readMetadata(),
    picks: { ...readMetadata().picks },
    messages: { ...readMetadata().messages },
    pickThumbs: { ...readMetadata().pickThumbs },
    hidden: { ...readMetadata().hidden },
    covers: { ...readMetadata().covers },
  };

  const newlyPicked = [];
  const allDates = Object.keys(index.byDate || {}).sort();

  for (const dateKey of allDates) {
    if (cfg.birthDate && dateKey < cfg.birthDate) continue;
    if (meta.hidden[dateKey] || meta.picks[dateKey]) continue;

    // Exclude HEIC/HEIF for broad browser compatibility
    const candidates = (index.byDate[dateKey] || []).filter(
      (it) => it.ext !== '.heic' && it.ext !== '.heif'
    );
    if (candidates.length === 0) continue;

    // Prefer largest high-res photo first, fallback to video
    const photos = candidates.filter((it) => it.type === 'photo').sort((a, b) => b.size - a.size);
    const chosen = photos[0] || candidates[0];
    if (!chosen) continue;

    meta.picks[dateKey] = chosen.file;
    if (!meta.messages[dateKey]) {
      const hash = dateKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const pool = chosen.type === 'video' ? BABY_TONE_VIDEO_LINES : BABY_TONE_PHOTO_LINES;
      meta.messages[dateKey] = pool[hash % pool.length];
    }
    newlyPicked.push({ dateKey, file: chosen.file, type: chosen.type });
  }

  if (newlyPicked.length > 0) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    writeMetadata(meta, { backupTag: `daily-${stamp}` });
  }

  fs.mkdirSync(CURATION_LOGS_DIR, { recursive: true });
  const todayStr = new Date().toISOString().slice(0, 10);
  const logLine = `[${new Date().toISOString()}] Node auto-daily picked ${newlyPicked.length} day(s): ${newlyPicked.map((x) => x.dateKey).join(', ') || 'none'}\n`;
  fs.appendFileSync(path.join(CURATION_LOGS_DIR, `daily-${todayStr}.md`), logLine, 'utf8');

  return {
    ok: true,
    engine: 'node-fallback',
    pickedCount: newlyPicked.length,
    pickedDates: newlyPicked.map((x) => x.dateKey),
    summary:
      newlyPicked.length > 0
        ? `已自动为 ${newlyPicked.length} 个新日期精选照片并生成宝宝语气留言！`
        : '已完成本地扫描：所有日期均已精选，暂无新增未处理日期。',
  };
}

let dailyRunningPromise = null;
async function runDailyUpdate() {
  if (dailyRunningPromise) return dailyRunningPromise;
  dailyRunningPromise = (async () => {
    try {
      const pyRes = await runPythonAutoDaily();
      await rescanMediaFolderAsync();
      metaCheckedAt = 0;
      thumbIndexCheckedAt = 0;
      return {
        ok: true,
        engine: 'python',
        summary: '已完成高精度缩略图与每日精选更新！',
        output: pyRes.stdout,
      };
    } catch {
      const fallbackRes = await runNodeFallbackDailyPick();
      return fallbackRes;
    }
  })().finally(() => {
    dailyRunningPromise = null;
  });
  return dailyRunningPromise;
}

function scheduleNextMidnightRun() {
  const cfg = readConfig();
  const now = new Date();
  const next = new Date(now);
  next.setHours(cfg.dailyUpdateHour || 0, cfg.dailyUpdateMinute || 0, 5, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  const delayMs = Math.max(10000, next.getTime() - now.getTime());

  setTimeout(async () => {
    try {
      const latestCfg = readConfig(true);
      if (latestCfg.dailyAutoUpdate !== false) {
        console.log('[Time Machine] Running scheduled 00:00 daily photo update...');
        const res = await runDailyUpdate();
        console.log('[Time Machine] 00:00 daily update result:', res.summary);
      }
    } catch (err) {
      console.error('[Time Machine] 00:00 daily update error:', err);
    } finally {
      scheduleNextMidnightRun();
    }
  }, delayMs).unref();
}

// ============================================================================
// HTTP Utilities & Static Serving
// ============================================================================
function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function safePipeFile(req, res, filePath, opts = {}) {
  const stream = fs.createReadStream(filePath, opts);
  stream.on('error', () => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
  res.on('close', () => stream.destroy());
  if (req.method === 'HEAD') {
    stream.destroy();
    res.end();
    return;
  }
  stream.pipe(res);
}

function serveFileWithEtag(req, res, filePath, stat, contentType, cacheControl) {
  const etag = `"${stat.size}-${Math.round(stat.mtimeMs)}"`;
  const baseHeaders = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    ETag: etag,
    'Last-Modified': stat.mtime.toUTCString(),
    'Cache-Control': cacheControl,
  };

  const inm = req.headers['if-none-match'];
  if (inm && inm.split(',').map((s) => s.trim()).includes(etag)) {
    res.writeHead(304, baseHeaders);
    return res.end();
  }

  const range = req.headers.range;
  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (!match || (!match[1] && !match[2])) {
      res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${stat.size}` });
      return res.end();
    }
    let start;
    let end;
    if (!match[1]) {
      const suffixLen = parseInt(match[2], 10);
      if (suffixLen <= 0) {
        res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${stat.size}` });
        return res.end();
      }
      start = Math.max(0, stat.size - suffixLen);
      end = stat.size - 1;
    } else {
      start = parseInt(match[1], 10);
      end = match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
    }

    if (stat.size === 0 || start >= stat.size || start > end) {
      res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${stat.size}` });
      return res.end();
    }

    res.writeHead(206, {
      ...baseHeaders,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Content-Length': end - start + 1,
    });
    safePipeFile(req, res, filePath, { start, end });
    return;
  }

  res.writeHead(200, { ...baseHeaders, 'Content-Length': stat.size });
  safePipeFile(req, res, filePath);
}

function streamLocalMedia(req, res, encodedSubpath) {
  const rootInfo = getMediaRoot();
  if (!rootInfo.exists || !rootInfo.resolvedRoot) {
    return sendJson(res, 404, { error: 'Media folder is not configured or does not exist yet.' });
  }

  let decodedRel;
  try {
    decodedRel = encodedSubpath.split('/').map((seg) => decodeURIComponent(seg)).join(path.sep);
  } catch {
    return sendJson(res, 400, { error: 'Invalid media path encoding.' });
  }

  const absFile = path.resolve(rootInfo.resolvedRoot, decodedRel);
  const rootWithSep = rootInfo.resolvedRoot.endsWith(path.sep)
    ? rootInfo.resolvedRoot
    : rootInfo.resolvedRoot + path.sep;

  if (absFile !== rootInfo.resolvedRoot && !absFile.startsWith(rootWithSep)) {
    return sendJson(res, 403, { error: 'Forbidden path.' });
  }

  let stat;
  try {
    stat = fs.statSync(absFile);
    if (!stat.isFile()) return sendJson(res, 404, { error: 'Not a file.' });
  } catch {
    return sendJson(res, 404, { error: 'Media file not found.' });
  }

  const ext = path.extname(absFile).toLowerCase();
  return serveFileWithEtag(req, res, absFile, stat, MIME_TYPES[ext] || 'application/octet-stream', 'public, max-age=3600');
}

function serveThumbFile(req, res, thumbId) {
  if (!/^m\d+$/.test(thumbId)) return sendJson(res, 400, { error: 'Invalid thumbnail id.' });
  const thumbFile = path.resolve(CURATION_THUMBS_DIR, `${thumbId}.jpg`);
  const thumbsWithSep = CURATION_THUMBS_DIR.endsWith(path.sep)
    ? CURATION_THUMBS_DIR
    : CURATION_THUMBS_DIR + path.sep;
  if (!thumbFile.startsWith(thumbsWithSep)) return sendJson(res, 403, { error: 'Forbidden path.' });

  try {
    const stat = fs.statSync(thumbFile);
    if (!stat.isFile()) return sendJson(res, 404, { error: 'Thumbnail missing.' });
    return serveFileWithEtag(req, res, thumbFile, stat, 'image/jpeg', 'public, max-age=86400');
  } catch {
    return sendJson(res, 404, { error: 'Thumbnail file missing.' });
  }
}

function serveStaticDist(req, res, pathname) {
  if (!fs.existsSync(DIST_DIR)) return false;

  let reqPath = pathname === '/' ? '/index.html' : pathname;
  try {
    reqPath = decodeURIComponent(reqPath);
  } catch {
    return false;
  }

  const safeRel = reqPath.replace(/^\/+/, '');
  let targetFile = path.resolve(DIST_DIR, safeRel);
  const distWithSep = DIST_DIR.endsWith(path.sep) ? DIST_DIR : DIST_DIR + path.sep;

  if (targetFile !== DIST_DIR && !targetFile.startsWith(distWithSep)) return false;

  let stat;
  try {
    stat = fs.statSync(targetFile);
    if (!stat.isFile()) throw new Error('not file');
  } catch {
    if (!path.extname(safeRel)) {
      targetFile = path.join(DIST_DIR, 'index.html');
      try {
        stat = fs.statSync(targetFile);
      } catch {
        return false;
      }
    } else {
      return false;
    }
  }

  const ext = path.extname(targetFile).toLowerCase();
  const isHashedAsset = safeRel.startsWith('assets/');
  const cacheHeader = ext === '.html' || !isHashedAsset ? 'no-cache' : 'public, max-age=31536000, immutable';
  serveFileWithEtag(req, res, targetFile, stat, MIME_TYPES[ext] || 'application/octet-stream', cacheHeader);
  return true;
}

// ============================================================================
// HTTP API Router
// ============================================================================
const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      const cfg = readConfig();
      const index = scanMediaFolder(false);
      return sendJson(res, 200, {
        ok: true,
        service: 'baby-time-machine-media-api',
        version: APP_VERSION,
        platform: process.platform,
        mediaDir: index.mediaDir,
        mediaDirExists: index.exists,
        totalFiles: index.totalFiles,
        totalDaysWithMedia: Object.keys(index.byDate).length,
        dailyAutoUpdate: cfg.dailyAutoUpdate,
      });
    }

    if (req.method === 'GET' && pathname === '/api/version') {
      return sendJson(res, 200, {
        version: APP_VERSION,
        platform: process.platform,
        nodeVersion: process.version,
      });
    }

    if (req.method === 'GET' && pathname === '/api/config') {
      const cfg = readConfig();
      const index = scanMediaFolder(false);
      return sendJson(res, 200, {
        mediaDir: cfg.mediaDir,
        resolvedRoot: index.resolvedRoot,
        exists: index.exists,
        totalFiles: index.totalFiles,
        birthDate: cfg.birthDate,
        dailyAutoUpdate: cfg.dailyAutoUpdate,
        dailyUpdateHour: cfg.dailyUpdateHour,
        dailyUpdateMinute: cfg.dailyUpdateMinute,
      });
    }

    if (req.method === 'POST' && pathname === '/api/config') {
      const body = await readJsonBody(req);
      const updates = {};
      if (typeof body.mediaDir === 'string') updates.mediaDir = body.mediaDir.trim();
      if (typeof body.birthDate === 'string') updates.birthDate = body.birthDate.trim();
      if (typeof body.dailyAutoUpdate === 'boolean') updates.dailyAutoUpdate = body.dailyAutoUpdate;
      if (typeof body.host === 'string' && body.host.trim()) updates.host = body.host.trim();
      writeConfig(updates);
      const index = await rescanMediaFolderAsync();
      const cfg = readConfig(true);
      return sendJson(res, 200, {
        ok: true,
        mediaDir: cfg.mediaDir,
        resolvedRoot: index.resolvedRoot,
        exists: index.exists,
        totalFiles: index.totalFiles,
        birthDate: cfg.birthDate,
        dailyAutoUpdate: cfg.dailyAutoUpdate,
      });
    }

    // Native OS folder picker (macOS Finder / Windows FolderBrowserDialog)
    if (req.method === 'POST' && pathname === '/api/pick-folder') {
      const picked = await openNativeFolderPicker();
      if (picked.cancelled || !picked.mediaDir) {
        return sendJson(res, 200, { ok: true, cancelled: true });
      }
      writeConfig({ mediaDir: picked.mediaDir });
      const index = await rescanMediaFolderAsync();
      return sendJson(res, 200, {
        ok: true,
        cancelled: false,
        mediaDir: index.mediaDir,
        resolvedRoot: index.resolvedRoot,
        exists: index.exists,
        totalFiles: index.totalFiles,
      });
    }

    if (req.method === 'POST' && pathname === '/api/rescan') {
      const index = await rescanMediaFolderAsync();
      return sendJson(res, 200, {
        ok: true,
        mediaDirExists: index.exists,
        totalFiles: index.totalFiles,
        totalDaysWithMedia: Object.keys(index.byDate).length,
      });
    }

    if (req.method === 'POST' && pathname === '/api/daily-run') {
      const result = await runDailyUpdate();
      return sendJson(res, 200, result);
    }

    if (req.method === 'GET' && pathname === '/api/calendar') {
      const year = Number(url.searchParams.get('year'));
      const month = Number(url.searchParams.get('month'));
      if (!year || !month || month < 1 || month > 12) {
        return sendJson(res, 400, { error: 'Please pass valid year and month (1..12) query params.' });
      }

      const prefix = `${year}-${pad2(month)}-`;
      const index = scanMediaFolder(false);
      const meta = readMetadata();

      const allDateKeys = new Set([
        ...Object.keys(index.byDate).filter((k) => k.startsWith(prefix)),
        ...Object.keys(meta.messages).filter((k) => k.startsWith(prefix)),
        ...Object.keys(meta.covers).filter((k) => k.startsWith(prefix)),
        ...Object.keys(meta.picks).filter((k) => k.startsWith(prefix)),
      ]);

      const days = {};
      for (const dateKey of allDateKeys) {
        days[dateKey] = buildDayRecord(dateKey, index, meta);
      }

      return sendJson(res, 200, {
        year,
        month,
        mediaDir: index.mediaDir,
        mediaDirExists: index.exists,
        days,
      });
    }

    const dayMatch = pathname.match(/^\/api\/days\/(\d{4}-\d{2}-\d{2})$/);
    if (req.method === 'GET' && dayMatch) {
      const dateKey = dayMatch[1];
      return sendJson(res, 200, buildDayRecord(dateKey, scanMediaFolder(false), readMetadata()));
    }

    const coverMatch = pathname.match(/^\/api\/days\/(\d{4}-\d{2}-\d{2})\/cover$/);
    if (req.method === 'PUT' && coverMatch) {
      const dateKey = coverMatch[1];
      const body = await readJsonBody(req);
      const currentMeta = readMetadata();
      const meta = { ...currentMeta, covers: { ...currentMeta.covers } };
      if (typeof body.file === 'string' && body.file.trim()) {
        meta.covers[dateKey] = body.file.trim();
      } else {
        delete meta.covers[dateKey];
      }
      writeMetadata(meta);
      return sendJson(res, 200, { ok: true, day: buildDayRecord(dateKey, scanMediaFolder(false), meta) });
    }

    const msgMatch = pathname.match(/^\/api\/days\/(\d{4}-\d{2}-\d{2})\/message$/);
    if (req.method === 'PUT' && msgMatch) {
      const dateKey = msgMatch[1];
      const body = await readJsonBody(req);
      const text = typeof body.message === 'string' ? body.message.slice(0, 200) : '';
      const currentMeta = readMetadata();
      const meta = { ...currentMeta, messages: { ...currentMeta.messages } };
      if (text.trim()) meta.messages[dateKey] = text;
      else delete meta.messages[dateKey];
      writeMetadata(meta);
      return sendJson(res, 200, { ok: true, dateKey, message: meta.messages[dateKey] || '' });
    }

    const pickThumbMatch = pathname.match(/^\/api\/picks\/(\d{4}-\d{2}-\d{2})\/thumb$/);
    if (req.method === 'GET' && pickThumbMatch) {
      const dateKey = pickThumbMatch[1];
      const thumbId = readMetadata().pickThumbs?.[dateKey];
      if (!thumbId || !/^m\d+$/.test(thumbId)) return sendJson(res, 404, { error: 'Pick thumbnail not found.' });
      return serveThumbFile(req, res, thumbId);
    }

    const thumbMatch = pathname.match(/^\/api\/thumbs\/(m\d+)$/);
    if (req.method === 'GET' && thumbMatch) {
      return serveThumbFile(req, res, thumbMatch[1]);
    }

    if ((req.method === 'GET' || req.method === 'HEAD') && pathname.startsWith('/api/media/')) {
      return streamLocalMedia(req, res, pathname.slice('/api/media/'.length));
    }

    if ((req.method === 'GET' || req.method === 'HEAD') && !pathname.startsWith('/api/')) {
      if (serveStaticDist(req, res, pathname)) return;
    }

    return sendJson(res, 404, { error: `Unknown endpoint: ${req.method} ${pathname}` });
  } catch (err) {
    console.error('[Time Machine API Error]', err);
    return sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

function getLanIPv4Addresses() {
  const result = [];
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const item of interfaces[name] || []) {
      if (item.family === 'IPv4' && !item.internal) {
        result.push({ name, address: item.address });
      }
    }
  }
  return result;
}

async function startServer() {
  readMetadata();
  getThumbMap();
  await buildMediaIndexAsync().catch((err) => console.error('[Time Machine Initial Scan Error]', err));
  scheduleNextMidnightRun();

  const { port, mediaDir, host } = readConfig();
  server.listen(port, host, () => {
    console.log(`[Baby Time Machine API v${APP_VERSION}] listening on http://127.0.0.1:${port}`);
    if (host === '0.0.0.0') {
      for (const item of getLanIPv4Addresses()) {
        console.log(`[Baby Time Machine API] LAN: http://${item.address}:${port} (${item.name})`);
      }
    }
    console.log(`[Baby Time Machine API] mediaDir: ${mediaDir || '(not configured yet)'}`);
  });
}

startServer();
