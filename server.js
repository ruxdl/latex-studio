// =============================================
// LaTeX Studio RR — serveur local
// Express + Socket.io + pdflatex
// Tourne sur 127.0.0.1:3456 (web) ou dans Electron (app).
// =============================================
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

// ---- Dossiers de données ----
const isElectron = Object.prototype.hasOwnProperty.call(process.versions, 'electron');
let baseDataDir = process.env.LATEX_STUDIO_DATA_DIR || __dirname;
let log = (msg) => console.log(msg);

if (isElectron) {
  const { app } = require('electron');
  baseDataDir = path.join(app.getPath('userData'), 'data');
  const logStream = fs.createWriteStream(path.join(app.getPath('userData'), 'debug_log.txt'), { flags: 'a' });
  log = (msg) => {
    const entry = `[${new Date().toISOString()}] ${msg}\n`;
    console.log(entry.trimEnd());
    logStream.write(entry);
  };
  process.on('uncaughtException', (err) => log(`CRASH (uncaught): ${err.stack}`));
}

const TMP_DIR = path.join(baseDataDir, 'tmp');
const PROJECTS_DIR = path.join(baseDataDir, 'projects');
const META_PATH = path.join(PROJECTS_DIR, 'projects.json');
const SETTINGS_PATH = path.join(baseDataDir, 'settings.json');
[TMP_DIR, PROJECTS_DIR].forEach((dir) => fs.mkdirSync(dir, { recursive: true }));

// Variables d'environnement optionnelles (.env.local) — jamais obligatoires
require('dotenv').config({ path: path.join(__dirname, '.env.local') });

const express = require('express');
const http = require('http');
const cookieParser = require('cookie-parser');
const { Server } = require('socket.io');
const { execFile, spawn } = require('child_process');

const PORT = Number(process.env.PORT) || 3456;
const HOST = '127.0.0.1';

// ---- Options avancées (toutes facultatives) ----
// SUPABASE_URL + SUPABASE_KEY : synchro cloud. Sans elles → mode 100 % local.
// APP_PASSWORD : protège la version web par mot de passe (ignoré dans l'app).
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_KEY || '';
const APP_PASSWORD = isElectron ? '' : (process.env.APP_PASSWORD || '').trim();

// =============================================
// RÉGLAGES (clé OpenAI, modèle) — stockés en local uniquement
// =============================================
const DEFAULT_MODEL = 'gpt-4o-mini';

function loadSettings() {
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf-8'));
  } catch {
    return {};
  }
}

function saveSettings(next) {
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(next, null, 2), { mode: 0o600 });
  try { fs.chmodSync(SETTINGS_PATH, 0o600); } catch {}
}

function getOpenAIKey() {
  return loadSettings().openaiKey || process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY || '';
}

function getModel() {
  return loadSettings().model || process.env.OPENAI_MODEL || DEFAULT_MODEL;
}

function maskKey(key) {
  if (!key) return '';
  return `${key.slice(0, 3)}…${key.slice(-4)}`;
}

// =============================================
// MOTEUR LATEX : TinyTeX d'abord (léger, sans sudo), puis MacTeX / TeX Live / MiKTeX
// =============================================
const HOME = os.homedir();
const IS_WIN = process.platform === 'win32';
const TINYTEX_ROOT = process.platform === 'darwin'
  ? path.join(HOME, 'Library', 'TinyTeX')
  : IS_WIN ? path.join(process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming'), 'TinyTeX')
  : path.join(HOME, '.TinyTeX');

function tinytexBinDir() {
  const bin = path.join(TINYTEX_ROOT, 'bin');
  try {
    const arch = fs.readdirSync(bin).find((d) => fs.existsSync(path.join(bin, d, IS_WIN ? 'pdflatex.exe' : 'pdflatex')));
    return arch ? path.join(bin, arch) : null;
  } catch {
    return null;
  }
}

function texLiveBinDirs() {
  const roots = IS_WIN ? ['C:\\texlive'] : ['/usr/local/texlive'];
  const dirs = [];
  for (const root of roots) {
    try {
      for (const year of fs.readdirSync(root).filter((y) => /^\d{4}$/.test(y)).sort().reverse()) {
        const bin = path.join(root, year, 'bin');
        for (const arch of fs.readdirSync(bin)) dirs.push(path.join(bin, arch));
      }
    } catch {}
  }
  return dirs;
}

function texCandidates() {
  return [
    { name: 'TinyTeX', dir: tinytexBinDir(), userInstall: true },
    { name: 'MacTeX', dir: '/Library/TeX/texbin' },
    ...texLiveBinDirs().map((dir) => ({ name: 'TeX Live', dir })),
    { name: 'MiKTeX', dir: path.join(HOME, 'AppData', 'Local', 'Programs', 'MiKTeX', 'miktex', 'bin', 'x64') },
    { name: 'MiKTeX', dir: 'C:\\Program Files\\MiKTeX\\miktex\\bin\\x64' },
    ...(process.env.PATH || '').split(path.delimiter).map((dir) => ({ name: 'LaTeX', dir })),
    ...['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin'].map((dir) => ({ name: 'LaTeX', dir })),
  ].filter((c) => c.dir);
}

function binIn(dir, name) {
  for (const ext of IS_WIN ? ['.exe', '.bat', ''] : ['']) {
    const candidate = path.join(dir, name + ext);
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      return candidate;
    } catch {}
  }
  return null;
}

