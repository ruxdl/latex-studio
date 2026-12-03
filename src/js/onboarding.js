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
// LaTeX : TinyTeX (léger, comme Stacky) installable en un clic ; MacTeX/MiKTeX détectés s'ils sont déjà là.
function latexStatusHtml(health) {
  const l = health.latex || {};
  const ok = l.installed;
  return `
    <div class="rr-status ${ok ? 'good' : 'warn'}">
      <span class="dot"></span>
      ${ok ? `${esc(l.engine)} est prêt` : 'LaTeX n’est pas encore installé'}
      ${ok ? `<small title="${esc(l.path)}">${l.autoInstall ? 'packages auto' : esc(l.path)}</small>` : ''}
    </div>`;
}

function latexBlockHtml(health) {
  const l = health.latex || {};
  if (l.installed) {
    return `<div class="rr-card" id="rr-latex-card">${latexStatusHtml(health)}
      ${l.autoInstall
        ? '<p class="rr-note" style="margin-top:8px"><span>Si un document utilise un package absent, il est téléchargé automatiquement à la première compilation.</span></p>'
        : '<p class="rr-note" style="margin-top:8px"><span>Les packages manquants s’installent avec <code>tlmgr install</code>. Avec TinyTeX, c’est automatique.</span></p>'}
    </div>`;
  }
  return `<div class="rr-card" id="rr-latex-card">${latexStatusHtml(health)}</div>
    <div class="rr-card flat" id="rr-tinytex">
      <h3 style="margin-top:0">Installer TinyTeX</h3>
      <p style="font-size:13px">Une version légère de LaTeX (≈ 250 Mo au lieu de 5 Go pour MacTeX), installée dans ton dossier personnel, sans mot de passe administrateur. Les packages manquants se téléchargent ensuite tout seuls.</p>
      <div style="display:flex;gap:8px;align-items:center;margin-top:12px">
        <button class="btn-primary" id="rr-install-tex">Installer TinyTeX</button>
        <button class="btn btn-ghost" id="rr-recheck">Vérifier à nouveau</button>
      </div>
      <div class="rr-msg" id="rr-install-msg"></div>
      <pre class="rr-install-log" id="rr-install-log" hidden></pre>
    </div>
    <p class="rr-note"><span>Tu as déjà MacTeX, TeX Live ou MiKTeX ? Il est détecté automatiquement : clique sur « Vérifier à nouveau ».</span></p>`;
}

// Branche les boutons du bloc LaTeX ; onReady est appelé quand LaTeX devient disponible
function wireLatexBlock(root, onReady) {
  const msg = root.querySelector('#rr-install-msg');
  const logEl = root.querySelector('#rr-install-log');
  const installBtn = root.querySelector('#rr-install-tex');
  const recheck = root.querySelector('#rr-recheck');

  recheck?.addEventListener('click', async () => {
    recheck.textContent = 'Vérification…';
    const h = await recheckLatex();
    if (h.latex?.installed) onReady(h);
    else recheck.textContent = 'Toujours introuvable';
  });

  const poll = async () => {
    const st = await (await fetch('/api/latex/install')).json().catch(() => ({}));
    msg.className = 'rr-msg';
    msg.textContent = st.step || '';
    if (st.log?.length) { logEl.hidden = false; logEl.textContent = st.log.join('\n'); }
    if (st.running) return setTimeout(poll, 1500);
    if (st.ok) {
      healthCache = null;
      onReady(await getHealth(true));
    } else if (st.done) {
      msg.className = 'rr-msg bad';
      msg.textContent = 'L’installation a échoué. Vérifie ta connexion, ou installe MacTeX / MiKTeX à la main.';
      installBtn.disabled = false;
      installBtn.textContent = 'Réessayer';
    }
  };

  installBtn?.addEventListener('click', async () => {
    installBtn.disabled = true;
    installBtn.textContent = 'Installation…';
    msg.textContent = 'Démarrage… (2 à 5 minutes selon ta connexion)';
    await fetch('/api/latex/install', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    poll();
  });

  // Une installation déjà en cours (fenêtre rouverte) : on reprend le suivi
  if (installBtn) {
    fetch('/api/latex/install').then((r) => r.json()).then((st) => {
      if (st.running) { installBtn.disabled = true; installBtn.textContent = 'Installation…'; poll(); }
    }).catch(() => {});
  }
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
  const [settings, firstHealth] = await Promise.all([getAISettings(true), getHealth(true)]);
  let health = firstHealth;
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
      <p class="lead">Pour fabriquer le PDF, l’app utilise LaTeX installé sur ton ordinateur.</p>
      ${latexBlockHtml(health)}`,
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
      wireLatexBlock(body, (h) => { health = h; document.dispatchEvent(new CustomEvent('latex-ready')); if (index === 1) render(); });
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
        <div id="rr-latex-block">${latexBlockHtml(health)}</div>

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

  const latexBlock = overlay.querySelector('#rr-latex-block');
  const onLatexReady = (h) => {
    latexBlock.innerHTML = latexBlockHtml(h);
    wireLatexBlock(latexBlock, onLatexReady);
    document.dispatchEvent(new CustomEvent('latex-ready'));
  };
  wireLatexBlock(latexBlock, onLatexReady);

  if (focusKey) overlay.querySelector('#rr-key')?.focus();
}
