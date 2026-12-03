// =============================================
// Bienvenue (premier lancement) + Réglages
// =============================================

export const REPO_URL = 'https://github.com/ruxdl/latex-studio';
const ONBOARD_KEY = 'latex-studio-onboarded-v1';

let open = false;
let doneCallbacks = [];
let settingsCache = null;
let healthCache = null;

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const icon = (d) => `<svg class="ic" viewBox="0 0 24 24">${d}</svg>`;
const ICONS = {
  close: icon('<path d="M18 6 6 18M6 6l12 12"/>'),
  live: icon('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  blocks: icon('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/>'),
  spark: icon('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>'),
  lock: icon('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  shield: icon('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'),
};

// ---------- API ----------
export async function getAISettings(force = false) {
  if (settingsCache && !force) return settingsCache;
  try {
    settingsCache = await (await fetch('/api/settings')).json();
  } catch {
    settingsCache = { hasOpenAIKey: false };
  }
  updateKeyDot();
  return settingsCache;
}

async function getHealth(force = false) {
  if (healthCache && !force) return healthCache;
  try {
    healthCache = await (await fetch('/api/health')).json();
  } catch {
    healthCache = { latex: {} };
  }
  return healthCache;
}

async function recheckLatex() {
  await fetch('/api/health/recheck-latex', { method: 'POST' }).catch(() => {});
  return getHealth(true);
}

async function saveSettings(patch) {
  const res = await fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  settingsCache = null;
  await getAISettings(true);
  return res.json();
}

async function testKey(openaiKey) {
  const res = await fetch('/api/settings/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ openaiKey }),
  });
  return res.json();
}

function updateKeyDot() {
  const dot = document.getElementById('ai-key-dot');
  if (!dot || !settingsCache) return;
  dot.classList.toggle('on', !!settingsCache.hasOpenAIKey);
  dot.classList.toggle('off', !settingsCache.hasOpenAIKey);
  dot.title = settingsCache.hasOpenAIKey ? `Clé OpenAI active (${settingsCache.keyHint})` : 'Aucune clé OpenAI';
}

// ---------- Hooks pour app.js ----------
export function isOnboardingOpen() { return open; }
export function onOnboardingDone(cb) { doneCallbacks.push(cb); }

export function initOnboarding() {
  document.getElementById('btn-settings')?.addEventListener('click', () => openSettings());
  document.getElementById('btn-help')?.addEventListener('click', () => openWelcome());
  getAISettings();
  if (!store.get(ONBOARD_KEY)) openWelcome();
}

// ---------- Overlay générique ----------
function mountOverlay(html, { onClose } = {}) {
  const overlay = document.createElement('div');
  overlay.className = 'rr-overlay';
  overlay.innerHTML = html;
  document.body.appendChild(overlay);
  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKey);
    onClose?.();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  overlay.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  return { overlay, close };
}

function copyButtons(root) {
  root.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = 'Copié';
        setTimeout(() => { btn.textContent = 'Copier'; }, 1400);
      } catch {}
    });
  });
}

// ---------- Blocs réutilisés ----------
function latexStatusHtml(health) {
  const ok = health.latex?.pdflatex;
  return `
    <div class="rr-status ${ok ? 'good' : 'warn'}">
      <span class="dot"></span>
      ${ok ? 'LaTeX est installé' : 'LaTeX n’est pas encore installé'}
      ${ok ? `<small title="${esc(health.latex.path)}">${esc(health.latex.path)}</small>` : ''}
    </div>`;
}