// TEX = null si rien n'est installé, sinon { name, dir, bins… }
let TEX = null;
function detectTex() {
  TEX = null;
  for (const c of texCandidates()) {
    const pdflatex = binIn(c.dir, 'pdflatex');
    if (!pdflatex) continue;
    TEX = {
      name: c.name,
      dir: c.dir,
      userInstall: !!c.userInstall,
      pdflatex,
      xelatex: binIn(c.dir, 'xelatex'),
      lualatex: binIn(c.dir, 'lualatex'),
      latexmk: binIn(c.dir, 'latexmk'),
      bibtex: binIn(c.dir, 'bibtex'),
      biber: binIn(c.dir, 'biber'),
      tlmgr: binIn(c.dir, 'tlmgr'),
    };
    break;
  }
  log(TEX ? `LaTeX : ${TEX.name} (${TEX.dir})${TEX.latexmk ? ' + latexmk' : ''}` : 'Aucune distribution LaTeX trouvée');
  return TEX;
}
detectTex();

const texEnv = () => ({
  ...process.env,
  PATH: [TEX?.dir, IS_WIN ? '' : '/usr/bin:/bin:/usr/sbin:/sbin', process.env.PATH].filter(Boolean).join(path.delimiter),
  LANG: process.env.LANG || 'fr_FR.UTF-8',
});

const texInfo = () => ({
  installed: !!TEX,
  pdflatex: !!TEX,
  engine: TEX?.name || null,
  path: TEX?.dir || null,
  latexmk: !!TEX?.latexmk,
  autoInstall: !!(TEX?.userInstall && TEX?.tlmgr),
});

// ---- Packages manquants : tlmgr (TinyTeX, sans sudo) ----
const run = (bin, args, opts = {}) => new Promise((resolve) => {
  execFile(bin, args, { env: texEnv(), maxBuffer: 20 * 1024 * 1024, ...opts }, (error, stdout, stderr) =>
    resolve({ ok: !error, out: String(stdout || '') + String(stderr || '') }));
});

async function installTexPackages(files) {
  if (!TEX?.tlmgr || !TEX.userInstall) return { ok: false, error: 'Installation automatique possible seulement avec TinyTeX' };
  const pkgs = new Set();
  for (const f of files) {
    const { out } = await run(TEX.tlmgr, ['search', '--global', '--file', `/${f}`], { timeout: 60000 });
    const m = out.match(/^([\w.-]+):\s*$/m);
    if (m) pkgs.add(m[1]);
  }
  if (!pkgs.size) return { ok: false, error: `Package introuvable pour ${files.join(', ')} (pas de connexion ?)` };
  const res = await run(TEX.tlmgr, ['install', ...pkgs], { timeout: 600000 });
  log(`tlmgr install ${[...pkgs].join(' ')} → ${res.ok ? 'ok' : 'échec'}`);
  return res.ok ? { ok: true, installed: [...pkgs] } : { ok: false, error: res.out.slice(-400) };
}

// ---- Installation de TinyTeX depuis l'app ----
const RECOMMENDED_PACKAGES = (() => {
  try {
    return fs.readFileSync(path.join(__dirname, 'resources', 'tex-packages.txt'), 'utf-8')
      .split('\n').filter((l) => !l.startsWith('#')).join(' ').split(/\s+/).filter(Boolean);
  } catch {
    return [];
  }
})();

const texInstall = { running: false, done: false, ok: false, step: '', log: [] };
function installLog(line) {
  String(line).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
    texInstall.log.push(l);
    if (texInstall.log.length > 200) texInstall.log.shift();
  });
}

function runStreaming(cmd, args) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { env: { ...texEnv(), PATH: `/usr/bin:/bin:/usr/sbin:/sbin:${process.env.PATH || ''}` } });
    child.stdout.on('data', installLog);
    child.stderr.on('data', installLog);
    child.on('close', (code) => resolve(code === 0));
    child.on('error', (e) => { installLog(e.message); resolve(false); });
  });
}

async function installTinyTeX() {
  if (texInstall.running) return;
  Object.assign(texInstall, { running: true, done: false, ok: false, step: 'Téléchargement de TinyTeX…', log: [] });
  let ok;
  if (IS_WIN) {
    ok = await runStreaming('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command',
      "$f = Join-Path $env:TEMP 'install-tinytex.bat'; Invoke-WebRequest 'https://yihui.org/tinytex/install-bin-windows.bat' -OutFile $f; & $f"]);
  } else {
    ok = await runStreaming('/bin/sh', ['-c', 'curl -fsSL https://yihui.org/tinytex/install-bin-unix.sh | sh']);
  }
  detectTex();
  if (ok && TEX?.tlmgr && RECOMMENDED_PACKAGES.length) {
    texInstall.step = 'Installation des packages des modèles…';
    await runStreaming(TEX.tlmgr, ['install', ...RECOMMENDED_PACKAGES]);
  }
  detectTex();
  Object.assign(texInstall, { running: false, done: true, ok: !!TEX, step: TEX ? 'TinyTeX est prêt' : 'L’installation a échoué' });
}

// =============================================
// SUPABASE (optionnel)
// =============================================
let supabase = null;
if (SUPABASE_URL && SUPABASE_KEY) {
  try {
    const { createClient } = require('@supabase/supabase-js');
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    log('Supabase configuré — mode cloud');
  } catch (e) {
    log(`Supabase indisponible (${e.message}) — mode local`);
  }
} else {
  log('Mode local (fichiers sur disque)');
}
const USE_SUPABASE = !!supabase;
const BUCKET = 'project-images';
const cloudKey = (projectId, filename) => `${projectId}/${filename}`;

// =============================================
// HELPERS
// =============================================
const isSafeId = (id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(id);

// Empêche les "../" et autres chemins exotiques dans les noms de fichiers
function safeFileName(name) {
  if (typeof name !== 'string') return null;
  const base = path.basename(name).trim();
  if (!base || base === '.' || base === '..' || base.startsWith('.')) return null;
  return base;
}

function cleanUploadName(name) {
  return (name || 'image.png')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._\-\s]/g, '')
    .trim() || 'image.png';
}

