// =============================================
// Bibliothèque de blocs — la même que Stacky (src/js/blocks)
// Clic : réglages puis insertion. Glisser-déposer : insertion avec les réglages par défaut.
// Les packages nécessaires sont ajoutés tout seuls au préambule.
// =============================================
import { CATEGORIES, findSnippet, defaultConfig, generate, planInsertion } from './blocks/index.ts';
import { openModal, getEditorContent, applyBlockInsertion, toast } from './app.js';

export const BLOCK_MIME = 'application/x-latex-block';

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const open = new Set();
const CHEVRON = '<svg class="ic category-chevron" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>';

export function initLibrary() {
  render('');
  const input = document.getElementById('library-search-input');
  input.addEventListener('input', () => render(input.value));
}

function render(q) {
  const query = norm(q.trim());
  const container = document.getElementById('library-categories');
  const cats = CATEGORIES.map((c) => ({
    ...c,
    items: query ? c.items.filter((s) => norm(`${s.name} ${s.description} ${c.name}`).includes(query)) : c.items,
  })).filter((c) => c.items.length);

  container.innerHTML = cats.map((c) => {
    const isOpen = !!query || open.has(c.category);
    return `
      <div class="library-category">
        <div class="category-header ${isOpen ? 'open' : ''}" data-category="${c.category}">
          ${CHEVRON}<span class="category-name">${esc(c.name)}</span><span class="category-count">${c.items.length}</span>
        </div>
        <div class="category-items ${isOpen ? 'open' : ''}">
          ${c.items.map((s) => `
            <div class="snippet-item" data-snippet-id="${s.id}" draggable="true" title="Clique pour régler, ou glisse dans le code">
              <div class="snippet-info">
                <div class="snippet-name">${esc(s.name)}</div>
                <div class="snippet-desc">${esc(s.description)}</div>
              </div>
            </div>`).join('')}
        </div>
      </div>`;
  }).join('') + (cats.length
    ? '<p class="library-tip">Les packages nécessaires sont ajoutés tout seuls au préambule.</p>'
    : '<p class="empty">Aucun bloc ne correspond.</p>');

  container.querySelectorAll('.category-header').forEach((h) => {
    h.addEventListener('click', () => {
      const id = h.dataset.category;
      open.has(id) ? open.delete(id) : open.add(id);
      h.classList.toggle('open');
      h.nextElementSibling.classList.toggle('open');
    });
  });

  container.querySelectorAll('.snippet-item').forEach((el) => {
    const s = findSnippet(el.dataset.snippetId);
    el.addEventListener('click', () => (s.config?.length ? openBlockForm(s) : placeBlock(s.id, {})));
    el.addEventListener('dragstart', (e) => {
      el.classList.add('dragging');
      const cfg = defaultConfig(s);
      e.dataTransfer.setData(BLOCK_MIME, JSON.stringify({ id: s.id, cfg }));
      e.dataTransfer.effectAllowed = 'copy';
    });
    el.addEventListener('dragend', () => el.classList.remove('dragging'));
  });
}

// ---- Insertion (clic ou dépôt) ----
export function placeBlock(id, cfg, at) {
  const s = findSnippet(id);
  if (!s) return;
  const plan = planInsertion(getEditorContent(), s, cfg);
  if (plan.warning) { toast(plan.warning); return; }
  const moved = applyBlockInsertion(plan.preamble, plan.body, at);
  const pkgs = plan.preamble.map((l) => (l.match(/\\usepackage(?:\[.*?\])?\{(.+?)\}/) || [])[1]).filter(Boolean);
  const notes = [
    moved ? 'Bloc placé à la fin du texte (le curseur était hors du document)' : '',
    pkgs.length ? `Ajouté au préambule : ${pkgs.join(', ')}` : '',
  ].filter(Boolean);
  toast(notes.length ? notes.join(' · ') : `${s.name} inséré`);
}

// ---- Formulaire de réglages ----
function field(c) {
  const id = `blk-${c.key}`;
  const v = c.default;
  let input;
  if (c.type === 'select') {
    input = `<select class="form-select" id="${id}" data-key="${c.key}">${(c.options || []).map((o) => {
      const value = typeof o === 'string' ? o : o.value;
      const label = typeof o === 'string' ? o : o.label;
      return `<option value="${esc(value)}" ${value === v ? 'selected' : ''}>${esc(label)}</option>`;
    }).join('')}</select>`;
  } else if (c.type === 'number') {
    input = `<input class="form-input" type="number" id="${id}" data-key="${c.key}" value="${esc(v)}" ${c.min != null ? `min="${c.min}"` : ''} ${c.max != null ? `max="${c.max}"` : ''}>`;
  } else if (c.type === 'color') {
    input = `<div class="form-color-input"><input type="color" id="${id}" data-key="${c.key}" value="${esc(v || '#000000')}"><code>${esc(v)}</code></div>`;
  } else if (c.type === 'checkbox') {
    return `<div class="form-group"><label class="checkbox-label"><input type="checkbox" id="${id}" data-key="${c.key}" ${v ? 'checked' : ''}> ${esc(c.label)}</label></div>`;
  } else if (c.type === 'textarea') {
    input = `<textarea class="form-input form-textarea" id="${id}" data-key="${c.key}" rows="4" spellcheck="false">${esc(v)}</textarea>`;
  } else {
    input = `<input class="form-input" type="text" id="${id}" data-key="${c.key}" value="${esc(v)}">`;
  }
  return `<div class="form-group"><label class="form-label" for="${id}">${esc(c.label)}</label>${input}</div>`;
}

function readConfig(s) {
  const body = document.getElementById('modal-body');
  const cfg = defaultConfig(s);
  for (const c of s.config) {
    const el = body.querySelector(`[data-key="${c.key}"]`);
    if (!el) continue;
    if (c.type === 'checkbox') cfg[c.key] = el.checked;
    else if (c.type === 'number') cfg[c.key] = el.value === '' ? c.default : Number(el.value);
    else cfg[c.key] = el.value;
  }
  return cfg;
}

function openBlockForm(s) {
  openModal(s.name, `<p class="modal-desc">${esc(s.description)}</p>${s.config.map(field).join('')}`, (previewOnly) => {
    const cfg = readConfig(s);
    if (previewOnly) {
      try { return generate(s.id, cfg); } catch { return ''; }
    }
    placeBlock(s.id, cfg);
    return null;
  });
  const body = document.getElementById('modal-body');
  body.querySelectorAll('input[type="color"]').forEach((ci) => {
    ci.addEventListener('input', () => { ci.nextElementSibling.textContent = ci.value; });
  });
  body.querySelector('input, select, textarea')?.focus();
}