function latexInstallHtml(platform) {
  if (platform === 'win32') {
    return `<ol class="rr-ol">
      <li><span>Télécharge <a href="https://miktex.org/download" target="_blank" rel="noopener">MiKTeX</a> et installe-le (options par défaut).</span></li>
      <li><span>Coche « installer les paquets manquants à la volée ».</span></li>
      <li><span>Reviens ici et clique sur « Vérifier à nouveau ».</span></li>
    </ol>`;
  }
  if (platform === 'linux') {
    return `<p style="margin-top:10px">Dans un terminal :</p>
      <div class="rr-code"><span>sudo apt install texlive-latex-extra texlive-lang-french biber</span><button data-copy="sudo apt install texlive-latex-extra texlive-lang-french biber">Copier</button></div>`;
  }
  return `<ol class="rr-ol">
      <li><span>Le plus simple : télécharge <a href="https://www.tug.org/mactex/" target="_blank" rel="noopener">MacTeX</a> (complet, ~5 Go) et ouvre le .pkg.</span></li>
      <li><span>Plus léger, avec Homebrew : BasicTeX (~100 Mo).</span></li>
    </ol>
    <div class="rr-code"><span>brew install --cask basictex</span><button data-copy="brew install --cask basictex">Copier</button></div>
    <p class="rr-note"><span>Avec BasicTeX, certains packages manquent : ajoute-les avec <code>sudo tlmgr install nom-du-package</code>.</span></p>`;
}

function keyFormHtml(settings) {
  return `
    <div class="rr-key-row">
      <input id="rr-key" class="rr-input" type="password" autocomplete="off" spellcheck="false"
        placeholder="${settings.hasOpenAIKey ? `Clé enregistrée : ${esc(settings.keyHint)}` : 'sk-…'}">
      <button id="rr-key-save" class="btn-primary">Enregistrer</button>
    </div>
    <div id="rr-key-msg" class="rr-msg"></div>
    <p class="rr-note">${ICONS.lock}<span>La clé est stockée uniquement sur cet ordinateur et n’est envoyée qu’à OpenAI. Elle n’apparaît jamais dans le navigateur.</span></p>`;
}

function wireKeyForm(root, { onSaved } = {}) {
  const input = root.querySelector('#rr-key');
  const msg = root.querySelector('#rr-key-msg');
  const btn = root.querySelector('#rr-key-save');
  const submit = async () => {
    const key = input.value.trim();
    if (!key) { input.focus(); return; }
    msg.className = 'rr-msg';
    msg.textContent = 'Vérification de la clé…';
    btn.disabled = true;
    const result = await testKey(key).catch(() => ({ ok: false, error: 'Serveur injoignable' }));
    if (!result.ok) {
      msg.className = 'rr-msg bad';
      msg.textContent = result.error || 'Clé refusée';
      btn.disabled = false;
      return;
    }
    await saveSettings({ openaiKey: key });
    input.value = '';
    input.placeholder = `Clé enregistrée : ${settingsCache.keyHint}`;
    msg.className = 'rr-msg good';
    msg.textContent = 'Clé valide et enregistrée. L’assistant est prêt (⌘K).';
    btn.disabled = false;
    onSaved?.();
  };
  btn.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
}