// =============================================
// APP EXPRESS + SÉCURITÉ
// =============================================
const SECRET_PATH = path.join(baseDataDir, 'session_secret.txt');
let SESSION_SECRET;
try {
  SESSION_SECRET = fs.readFileSync(SECRET_PATH, 'utf-8').trim();
} catch {
  SESSION_SECRET = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_PATH, SESSION_SECRET, { mode: 0o600 });
}

const app = express();
const server = http.createServer(app);
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));

const ALLOWED_ORIGINS = new Set([
  `http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`,
  'http://localhost:5173', 'http://127.0.0.1:5173',
]);

// Le serveur n'écoute que sur 127.0.0.1, mais un site web ouvert dans ton navigateur
// pourrait quand même tenter d'appeler l'API locale (et utiliser ta clé OpenAI).
// On refuse donc toute requête venant d'une autre origine.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return res.status(403).json({ error: 'Origine non autorisée' });
  }
  next();
});

const io = new Server(server, {
  cors: { origin: [...ALLOWED_ORIGINS], credentials: true },
  allowRequest: (req, cb) => {
    const origin = req.headers.origin;
    cb(null, !origin || ALLOWED_ORIGINS.has(origin));
  },
});

// ---- Mot de passe (optionnel, version web seulement) ----
const isAuthed = (cookieHeader) => {
  if (!APP_PASSWORD) return true;
  if (!cookieHeader) return false;
  const cookies = require('cookie').parse(cookieHeader);
  return cookies.studio_session === SESSION_SECRET;
};

io.use((socket, next) => {
  if (isAuthed(socket.handshake.headers.cookie)) return next();
  next(new Error('Authentification requise'));
});

app.get('/ping', (req, res) => res.send('pong'));

if (APP_PASSWORD) {
  app.get('/login', (req, res) => res.send(LOGIN_PAGE));
  app.post('/login', (req, res) => {
    const { password } = req.body || {};
    const ok = typeof password === 'string' &&
      crypto.timingSafeEqual(
        crypto.createHash('sha256').update(password.trim()).digest(),
        crypto.createHash('sha256').update(APP_PASSWORD).digest()
      );
    if (!ok) return res.status(401).json({ error: 'Mot de passe incorrect' });
    res.cookie('studio_session', SESSION_SECRET, { httpOnly: true, sameSite: 'strict', maxAge: 30 * 864e5 });
    res.json({ success: true });
  });
  app.use((req, res, next) => {
    if (isAuthed(req.headers.cookie)) return next();
    if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Non autorisé' });
    res.redirect('/login');
  });
}

app.use(express.static(path.join(__dirname, 'public')));
app.use('/projects', express.static(PROJECTS_DIR, { dotfiles: 'deny' }));
app.use('/pdf', express.static(TMP_DIR, { dotfiles: 'deny' }));

// =============================================
// PROJETS — local ou Supabase
// =============================================
const getProjectDir = (projectId) => path.join(PROJECTS_DIR, projectId);
const getProjectTexPath = (projectId) => path.join(getProjectDir(projectId), 'main.tex');

function loadProjectsMetaLocal() {
  try {
    return JSON.parse(fs.readFileSync(META_PATH, 'utf-8'));
  } catch {
    return { projects: [], activeProject: null };
  }
}

function saveProjectsMetaLocal(meta) {
  fs.writeFileSync(META_PATH, JSON.stringify(meta, null, 2));
}

async function loadProjectsMeta() {
  if (!USE_SUPABASE) return loadProjectsMetaLocal();
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('id, name, created_at, updated_at')
      .order('updated_at', { ascending: false });
    if (error) throw error;
    const { data: settingsData } = await supabase
      .from('user_settings').select('active_project_id').limit(1).single();
    return {
      projects: data || [],
      activeProject: settingsData?.active_project_id || data?.[0]?.id || null,
    };
  } catch (e) {
    log(`Erreur Supabase : ${e.message}`);
    return { projects: [], activeProject: null };
  }
}

async function saveProjectsMeta(meta) {
  if (!USE_SUPABASE) {
    const local = loadProjectsMetaLocal();
    local.activeProject = meta.activeProject;
    return saveProjectsMetaLocal(local);
  }
  try {
    await supabase.from('user_settings')
      .upsert({ id: 1, active_project_id: meta.activeProject }, { onConflict: 'id' });
  } catch (e) {
    log(`Erreur saveProjectsMeta : ${e.message}`);
  }
}

async function createProject(name, content) {
  const id = crypto.randomUUID().slice(0, 8);
  const now = new Date().toISOString();
  fs.mkdirSync(getProjectDir(id), { recursive: true });
  fs.writeFileSync(getProjectTexPath(id), content || '');

  if (USE_SUPABASE) {
    try {
      const { error: projError } = await supabase.from('projects').insert({ id, name, created_at: now, updated_at: now });
      if (projError) throw projError;
      const { error: docError } = await supabase.from('documents').insert({ project_id: id, content, created_at: now, updated_at: now });
      if (docError) throw docError;
    } catch (e) {
      log(`Erreur createProject : ${e.message}`);
      return null;
    }
  } else {
    const meta = loadProjectsMetaLocal();
    meta.projects.push({ id, name, created_at: now, updated_at: now });
    meta.activeProject = id;
    saveProjectsMetaLocal(meta);
  }
  log(`Projet créé : "${name}" (${id})`);
  return id;
}

async function getProjectContent(projectId) {
  if (!isSafeId(projectId)) return '';
  if (USE_SUPABASE) {
    try {
      const { data, error } = await supabase.from('documents').select('content').eq('project_id', projectId).single();
      if (error) throw error;
      return data?.content || '';
    } catch (e) {
      log(`Erreur getProjectContent : ${e.message}`);
      return '';
    }
  }
  try {
    return fs.readFileSync(getProjectTexPath(projectId), 'utf-8');
  } catch {
    return '';
  }
}

async function renameProject(projectId, name) {
  if (USE_SUPABASE) {
    const { error } = await supabase.from('projects')
      .update({ name, updated_at: new Date().toISOString() }).eq('id', projectId);
    if (error) throw error;
    return;
  }
  const meta = loadProjectsMetaLocal();
  const project = meta.projects.find((p) => p.id === projectId);
  if (project) {
    project.name = name;
    project.updated_at = new Date().toISOString();
    saveProjectsMetaLocal(meta);
  }
}

async function deleteProject(projectId) {
  if (USE_SUPABASE) {
    await supabase.from('documents').delete().eq('project_id', projectId);
    const { error } = await supabase.from('projects').delete().eq('id', projectId);
    if (error) throw error;
  } else {
    const meta = loadProjectsMetaLocal();
    meta.projects = meta.projects.filter((p) => p.id !== projectId);
    if (meta.activeProject === projectId) meta.activeProject = meta.projects[0]?.id || null;
    saveProjectsMetaLocal(meta);
    fs.rmSync(getProjectDir(projectId), { recursive: true, force: true });
  }
}

const DEFAULT_DOCUMENT = `\\documentclass[11pt,a4paper]{article}

\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[french]{babel}
\\usepackage[margin=2.5cm]{geometry}
\\usepackage{amsmath, amssymb}
\\usepackage{graphicx}
\\usepackage{hyperref}

\\title{Mon premier document}
\\author{Moi}
\\date{\\today}

\\begin{document}

\\maketitle

\\section{Introduction}

Bienvenue dans \\textbf{LaTeX Studio} ! Écris à gauche, le PDF se met à jour à droite.

Une équation pour la route :
\\begin{equation}
  e^{i\\pi} + 1 = 0
\\end{equation}

\\end{document}
`;

async function ensureDefaultProject() {
  const meta = await loadProjectsMeta();
  if (meta.projects.length === 0) await createProject('Mon premier document', DEFAULT_DOCUMENT);
  return loadProjectsMeta();
}

let meta = { projects: [], activeProject: null };

// =============================================
// ROUTES — santé, réglages, IA
// =============================================
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    version: require('./package.json').version,
    platform: process.platform,
    electron: isElectron,
    latex: texInfo(),
    cloud: USE_SUPABASE,
  });
});

app.post('/api/health/recheck-latex', (req, res) => {
  detectTex();
  res.json(texInfo());
});

app.post('/api/latex/install', (req, res) => {
  if (TEX && !req.body?.force) return res.json({ ...texInstall, alreadyInstalled: true });
  installTinyTeX();
  res.json({ started: true });
});

app.get('/api/latex/install', (req, res) => {
  res.json({ ...texInstall, log: texInstall.log.slice(-6), latex: texInfo() });
});

app.get('/api/settings', (req, res) => {
  const key = getOpenAIKey();
  res.json({
    hasOpenAIKey: !!key,
    keyHint: maskKey(key),
    keySource: loadSettings().openaiKey ? 'app' : (key ? 'env' : null),
    model: getModel(),
  });
});

app.post('/api/settings', (req, res) => {
  const { openaiKey, model } = req.body || {};
  const settings = loadSettings();
  if (openaiKey !== undefined) {
    if (openaiKey === null || openaiKey === '') delete settings.openaiKey;
    else if (typeof openaiKey === 'string') settings.openaiKey = openaiKey.trim();
  }
  if (typeof model === 'string' && model.trim()) settings.model = model.trim();
  saveSettings(settings);
  res.json({ success: true, hasOpenAIKey: !!getOpenAIKey(), keyHint: maskKey(getOpenAIKey()), model: getModel() });
});