// ---------- Bienvenue ----------
export async function openWelcome() {
  if (open) return;
  open = true;
  const [settings, health] = await Promise.all([getAISettings(true), getHealth(true)]);
  const isMac = /Mac/.test(navigator.platform);
  const mod = isMac ? '⌘' : 'Ctrl';

  const steps = [
    () => `
      <div class="eyebrow">Bienvenue</div>
      <h2>Écris du LaTeX,<br>vois le PDF en direct.</h2>
      <p class="lead">LaTeX Studio est un éditeur qui tourne entièrement sur ton ordinateur. Trois petites étapes et c’est parti.</p>
      <div class="rr-features">
        <div class="rr-feature"><span class="ic-wrap">${ICONS.live}</span><div><strong>Aperçu en direct</strong><span>Le PDF se recompile tout seul pendant que tu écris.</span></div></div>
        <div class="rr-feature"><span class="ic-wrap">${ICONS.blocks}</span><div><strong>Snippets et modèles</strong><span>Tableaux, figures, équations : glisse-dépose dans l’éditeur.</span></div></div>
        <div class="rr-feature"><span class="ic-wrap">${ICONS.spark}</span><div><strong>Assistant IA</strong><span>Corrige, reformule ou génère du LaTeX avec ta propre clé OpenAI.</span></div></div>
        <div class="rr-feature"><span class="ic-wrap">${ICONS.shield}</span><div><strong>Tes fichiers restent chez toi</strong><span>Pas de compte, pas de cloud.</span></div></div>
      </div>`,
    () => `
      <div class="eyebrow">Étape 1 · LaTeX</div>
      <h2>Le moteur de compilation</h2>
      <p class="lead">L’app utilise la distribution LaTeX installée sur ton ordinateur pour fabriquer le PDF.</p>
      <div class="rr-card" id="rr-latex-card">${latexStatusHtml(health)}</div>
      ${health.latex?.pdflatex ? '' : `<div id="rr-latex-help">${latexInstallHtml(health.platform)}</div>
      <div style="margin-top:14px"><button class="btn-secondary" id="rr-recheck">Vérifier à nouveau</button></div>`}`,
    () => `
      <div class="eyebrow">Étape 2 · Assistant IA <span style="text-transform:none;letter-spacing:0">(facultatif)</span></div>
      <h2>Connecte ta clé OpenAI</h2>
      <p class="lead">L’assistant utilise ton compte OpenAI : tu ne paies que ce que tu consommes (quelques centimes par mois en usage normal).</p>
      <ol class="rr-ol">
        <li><span>Connecte-toi sur <a href="https://platform.openai.com/" target="_blank" rel="noopener">platform.openai.com</a>.</span></li>
        <li><span>Ajoute un peu de crédit dans <a href="https://platform.openai.com/settings/organization/billing/overview" target="_blank" rel="noopener">Billing</a> (5 $ suffisent largement).</span></li>
        <li><span>Crée une clé dans <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">API keys</a> et colle-la ci-dessous.</span></li>
      </ol>
      ${keyFormHtml(settings)}`,
    () => `
      <div class="eyebrow">Étape 3 · C’est prêt</div>
      <h2>Quelques raccourcis</h2>
      <p class="lead">Tu peux rouvrir cette fenêtre à tout moment via « Aide &amp; bienvenue » en bas de la barre latérale.</p>
      <div class="rr-shortcuts">
        <div><span>Compiler maintenant</span><kbd>${mod} ↵</kbd></div>
        <div><span>Assistant IA</span><kbd>${mod} K</kbd></div>
        <div><span>Afficher / masquer la barre latérale</span><kbd>${mod} B</kbd></div>
        <div><span>Rechercher dans le document</span><kbd>${mod} F</kbd></div>
        <div><span>Insérer un snippet</span><kbd>glisser-déposer</kbd></div>
      </div>`,
  ];

  let index = 0;
  const { overlay, close } = mountOverlay(`
    <div class="rr-dialog" role="dialog" aria-modal="true" aria-label="Bienvenue">
      <button class="btn-icon-small rr-close" data-close title="Fermer">${ICONS.close}</button>
      <div class="rr-dialog-body"></div>
      <div class="rr-dialog-foot">
        <div class="rr-steps">${steps.map(() => '<i></i>').join('')}</div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-ghost" id="rr-back">Retour</button>
          <button class="btn-primary" id="rr-next">Continuer</button>
        </div>
      </div>
    </div>`, {
    onClose: () => {
      open = false;
      store.set(ONBOARD_KEY, '1');
      const cbs = doneCallbacks;
      doneCallbacks = [];
      cbs.forEach((cb) => cb());
    },
  });

  const body = overlay.querySelector('.rr-dialog-body');
  const next = overlay.querySelector('#rr-next');
  const back = overlay.querySelector('#rr-back');

  const render = () => {
    body.innerHTML = steps[index]();
    overlay.querySelectorAll('.rr-steps i').forEach((dot, i) => dot.classList.toggle('on', i === index));
    back.style.visibility = index === 0 ? 'hidden' : 'visible';
    next.textContent = index === steps.length - 1 ? 'Commencer' : (index === 2 && !settingsCache?.hasOpenAIKey ? 'Plus tard' : 'Continuer');
    copyButtons(body);

    if (index === 1) {
      body.querySelector('#rr-recheck')?.addEventListener('click', async (e) => {
        e.target.textContent = 'Vérification…';
        const h = await recheckLatex();
        if (h.latex?.pdflatex) {
          render();
        } else {
          e.target.textContent = 'Toujours introuvable — réessayer';
        }
      });
    }
    if (index === 2) {
      wireKeyForm(body, { onSaved: () => { next.textContent = 'Continuer'; } });
    }
  };

  next.addEventListener('click', () => {
    if (index < steps.length - 1) { index++; render(); } else close();
  });
  back.addEventListener('click', () => { if (index > 0) { index--; render(); } });
  render();
}