// Vérifie qu'une clé fonctionne (sans l'enregistrer)
app.post('/api/settings/test', async (req, res) => {
  const key = (req.body?.openaiKey || '').trim() || getOpenAIKey();
  if (!key) return res.status(400).json({ ok: false, error: 'Aucune clé fournie' });
  try {
    const r = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${key}` } });
    if (r.ok) return res.json({ ok: true });
    const body = await r.json().catch(() => ({}));
    const msg = r.status === 401 ? 'Clé invalide ou révoquée' : (body.error?.message || `Erreur ${r.status}`);
    res.status(200).json({ ok: false, error: msg });
  } catch (e) {
    res.status(200).json({ ok: false, error: `Impossible de joindre OpenAI (${e.message})` });
  }
});

app.post('/api/ai/chat', async (req, res) => {
  const { messages } = req.body || {};
  const apiKey = getOpenAIKey();
  if (!apiKey) {
    return res.status(400).json({ error: { code: 'no_key', message: 'Aucune clé OpenAI configurée. Ajoute-la dans Réglages.' } });
  }
  if (!Array.isArray(messages)) return res.status(400).json({ error: { message: 'Requête invalide' } });

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: getModel(), messages, temperature: 0.4 }),
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (e) {
    res.status(502).json({ error: { message: `Impossible de joindre OpenAI (${e.message})` } });
  }
});

// =============================================
// ROUTES — projets
// =============================================
app.get('/api/projects', async (req, res) => {
  meta = await loadProjectsMeta();
  res.json(meta);
});

app.post('/api/projects', async (req, res) => {
  const { name, content } = req.body || {};
  const id = await createProject(name || 'Sans titre', content || '');
  if (!id) return res.status(500).json({ error: 'Erreur création projet' });
  meta = await loadProjectsMeta();
  res.json({ id, meta });
});

app.put('/api/projects/:id', async (req, res) => {
  if (!isSafeId(req.params.id)) return res.status(400).json({ error: 'Id invalide' });
  try {
    await renameProject(req.params.id, String(req.body?.name || 'Sans titre'));
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.delete('/api/projects/:id', async (req, res) => {
  if (!isSafeId(req.params.id)) return res.status(400).json({ error: 'Id invalide' });
  try {
    meta = await loadProjectsMeta();
    if (meta.projects.length <= 1) return res.status(400).json({ error: 'Impossible de supprimer le dernier projet' });
    await deleteProject(req.params.id);
    meta = await loadProjectsMeta();
    res.json({ success: true, meta });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// ---- Validation commune des routes /api/projects/:projectId/... ----
app.param('projectId', (req, res, next, id) => {
  if (!isSafeId(id)) return res.status(400).json({ error: 'Projet invalide' });
  next();
});

// =============================================
// ROUTES — images
// =============================================
app.post('/api/projects/:projectId/images', express.raw({ type: () => true, limit: '50mb' }), async (req, res) => {
  try {
    const { projectId } = req.params;
    const filename = safeFileName(cleanUploadName(req.headers['x-filename']));
    if (!filename) return res.status(400).json({ error: 'Nom de fichier invalide' });
    if (!req.body || req.body.length === 0) return res.status(400).json({ error: 'Fichier vide' });

    const projDir = getProjectDir(projectId);
    fs.mkdirSync(projDir, { recursive: true });
    const fileBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body);
    fs.writeFileSync(path.join(projDir, filename), fileBuffer);

    let cloudUrl = null;
    if (USE_SUPABASE) {
      const { error } = await supabase.storage.from(BUCKET)
        .upload(cloudKey(projectId, filename), fileBuffer, { contentType: req.headers['content-type'] || 'image/png', upsert: true });
      if (!error) cloudUrl = supabase.storage.from(BUCKET).getPublicUrl(cloudKey(projectId, filename)).data.publicUrl;
      else log(`Synchro cloud image échouée : ${error.message}`);
    }

    res.json({ success: true, filename, url: `/projects/${projectId}/${encodeURIComponent(filename)}`, cloudUrl });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

async function pullFromCloud(projectId, extensionRegex) {
  if (!USE_SUPABASE) return;
  const projDir = getProjectDir(projectId);
  // Chaque document a son propre dossier dans le bucket : images et .bib ne sont pas partagés
  for (const loc of [projectId]) {
    const { data, error } = await supabase.storage.from(BUCKET).list(loc, { limit: 200 });
    if (error || !data) continue;
    for (const file of data) {
      const name = safeFileName(file.name);
      if (!name || !extensionRegex.test(name)) continue;
      const localPath = path.join(projDir, name);
      if (fs.existsSync(localPath)) continue;
      const { data: blob } = await supabase.storage.from(BUCKET).download(loc ? `${loc}/${name}` : name);
      if (blob) fs.writeFileSync(localPath, Buffer.from(await blob.arrayBuffer()));
    }
  }
}

app.get('/api/projects/:projectId/images', async (req, res) => {
  const { projectId } = req.params;
  const projDir = getProjectDir(projectId);
  fs.mkdirSync(projDir, { recursive: true });
  try { await pullFromCloud(projectId, /\.(png|jpe?g|gif|svg)$/i); } catch (e) { log(`Synchro cloud : ${e.message}`); }

  const images = fs.readdirSync(projDir)
    .filter((f) => /\.(png|jpe?g|gif|svg|pdf)$/i.test(f))
    .map((f) => ({ name: f, url: `/projects/${projectId}/${encodeURIComponent(f)}`, source: 'local' }));
  res.json({ images });
});

app.delete('/api/projects/:projectId/images/:filename', async (req, res) => {
  const filename = safeFileName(req.params.filename);
  if (!filename) return res.status(400).json({ error: 'Nom invalide' });
  try {
    fs.rmSync(path.join(getProjectDir(req.params.projectId), filename), { force: true });
    if (USE_SUPABASE) await supabase.storage.from(BUCKET).remove([cloudKey(req.params.projectId, filename)]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/projects/:projectId/images/:oldName', async (req, res) => {
  const oldName = safeFileName(req.params.oldName);
  const newName = safeFileName(req.body?.newName);
  if (!oldName || !newName) return res.status(400).json({ error: 'Nom invalide' });
  const projDir = getProjectDir(req.params.projectId);
  try {
    const oldPath = path.join(projDir, oldName);
    if (fs.existsSync(oldPath)) fs.renameSync(oldPath, path.join(projDir, newName));
    if (USE_SUPABASE) {
      const { error } = await supabase.storage.from(BUCKET).move(cloudKey(req.params.projectId, oldName), cloudKey(req.params.projectId, newName));
      if (error) log(`Cloud move : ${error.message}`);
    }
    res.json({ success: true, newName });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Récupère les fichiers du cloud avant compilation (no-op en mode local)
app.post('/api/projects/:projectId/sync-images', async (req, res) => {
  try {
    await pullFromCloud(req.params.projectId, /\.(png|jpe?g|gif|svg|pdf|bib)$/i);
    res.json({ success: true, source: USE_SUPABASE ? 'supabase' : 'local' });
  } catch (e) {
    res.json({ success: false, error: e.message });
  }
});

// =============================================
// ROUTES — bibliographie (.bib)
// =============================================
const bibName = (name) => {
  const safe = safeFileName(name);
  return safe && safe.endsWith('.bib') ? safe : null;
};

app.get('/api/projects/:projectId/bib', async (req, res) => {
  const projDir = getProjectDir(req.params.projectId);
  fs.mkdirSync(projDir, { recursive: true });
  try { await pullFromCloud(req.params.projectId, /\.bib$/i); } catch (e) { log(`Synchro cloud bib : ${e.message}`); }
  try {
    const files = fs.readdirSync(projDir).filter((f) => f.endsWith('.bib')).map((f) => {
      const stat = fs.statSync(path.join(projDir, f));
      return { name: f, size: stat.size, modified: stat.mtime.toISOString() };
    });
    res.json({ files });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/projects/:projectId/bib/:filename', (req, res) => {
  const filename = bibName(req.params.filename);
  if (!filename) return res.status(400).json({ error: 'Fichier .bib requis' });
  const filePath = path.join(getProjectDir(req.params.projectId), filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Fichier non trouvé' });
  res.json({ content: fs.readFileSync(filePath, 'utf-8'), filename });
});

const DEFAULT_BIB = (filename) => `% Bibliographie — ${filename}
% Ajoute tes références ci-dessous

@article{exemple2024,
  author  = {Nom, Prénom},
  title   = {Titre de l'article},
  journal = {Nom du journal},
  year    = {2024},
  volume  = {1},
  pages   = {1--10},
}

@book{exempleLivre,
  author    = {Auteur, Nom},
  title     = {Titre du livre},
  publisher = {Éditeur},
  year      = {2024},
}
`;

app.post('/api/projects/:projectId/bib', async (req, res) => {
  let { filename, content } = req.body || {};
  filename = String(filename || 'references').replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!filename.endsWith('.bib')) filename += '.bib';
  filename = bibName(filename);
  if (!filename) return res.status(400).json({ error: 'Nom invalide' });

  const projDir = getProjectDir(req.params.projectId);
  fs.mkdirSync(projDir, { recursive: true });
  const filePath = path.join(projDir, filename);
  if (fs.existsSync(filePath)) return res.status(409).json({ error: 'Ce fichier existe déjà' });

  try {
    const body = content || DEFAULT_BIB(filename);
    fs.writeFileSync(filePath, body, 'utf-8');
    if (USE_SUPABASE) {
      await supabase.storage.from(BUCKET).upload(cloudKey(req.params.projectId, filename), body, { contentType: 'text/plain;charset=utf-8', upsert: true });
    }
    res.json({ success: true, filename });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/projects/:projectId/bib/:filename', async (req, res) => {
  const filename = bibName(req.params.filename);
  if (!filename) return res.status(400).json({ error: 'Fichier .bib requis' });
  const { content, newName } = req.body || {};
  const projDir = getProjectDir(req.params.projectId);
  const filePath = path.join(projDir, filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Fichier non trouvé' });

  try {
    if (newName && newName !== filename) {
      let target = String(newName).replace(/[^a-zA-Z0-9._-]/g, '_');
      if (!target.endsWith('.bib')) target += '.bib';
      target = bibName(target);
      if (!target) return res.status(400).json({ error: 'Nom invalide' });
      const newPath = path.join(projDir, target);
      fs.renameSync(filePath, newPath);
      if (content !== undefined) fs.writeFileSync(newPath, content, 'utf-8');
      if (USE_SUPABASE) {
        await supabase.storage.from(BUCKET).move(cloudKey(req.params.projectId, filename), cloudKey(req.params.projectId, target));
        if (content !== undefined) {
          await supabase.storage.from(BUCKET).upload(cloudKey(req.params.projectId, target), content, { contentType: 'text/plain;charset=utf-8', upsert: true });
        }
      }
      return res.json({ success: true, filename: target });
    }

    if (content !== undefined) {
      fs.writeFileSync(filePath, content, 'utf-8');
      if (USE_SUPABASE) {
        await supabase.storage.from(BUCKET).upload(cloudKey(req.params.projectId, filename), content, { contentType: 'text/plain;charset=utf-8', upsert: true });
      }
    }
    res.json({ success: true, filename });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/projects/:projectId/bib/:filename', async (req, res) => {
  const filename = bibName(req.params.filename);
  if (!filename) return res.status(400).json({ error: 'Fichier .bib requis' });
  try {
    fs.rmSync(path.join(getProjectDir(req.params.projectId), filename), { force: true });
    if (USE_SUPABASE) await supabase.storage.from(BUCKET).remove([cloudKey(req.params.projectId, filename)]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// =============================================
// COMPILATION — latexmk (comme Stacky), un dossier de build par document
// =============================================
const BUILD_ROOT = path.join(TMP_DIR, 'build');
const COMPILE_TIMEOUT_MS = 120000;
let compileTimeout = null;
let compilationId = 0;
let runningChild = null;
const failedLastTime = new Set(); // latexmk ne relance pas un document inchangé après une erreur : on force (-g)

const killTree = (child) => {
  if (!child) return;
  try { process.kill(-child.pid, 'SIGTERM'); } catch { try { child.kill('SIGTERM'); } catch {} }
};

function parseLatexErrors(output) {
  const errors = [];
  const seen = new Set();
  const lines = (output || '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let err = null;
    const fl = line.match(/^\.?\/?document\.tex:(\d+):\s*(.*)$/);
    if (fl) err = { line: parseInt(fl[1], 10), message: fl[2].trim() };
    else if (line.startsWith('! ')) {
      let lineNum = null;
      for (let j = i + 1; j < Math.min(i + 8, lines.length); j++) {
        const m = lines[j].match(/^l\.(\d+)/);
        if (m) { lineNum = parseInt(m[1], 10); break; }
      }
      err = { line: lineNum, message: line.substring(2).trim() };
    }
    if (err && err.message.startsWith('==>')) err = null;
    if (err && !seen.has(err.message)) {
      seen.add(err.message);
      errors.push({ file: 'document.tex', ...err });
    }
  }
  return errors;
}

// Fichiers .sty/.cls/.ldf absents → paquets TeX Live à installer
function missingFiles(output) {
  const files = new Set();
  for (const m of (output || '').matchAll(/File `([\w.-]+\.(?:sty|cls|cfg|def|clo|ldf))' not found/g)) files.add(m[1]);
  for (const m of (output || '').matchAll(/(?:file|definition file) ([\w-]+\.ldf)\b[^\n]*not found/gi)) files.add(m[1]);
  for (const m of (output || '').matchAll(/Unknown option [`']([a-z]+)['`]\. Either you misspelled/g)) files.add(`${m[1]}.ldf`);
  return [...files];
}

async function saveDocument(projectId, content) {
  if (!isSafeId(projectId)) return;
  try {
    fs.mkdirSync(getProjectDir(projectId), { recursive: true });
    fs.writeFileSync(getProjectTexPath(projectId), content || '');
    if (USE_SUPABASE) {
      await supabase.from('documents').upsert(
        { project_id: projectId, content: content || '', updated_at: new Date().toISOString() },
        { onConflict: 'project_id' }
      );
    }
  } catch (e) {
    log(`Erreur sauvegarde : ${e.message}`);
  }
}

function pickEngine(text) {
  const magic = text.match(/%\s*!\s*TEX\s+(?:TS-)?program\s*=\s*(pdflatex|xelatex|lualatex)/i);
  if (magic) return magic[1].toLowerCase();
  if (/\\usepackage(\[[^\]]*\])?\{(fontspec|unicode-math|polyglossia)\}/.test(text)) return 'xelatex';
  return 'pdflatex';
}

function runTex(bin, args, cwd) {
  return new Promise((resolve) => {
    const child = spawn(bin, args, { cwd, env: texEnv(), detached: !IS_WIN });
    runningChild = child;
    let out = '';
    const collect = (d) => { out += d; if (out.length > 4e6) out = out.slice(-2e6); };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    const timer = setTimeout(() => { child.timedOut = true; killTree(child); }, COMPILE_TIMEOUT_MS);
    child.on('close', (code) => {
      clearTimeout(timer);
      if (runningChild === child) runningChild = null;
      resolve({ code, out, timedOut: !!child.timedOut, killed: !!child.cancelled });
    });
    child.on('error', (e) => { clearTimeout(timer); resolve({ code: -1, out: e.message }); });
  });
}

async function compileLatex(texContent, projectId, { allowInstall = true } = {}) {
  const currentId = ++compilationId;
  if (!isSafeId(projectId)) projectId = 'default';
  const text = texContent || '';
  await saveDocument(projectId, text);

  if (!TEX) detectTex();
  if (!TEX) {
    io.emit('compilation-error', {
      code: 'no_latex',
      errors: [{ line: null, message: 'LaTeX n’est pas installé sur cet ordinateur.' }],
      log: '',
    });
    return;
  }

  // Une seule compilation à la fois : la plus récente gagne
  if (runningChild) { runningChild.cancelled = true; killTree(runningChild); }

  const dir = path.join(BUILD_ROOT, projectId);
  fs.mkdirSync(dir, { recursive: true });
  try {
    const projDir = getProjectDir(projectId);
    if (fs.existsSync(projDir)) {
      for (const file of fs.readdirSync(projDir)) {
        if (/\.(png|jpe?g|gif|svg|pdf|eps|bib|bst|cls|sty)$/i.test(file)) {
          fs.copyFileSync(path.join(projDir, file), path.join(dir, file));
        }
      }
    }
  } catch {}
  const texPath = path.join(dir, 'document.tex');
  fs.writeFileSync(texPath, text);

  const engine = pickEngine(text);
  const engineBin = TEX[engine] || TEX.pdflatex;
  const t0 = Date.now();
  let result;

  if (TEX.latexmk) {
    const flag = { pdflatex: '-pdf', xelatex: '-xelatex', lualatex: '-lualatex' }[engine] || '-pdf';
    const force = failedLastTime.has(projectId) ? ['-g'] : [];
    result = await runTex(TEX.latexmk, [flag, ...force, '-interaction=nonstopmode', '-file-line-error', '-halt-on-error', '-synctex=1', 'document.tex'], dir);
  } else {
    // Sans latexmk : passes manuelles (+ BibTeX/Biber si besoin)
    const args = ['-interaction=nonstopmode', '-file-line-error', '-halt-on-error', 'document.tex'];
    result = await runTex(engineBin, args, dir);
    const hasBib = /\\bibliography\{|\\addbibresource\{|\\printbibliography/.test(text);
    const bibBin = /\\usepackage(\[.*?\])?\{biblatex\}/.test(text) ? TEX.biber : TEX.bibtex;
    if (result.code === 0 && hasBib && bibBin) {
      await runTex(bibBin, ['document'], dir);
      result = await runTex(engineBin, args, dir);
    }
    if (result.code === 0) result = await runTex(engineBin, args, dir);
  }

  if (currentId !== compilationId || result.killed) return;

  let texLog = '';
  try { texLog = fs.readFileSync(path.join(dir, 'document.log'), 'utf-8'); } catch { texLog = result.out; }
  const pdfFile = path.join(dir, 'document.pdf');
  const fresh = fs.existsSync(pdfFile) && fs.statSync(pdfFile).mtimeMs >= t0 - 1000;
  const upToDate = result.code === 0 && fs.existsSync(pdfFile) && /up-to-date|Nothing to do/.test(result.out);

  if (result.code === 0 && (fresh || upToDate)) {
    failedLastTime.delete(projectId);
    const pdfName = `document_${projectId}.pdf`;
    fs.copyFileSync(pdfFile, path.join(TMP_DIR, pdfName));
    const pages = (texLog.match(/Output written on .+? \((\d+) pages?/) || [])[1];
    io.emit('compilation-success', { pdfUrl: `/pdf/${pdfName}?t=${Date.now()}`, ms: Date.now() - t0, pages: pages ? +pages : null, engine });
    return;
  }

  failedLastTime.add(projectId);

  // Package manquant ? Avec TinyTeX on l'installe et on recompile, une fois.
  const missing = missingFiles(texLog + '\n' + result.out);
  if (missing.length && allowInstall && TEX.userInstall && TEX.tlmgr) {
    io.emit('compilation-status', { text: `Installation de ${missing.join(', ')}…` });
    const inst = await installTexPackages(missing);
    if (inst.ok) {
      if (currentId !== compilationId) return;
      return compileLatex(text, projectId, { allowInstall: false });
    }
    log(`Installation auto impossible : ${inst.error}`);
  }

  const errors = parseLatexErrors(texLog || result.out);
  if (result.timedOut) errors.unshift({ line: null, message: `Compilation arrêtée après ${COMPILE_TIMEOUT_MS / 1000} s (boucle infinie ?)` });
  if (missing.length) {
    errors.unshift({
      line: null,
      message: TEX.userInstall
        ? `Package manquant : ${missing.join(', ')} (installation automatique impossible : connexion ?)`
        : `Package manquant : ${missing.join(', ')}. Installe-le avec « tlmgr install », ou passe à TinyTeX qui le fait tout seul.`,
    });
  }
  io.emit('compilation-error', { errors, log: texLog || result.out, missing });
}

// =============================================
// SOCKET.IO
// =============================================
io.on('connection', async (socket) => {
  meta = await ensureDefaultProject();
  socket.emit('project-list', meta);
  const content = meta.activeProject ? await getProjectContent(meta.activeProject) : '';
  socket.emit('document-loaded', { content, projectId: meta.activeProject });

  socket.on('switch-project', async ({ projectId } = {}) => {
    if (!isSafeId(projectId)) return;
    meta.activeProject = projectId;
    await saveProjectsMeta(meta);
    const c = await getProjectContent(projectId);
    socket.emit('document-loaded', { content: c, projectId });
    compileLatex(c, projectId);
  });

  socket.on('create-project', async ({ name, content: c } = {}) => {
    const id = await createProject(String(name || 'Sans titre'), c || '');
    if (!id) return;
    meta = await loadProjectsMeta();
    meta.activeProject = id;
    await saveProjectsMeta(meta);
    socket.emit('project-list', meta);
    socket.emit('document-loaded', { content: c, projectId: id });
    compileLatex(c, id);
  });

  socket.on('rename-project', async ({ projectId, name } = {}) => {
    if (!isSafeId(projectId)) return;
    try {
      await renameProject(projectId, String(name || 'Sans titre'));
      io.emit('project-list', await loadProjectsMeta());
    } catch {}
  });

  socket.on('delete-project', async ({ projectId } = {}) => {
    if (!isSafeId(projectId)) return;
    try {
      await deleteProject(projectId);
      meta = await loadProjectsMeta();
      if (meta.activeProject === projectId || !meta.activeProject) meta.activeProject = meta.projects[0]?.id;
      await saveProjectsMeta(meta);
      io.emit('project-list', meta);
      const c = meta.activeProject ? await getProjectContent(meta.activeProject) : '';
      socket.emit('document-loaded', { content: c, projectId: meta.activeProject });
    } catch {}
  });

  socket.on('document-changed', (data = {}) => {
    if (compileTimeout) clearTimeout(compileTimeout);
    const projectId = data.projectId || meta.activeProject;
    saveDocument(projectId, data.content);
    compileTimeout = setTimeout(() => compileLatex(data.content, projectId), 2000);
  });

  socket.on('force-compile', (data = {}) => compileLatex(data.content, data.projectId || meta.activeProject));
});

// =============================================
// PAGE DE CONNEXION (seulement si APP_PASSWORD est défini)
// =============================================
const LOGIN_PAGE = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Connexion · LaTeX Studio</title>
<style>
:root{--bg:#f7f6f3;--surface:#fdfdfc;--border:rgba(40,30,10,.09);--border-strong:rgba(40,30,10,.16);--text:#1c1b19;--text-2:#5d5b55;--text-3:#98958c;--bad:#d64545}
@media (prefers-color-scheme:dark){:root{--bg:#191817;--surface:#201f1d;--border:rgba(255,250,240,.08);--border-strong:rgba(255,250,240,.15);--text:#f0efec;--text-2:#b3b1a9;--text-3:#75736c;--bad:#ec6b6b}}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--text);font:14px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.card{width:100%;max-width:360px;background:var(--surface);border:1px solid var(--border);border-radius:18px;padding:32px 28px}
h1{font-size:22px;font-weight:600;letter-spacing:-.01em;margin:16px 0 4px}p{color:var(--text-2);margin:0 0 22px}
input{width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--border-strong);background:var(--bg);color:var(--text);font:inherit}
input:focus{outline:none;border-color:var(--text)}button{margin-top:12px;width:100%;padding:10px;border:0;border-radius:10px;background:var(--text);color:var(--bg);font:inherit;font-weight:500;cursor:pointer}
button:hover{opacity:.88}.err{color:var(--bad);font-size:13px;margin-top:10px;display:none}
</style></head><body><form class="card" id="f"><svg width="28" height="28" viewBox="0 0 28 28"><rect x="5" y="3" width="18" height="22" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><rect x="9" y="9" width="10" height="2.4" rx="1.2" fill="currentColor" opacity=".35"/><rect x="9" y="13" width="10" height="2.4" rx="1.2" fill="currentColor" opacity=".65"/><rect x="9" y="17" width="6" height="2.4" rx="1.2" fill="currentColor"/></svg>
<h1>LaTeX Studio</h1><p>Entre ton mot de passe pour continuer.</p>
<input type="password" id="p" placeholder="Mot de passe" autofocus required><button>Se connecter</button><div class="err" id="e">Mot de passe incorrect</div></form>
<script>document.getElementById('f').onsubmit=async(ev)=>{ev.preventDefault();const r=await fetch('/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:document.getElementById('p').value})});if(r.ok)location.href='/';else{document.getElementById('e').style.display='block';document.getElementById('p').value='';}}</script>
</body></html>`;

// =============================================
// DÉMARRAGE
// =============================================
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

server.listen(PORT, HOST, () => {
  log(`LaTeX Studio prêt sur http://localhost:${PORT} (${isElectron ? 'app' : 'web'})`);
});

module.exports = { server };