// ---------- Réglages ----------
export async function openSettings({ focusKey = false } = {}) {
  const [settings, health] = await Promise.all([getAISettings(true), getHealth(true)]);
  const { overlay, close } = mountOverlay(`
    <div class="rr-dialog" role="dialog" aria-modal="true" aria-label="Réglages">
      <button class="btn-icon-small rr-close" data-close title="Fermer">${ICONS.close}</button>
      <div class="rr-dialog-body" style="min-height:0">
        <div class="eyebrow">Réglages</div>
        <h2 style="font-size:26px">Préférences</h2>

        <div class="rr-section-title">Assistant IA</div>
        <div class="rr-status ${settings.hasOpenAIKey ? 'good' : 'warn'}">
          <span class="dot"></span>
          ${settings.hasOpenAIKey ? 'Clé OpenAI active' : 'Aucune clé OpenAI'}
          ${settings.hasOpenAIKey ? `<small>${esc(settings.keyHint)}${settings.keySource === 'env' ? ' · .env.local' : ''}</small>` : ''}
        </div>
        ${keyFormHtml(settings)}
        <div class="form-input-row" style="margin-top:6px">
          <div class="form-group">
            <label class="form-label" for="rr-model">Modèle</label>
            <input id="rr-model" class="rr-input" list="rr-models" value="${esc(settings.model)}">
            <datalist id="rr-models">
              <option value="gpt-4o-mini"></option>
              <option value="gpt-4.1-mini"></option>
              <option value="gpt-4.1"></option>
              <option value="gpt-4o"></option>
            </datalist>
          </div>
        </div>
        ${settings.keySource === 'app' ? '<button class="btn btn-ghost" id="rr-key-remove" style="padding-left:0;color:var(--bad)">Supprimer la clé de cet ordinateur</button>' : ''}

        <div class="rr-section-title">LaTeX</div>
        <div id="rr-latex-card">${latexStatusHtml(health)}</div>
        ${health.latex?.pdflatex ? '' : latexInstallHtml(health.platform)}
        <div style="margin-top:10px"><button class="btn-secondary" id="rr-recheck">Vérifier à nouveau</button></div>

        <div class="rr-section-title">À propos</div>
        <p style="font-size:13px">LaTeX Studio ${esc(health.version || '')} · open source · <a href="${REPO_URL}" target="_blank" rel="noopener">GitHub</a></p>
      </div>
      <div class="rr-dialog-foot" style="justify-content:flex-end">
        <button class="btn-primary" data-close>Terminé</button>
      </div>
    </div>`);

  copyButtons(overlay);
  wireKeyForm(overlay, { onSaved: () => setTimeout(() => { close(); openSettings(); }, 900) });

  const model = overlay.querySelector('#rr-model');
  model.addEventListener('change', () => {
    if (model.value.trim()) saveSettings({ model: model.value.trim() });
  });

  overlay.querySelector('#rr-key-remove')?.addEventListener('click', async () => {
    await saveSettings({ openaiKey: null });
    close();
    openSettings();
  });

  overlay.querySelector('#rr-recheck').addEventListener('click', async (e) => {
    e.target.textContent = 'Vérification…';
    const h = await recheckLatex();
    overlay.querySelector('#rr-latex-card').innerHTML = latexStatusHtml(h);
    e.target.textContent = h.latex?.pdflatex ? 'LaTeX trouvé' : 'Toujours introuvable — réessayer';
  });

  if (focusKey) overlay.querySelector('#rr-key')?.focus();
}
