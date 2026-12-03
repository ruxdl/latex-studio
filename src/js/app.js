// =============================================
// LaTeX Studio v2 — Main Application
// CodeMirror 6 + Socket.io + PDF Preview + Drag & Drop
// =============================================

import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightSpecialChars, drawSelection, highlightActiveLine, rectangularSelection, crosshairCursor } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { HighlightStyle, syntaxHighlighting, indentOnInput, bracketMatching, foldGutter, foldKeymap, StreamLanguage } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { autocompletion, completionKeymap, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { stex } from '@codemirror/legacy-modes/mode/stex';
import { io } from 'socket.io-client';

import { initLibrary, placeBlock, BLOCK_MIME } from './library.js';
import { TEMPLATES } from './templates.js';
import { initAIAssistance } from './ai-assist.js';
import { initOnboarding, isOnboardingOpen, onOnboardingDone, openSettings } from './onboarding.js';

let editorView = null;
let socket = null;
let currentPdfUrl = null;
let zoomLevel = 100;
let currentProjectId = null;
let projects = [];

// ---- Initialize ----
function init() {
  socket = io();
  createEditor();
  initLibrary();
  setupSocketEvents();
  setupUIEvents();
  setupKeyboardShortcuts();
  setupSidebarTabs();
  setupProjectUI();
  setupDragDrop();
  setupSidebarResizer();
  updateSupabaseStatus();
  initOnboarding();
}

// ---- CodeMirror 6 ----
function createEditor() {
  // Thème « papier » : suit automatiquement le mode clair/sombre via les variables CSS
  const latexStudioTheme = EditorView.theme({
    '&': { backgroundColor: 'var(--surface)', color: 'var(--text)', height: '100%' },
    '.cm-content': {
      caretColor: 'var(--text)',
      fontFamily: 'var(--mono)',
      fontSize: '13px', lineHeight: '1.7', padding: '14px 0 30vh',
    },
    '.cm-line': { padding: '0 22px 0 14px' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--text)', borderLeftWidth: '2px' },
    '.cm-gutters': { backgroundColor: 'var(--surface)', color: 'var(--text-3)', border: 'none', paddingLeft: '8px' },
    '.cm-lineNumbers .cm-gutterElement': { fontSize: '11px', paddingRight: '6px', fontVariantNumeric: 'tabular-nums' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--text)' },
    '.cm-activeLine': { backgroundColor: 'var(--cm-active)' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': { backgroundColor: 'var(--cm-selection) !important' },
    '.cm-selectionMatch': { backgroundColor: 'var(--accent-soft)' },
    '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--accent-soft)', outline: '1px solid var(--border-strong)', borderRadius: '2px' },
    '.cm-foldGutter .cm-gutterElement': { color: 'var(--text-3)' },
    '.cm-foldPlaceholder': { background: 'var(--surface-2)', border: 'none', color: 'var(--text-3)', borderRadius: '4px' },
    '.cm-tooltip': { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', boxShadow: 'var(--shadow-lg)', overflow: 'hidden' },
    '.cm-tooltip-autocomplete > ul > li': { padding: '4px 10px !important', fontFamily: 'var(--mono)', fontSize: '12px' },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': { background: 'var(--text)', color: 'var(--bg)' },
    '.cm-completionDetail': { fontFamily: 'var(--font)', color: 'var(--text-3)', fontStyle: 'normal', marginLeft: '10px' },
    '.cm-panels': { background: 'var(--surface-2)', color: 'var(--text)', borderColor: 'var(--border)' },
    '.cm-panels input, .cm-panels button': { fontFamily: 'var(--font)', fontSize: '12px' },
    '.cm-searchMatch': { backgroundColor: 'rgba(237, 161, 0, .25)' },
  });

  const latexHighlight = HighlightStyle.define([
    { tag: [t.tagName, t.keyword], color: 'var(--cm-command)', fontWeight: '600' },
    { tag: [t.atom, t.typeName, t.className], color: 'var(--cm-keyword)' },
    { tag: [t.string, t.special(t.string)], color: 'var(--cm-string)' },
    { tag: [t.number], color: 'var(--cm-number)' },
    { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--cm-comment)', fontStyle: 'italic' },
    { tag: [t.bracket, t.paren, t.brace, t.squareBracket], color: 'var(--cm-bracket)' },
    { tag: [t.variableName, t.special(t.variableName)], color: 'var(--cm-string)' },
    { tag: t.invalid, color: 'var(--bad)' },
  ]);

  const latexLanguage = StreamLanguage.define(stex);

  const latexCompletions = (context) => {
    let word = context.matchBefore(/\\[a-zA-Z]*/);
    if (!word || (word.from === word.to && !context.explicit)) return null;
    const commands = [
      { label: '\\textbf', type: 'keyword', detail: 'Gras', apply: '\\textbf{}' },
      { label: '\\textit', type: 'keyword', detail: 'Italique', apply: '\\textit{}' },
      { label: '\\underline', type: 'keyword', detail: 'Souligné', apply: '\\underline{}' },
      { label: '\\section', type: 'keyword', detail: 'Section', apply: '\\section{}' },
      { label: '\\subsection', type: 'keyword', detail: 'Sous-section', apply: '\\subsection{}' },
      { label: '\\subsubsection', type: 'keyword', detail: 'Sous-sous-section', apply: '\\subsubsection{}' },
      { label: '\\begin', type: 'keyword', detail: 'Environnement', apply: '\\begin{}' },
      { label: '\\end', type: 'keyword', detail: 'Fin environnement', apply: '\\end{}' },
      { label: '\\includegraphics', type: 'keyword', detail: 'Image', apply: '\\includegraphics[width=0.7\\textwidth]{}' },
      { label: '\\cite', type: 'keyword', detail: 'Citation', apply: '\\cite{}' },
      { label: '\\ref', type: 'keyword', detail: 'Référence', apply: '\\ref{}' },
      { label: '\\label', type: 'keyword', detail: 'Label', apply: '\\label{}' },
      { label: '\\frac', type: 'keyword', detail: 'Fraction', apply: '\\frac{}{}' },
      { label: '\\sqrt', type: 'keyword', detail: 'Racine', apply: '\\sqrt{}' },
      { label: '\\sum', type: 'keyword', detail: 'Somme', apply: '\\sum_{i=1}^{n}' },
      { label: '\\int', type: 'keyword', detail: 'Intégrale', apply: '\\int_{a}^{b}' },
      { label: '\\usepackage', type: 'keyword', detail: 'Package', apply: '\\usepackage{}' },
      { label: '\\newcommand', type: 'keyword', detail: 'Commande', apply: '\\newcommand{\\cmd}[1]{}' },
      { label: '\\tableofcontents', type: 'keyword', detail: 'Sommaire' },
      { label: '\\newpage', type: 'keyword', detail: 'Saut de page' },
      { label: '\\hline', type: 'keyword', detail: 'Ligne horizontale' },
      { label: '\\item', type: 'keyword', detail: 'Item de liste' },
      { label: '\\caption', type: 'keyword', detail: 'Légende', apply: '\\caption{}' },
      { label: '\\footnote', type: 'keyword', detail: 'Note bas de page', apply: '\\footnote{}' },
    ];
    return { from: word.from, options: commands };
  };

  const container = document.getElementById('editor-container');
  const state = EditorState.create({
    doc: '',
    extensions: [
      lineNumbers(), highlightActiveLineGutter(), highlightSpecialChars(),
      history(), foldGutter(), drawSelection(),
      EditorState.allowMultipleSelections.of(true),
      indentOnInput(),
      syntaxHighlighting(latexHighlight),
      bracketMatching(), closeBrackets(),
      autocompletion({ override: [latexCompletions] }),
      rectangularSelection(), crosshairCursor(),
      highlightActiveLine(), highlightSelectionMatches(),
      keymap.of([
        ...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap,
        ...historyKeymap, ...foldKeymap, ...completionKeymap, indentWithTab,
      ]),
      latexLanguage, latexStudioTheme,
      EditorView.updateListener.of((update) => {
        if (update.docChanged) onDocumentChanged(update.state.doc.toString());
      }),
      EditorView.lineWrapping,
    ],
  });
  editorView = new EditorView({ state, parent: container });
  // Initialize AI after editor is ready
  setTimeout(() => initAIAssistance(editorView), 100);
}

// ---- Editor Insert Function (used by library) ----
function getEditorInsertFunction() {
  return (code) => {
    if (!editorView) return;
    const cursor = editorView.state.selection.main.head;
    editorView.dispatch({
      changes: { from: cursor, insert: code },
      selection: { anchor: cursor + code.length },
    });
    editorView.focus();
    showToast('Snippet inséré !');
    onDocumentChanged(editorView.state.doc.toString());
  };
}

export function getEditorContent() {
  return editorView ? editorView.state.doc.toString() : '';
}

// Insère un bloc : lignes de préambule avant \begin{document}, code au curseur (ou à `at`).
// Renvoie true si le bloc a dû être déplacé dans le corps du document.
export function applyBlockInsertion(preambleLines, body, at) {
  if (!editorView) return false;
  const doc = editorView.state.doc.toString();
  const begin = doc.indexOf('\\begin{document}');
  const changes = [];
  let moved = false;
  if (preambleLines.length) {
    changes.push({ from: begin >= 0 ? begin : 0, insert: preambleLines.join('\n') + '\n\n' });
  }
  let pos = null;
  if (body != null) {
    pos = at ?? editorView.state.selection.main.head;
    const bodyStart = begin >= 0 ? begin + '\\begin{document}'.length : 0;
    const end = doc.lastIndexOf('\\end{document}');
    if (begin >= 0 && (pos < bodyStart || (end >= 0 && pos > end))) {
      pos = end >= 0 ? end : doc.length;
      moved = true;
    }
    const before = pos > 0 && doc[pos - 1] !== '\n' ? '\n' : '';
    changes.push({ from: pos, insert: before + body.replace(/^\n+/, '') + '\n' });
  }
  if (!changes.length) return false;
  const cs = editorView.state.changes(changes);
  editorView.dispatch({
    changes: cs,
    selection: pos != null ? { anchor: cs.mapPos(pos, 1) } : undefined,
    scrollIntoView: true,
  });
  editorView.focus();
  return moved;
}

export function toast(message) { showToast(message); }

// Images et bibliographie sont propres à chaque document : on recharge en changeant de document
function refreshDocumentPanels() {
  if (typeof closeBibEditor === 'function' && currentBibFile) {
    currentBibFile = null;
    document.getElementById('bib-editor-section').style.display = 'none';
  }
  const active = document.querySelector('.tab-btn.active')?.dataset.tab;
  if (active === 'images') loadImagesList();
  else if (active === 'bib') loadBibList();
  else {
    document.getElementById('images-list').innerHTML = '<p class="empty">Chargement…</p>';
    document.getElementById('bib-list').innerHTML = '<p class="empty bib-empty-msg">Aucun fichier .bib</p>';
  }
}

export function insertPackagesInPreamble(linesToAdd) {
  if (!editorView) return;
  const doc = editorView.state.doc.toString();
  const beginDocIdx = doc.indexOf('\\begin{document}');
  if (beginDocIdx === -1) return;
  editorView.dispatch({
    changes: { from: beginDocIdx, insert: linesToAdd + '\n\n' },
  });
  const pkgNames = linesToAdd.split('\n').map(l => {
    const m = l.match(/\\usepackage(\[.*?\])?\{(.+?)\}/);
    return m ? m[2] : l.replace(/\\/g, '').trim();
  }).filter(Boolean);
  showToast(`Ajouté : ${pkgNames.join(', ')}`);
}

// ---- Document Changes ----
async function onDocumentChanged(content) {
  setStatus('idle', 'En attente (2s)...');
  socket.emit('document-changed', { content, projectId: currentProjectId });
}

// Exposer pour la bibliothèque
window.onDocumentChangedManual = () => {
    if (editorView) {
        onDocumentChanged(editorView.state.doc.toString());
    }
};

// ---- Socket Events ----
function setupSocketEvents() {
  socket.on('project-list', (data) => {
    projects = data.projects || [];
    currentProjectId = data.activeProject;
    renderProjectList();
    updateProjectName();
  });

  socket.on('document-loaded', (data) => {
    if (editorView && data.content !== undefined) {
      const switched = data.projectId && data.projectId !== currentProjectId;
      if (data.projectId) currentProjectId = data.projectId;
      if (switched) refreshDocumentPanels();
      
      // Mise à jour visuelle du nom et de la liste
      updateProjectName();
      renderProjectList();
      
      editorView.dispatch({
        changes: { from: 0, to: editorView.state.doc.length, insert: data.content },
      });
      if (!localStorage.getItem('latex-studio-template-chosen') && !document.getElementById('template-overlay')) {
        // Au premier lancement, la fenêtre de bienvenue passe d'abord
        if (isOnboardingOpen()) onOnboardingDone(() => showTemplateChooser());
        else showTemplateChooser();
      }
    }
  });

  socket.on('compilation-success', (data) => {
    setStatus('success', data.ms ? `Compilé · ${(data.ms / 1000).toFixed(1).replace('.', ',')} s` : 'Compilé');
    document.getElementById('error-panel').style.display = 'none';
    currentPdfUrl = data.pdfUrl;
    showPdf(data.pdfUrl);
    setTimeout(() => setStatus('idle', 'Prêt'), 3000);
  });

  socket.on('compilation-error', (data) => {
    if (data.code === 'no_latex') {
      setStatus('error', 'LaTeX manquant');
      showNoLatex();
      return;
    }
    setStatus('error', 'Erreur');
    showErrors(data.errors, data.log);
  });

  socket.on('compilation-status', (data) => setStatus('compiling', data.text));

  // LaTeX vient d'être installé : on compile tout de suite
  document.addEventListener('latex-ready', () => {
    if (editorView) socket.emit('force-compile', { content: editorView.state.doc.toString(), projectId: currentProjectId });
  });

  socket.on('connect', () => updateSupabaseStatus(true));
  socket.on('disconnect', () => updateSupabaseStatus(false));
}

// ---- LaTeX absent : on guide plutôt que d'afficher une erreur ----
function showNoLatex() {
  const placeholder = document.getElementById('pdf-placeholder');
  document.getElementById('pdf-viewer').style.display = 'none';
  placeholder.style.display = 'flex';
  placeholder.innerHTML = `
    <div class="placeholder-page"><i></i><i></i><i></i></div>
    <p><strong style="color: var(--text); font-weight: 500;">LaTeX n’est pas installé</strong></p>
    <p style="max-width: 280px; text-align: center;">Installe TinyTeX en un clic : une version légère de LaTeX (≈ 250 Mo).</p>
    <button class="btn-primary" id="btn-install-latex">Installer LaTeX</button>`;
  document.getElementById('btn-install-latex').onclick = () => openSettings();
}

// ---- PDF Viewer ----
let lastPdfScroll = 0;

function showPdf(url) {
  const viewer = document.getElementById('pdf-viewer');
  const placeholder = document.getElementById('pdf-placeholder');
  
  // Capture scroll BEFORE changing src (more reliable for PDFs)
  try {
    const currentScroll = viewer.contentWindow.scrollY || viewer.contentDocument?.documentElement.scrollTop || 0;
    if (currentScroll > 0) lastPdfScroll = currentScroll;
  } catch(e) {}

  placeholder.style.display = 'none';
  viewer.style.display = 'block';
  
  viewer.onload = () => {
    // Attempt restoration with multiple delays for slow rendering
    [100, 300, 600].forEach(delay => {
      setTimeout(() => {
        try {
          viewer.contentWindow.scrollTo(0, lastPdfScroll);
        } catch(e) {}
      }, delay);
    });
  };
  
  viewer.src = `${url}#view=FitH&navpanes=0`;
}

// ---- Status ----
function setStatus(type, text) {
  const el = document.getElementById('compile-status');
  el.className = `status-${type}`;
  el.querySelector('.status-text').textContent = text;
}

function updateSupabaseStatus(connected) {
  const el = document.getElementById('supabase-status');
  if (!el) return;
  if (connected === undefined) connected = socket?.connected;
  el.classList.toggle('connected', !!connected);
  el.classList.toggle('disconnected', !connected);
  const label = el.querySelector('.supabase-label');
  if (label) label.textContent = connected ? 'Moteur local actif' : 'Moteur déconnecté';
}

// ---- Errors ----
function showErrors(errors, rawLog) {
  const panel = document.getElementById('error-panel');
  const list = document.getElementById('error-list');
  const logRaw = document.getElementById('error-log-raw');
  const logContent = document.getElementById('error-log-content');
  const toggleBtn = document.getElementById('btn-toggle-log');

  const hasErrors = errors && errors.length > 0;
  const hasLog = rawLog && rawLog.trim().length > 0;

  // If absolutely nothing to show, hide the panel
  if (!hasErrors && !hasLog) { panel.style.display = 'none'; return; }

  // Build the error items list
  if (hasErrors) {
    list.innerHTML = errors.map(err => `
      <div class="error-item" data-line="${err.line || ''}">
        <span class="error-line">${err.line ? `L.${err.line}` : '—'}</span>
        <span class="error-message">${escapeHtml(err.message)}</span>
      </div>
    `).join('');
  } else {
    // No structured errors found, but compilation did fail — extract key lines from log
    const keyLines = extractKeyLogLines(rawLog);
    if (keyLines.length > 0) {
      list.innerHTML = keyLines.map(line => `
        <div class="error-item">
          <span class="error-line">—</span>
          <span class="error-message">${escapeHtml(line)}</span>
        </div>
      `).join('');
    } else {
      list.innerHTML = `
        <div class="error-item">
          <span class="error-line">—</span>
          <span class="error-message">La compilation a échoué. Ouvre le log complet avec l’icône en haut à droite.</span>
        </div>
      `;
    }
  }

  // Populate the raw log viewer
  if (hasLog) {
    logContent.textContent = rawLog;
    toggleBtn.style.display = '';
  } else {
    logContent.textContent = '';
    toggleBtn.style.display = 'none';
  }
  logRaw.style.display = 'none'; // Start collapsed

  panel.style.display = 'block';

  // Click-to-jump for error items
  list.querySelectorAll('.error-item').forEach(item => {
    item.addEventListener('click', () => {
      const line = parseInt(item.dataset.line);
      if (line && editorView) {
        const lineInfo = editorView.state.doc.line(Math.min(line, editorView.state.doc.lines));
        editorView.dispatch({
          selection: { anchor: lineInfo.from },
          effects: EditorView.scrollIntoView(lineInfo.from, { y: 'center' }),
        });
        editorView.focus();
      }
    });
  });

  // Toggle raw log button
  const newToggle = toggleBtn.cloneNode(true);
  toggleBtn.parentNode.replaceChild(newToggle, toggleBtn);
  newToggle.id = 'btn-toggle-log';
  newToggle.addEventListener('click', () => {
    const isVisible = logRaw.style.display !== 'none';
    logRaw.style.display = isVisible ? 'none' : 'block';
    newToggle.classList.toggle('active', !isVisible);
  });
}

// Extract important lines from the raw pdflatex log
function extractKeyLogLines(log) {
  if (!log) return [];
  const lines = log.split('\n');
  const result = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    // Lines starting with ! are LaTeX errors
    if (line.startsWith('!')) {
      result.push(line);
    }
    // "Fatal error" messages
    else if (/fatal error/i.test(line)) {
      result.push(line);
    }
    // Missing file errors
    else if (/file .+ not found/i.test(line) || /no file /i.test(line)) {
      result.push(line);
    }
    // Package errors
    else if (/^Package .+ Error/i.test(line) || /^LaTeX Error/i.test(line)) {
      result.push(line);
    }
    // Emergency stop
    else if (/emergency stop/i.test(line)) {
      result.push(line);
    }
    if (result.length >= 10) break; // Cap at 10 key lines
  }
  return result;
}

// ---- UI Events ----
function setupUIEvents() {
  // Compile
  document.getElementById('btn-compile').addEventListener('click', async () => {
    if (editorView) {
      setStatus('compiling', 'Sync images...');
      console.log('🔄 Compile clicked, projectId:', currentProjectId);

      try {
        // Télécharger les images depuis Supabase
        const url = `/api/projects/${currentProjectId}/sync-images`;
        console.log('📤 Sync request to:', url);

        const syncRes = await fetch(url, {
          method: 'POST'
        });

        console.log('📡 Sync response:', syncRes.status);
        const syncData = await syncRes.json();
        console.log(`✅ Images synced:`, syncData);
      } catch (e) {
        console.error('❌ Erreur sync images:', e);
      }

      // Ensuite compiler
      setStatus('compiling', 'Compilation...');
      socket.emit('force-compile', { content: editorView.state.doc.toString(), projectId: currentProjectId });
    }
  });

  // Download PDF
  document.getElementById('btn-download').addEventListener('click', () => {
    if (currentPdfUrl) {
      const a = document.createElement('a');
      a.href = currentPdfUrl;
      a.download = 'document.pdf';
      a.click();
    }
  });

  // Insert image button removed — no top-right insert button anymore

  // Close errors
  document.getElementById('btn-close-errors').addEventListener('click', () => {
    document.getElementById('error-panel').style.display = 'none';
  });

  // Zoom
  document.getElementById('btn-zoom-in').addEventListener('click', () => setZoom(zoomLevel + 15));
  document.getElementById('btn-zoom-out').addEventListener('click', () => setZoom(zoomLevel - 15));
  document.getElementById('btn-zoom-fit').addEventListener('click', () => setZoom(100));

  // Panel resizer
  setupPanelResizer();

  // Modal close
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('snippet-modal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('snippet-modal')) closeModal();
  });

  // Sidebar toggle
  document.getElementById('btn-toggle-sidebar').addEventListener('click', toggleSidebar);
}

// ---- Sidebar Toggle ----
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const resizer = document.getElementById('sidebar-resizer');
  const isVisible = sidebar.classList.contains('sidebar-visible');
  sidebar.classList.toggle('sidebar-visible', !isVisible);
  resizer.classList.toggle('sidebar-visible', !isVisible);
}

// ---- Sidebar Resizer ----
function setupSidebarResizer() {
  const resizer = document.getElementById('sidebar-resizer');
  const sidebar = document.getElementById('sidebar');
  let isResizing = false;

  resizer.addEventListener('mousedown', (e) => {
    isResizing = true;
    resizer.classList.add('active');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    const newWidth = Math.max(200, Math.min(400, e.clientX));
    sidebar.style.width = `${newWidth}px`;
  });

  document.addEventListener('mouseup', () => {
    if (isResizing) {
      isResizing = false;
      resizer.classList.remove('active');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  });
}

// ---- Zoom ----
function setZoom(level) {
  zoomLevel = Math.max(40, Math.min(200, level));
  document.getElementById('zoom-level').textContent = `${zoomLevel}%`;
  const viewer = document.getElementById('pdf-viewer');
  viewer.style.transform = `scale(${zoomLevel / 100})`;
  viewer.style.transformOrigin = 'top center';
}

// ---- Panel Resizer ----
function setupPanelResizer() {
  const resizer = document.getElementById('panel-resizer');
  const editorPanel = document.getElementById('editor-panel');
  let isResizing = false;

  resizer.addEventListener('mousedown', (e) => {
    isResizing = true;
    resizer.classList.add('active');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    const sidebar = document.getElementById('sidebar');
    const sidebarWidth = sidebar.classList.contains('sidebar-visible') ? sidebar.offsetWidth + 5 : 0;
    const containerWidth = document.getElementById('main-content').offsetWidth;
    const newWidth = Math.max(300, Math.min(containerWidth - 300 - sidebarWidth, e.clientX - sidebarWidth));
    editorPanel.style.flex = 'none';
    editorPanel.style.width = `${newWidth}px`;
  });

  document.addEventListener('mouseup', () => {
    if (isResizing) {
      isResizing = false;
      resizer.classList.remove('active');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  });
}

// ---- Drag & Drop ----
function setupDragDrop() {
  const editorPanel = document.getElementById('editor-panel');
  const dropOverlay = document.getElementById('drop-zone-overlay');

  editorPanel.addEventListener('dragover', (e) => {
    if (e.dataTransfer.types.includes(BLOCK_MIME)) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      dropOverlay.classList.add('visible');
    }
  });

  editorPanel.addEventListener('dragleave', (e) => {
    if (!editorPanel.contains(e.relatedTarget)) dropOverlay.classList.remove('visible');
  });

  // Le bloc est inséré à l'endroit du dépôt
  editorPanel.addEventListener('drop', (e) => {
    const raw = e.dataTransfer.getData(BLOCK_MIME);
    dropOverlay.classList.remove('visible');
    if (!raw || !editorView) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      const { id, cfg } = JSON.parse(raw);
      const at = editorView.posAtCoords({ x: e.clientX, y: e.clientY });
      placeBlock(id, cfg, at ?? undefined);
    } catch {}
  }, true);
}

// ---- Keyboard Shortcuts ----
function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('btn-compile').click();
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      showToast('Sauvegardé automatiquement');
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
      e.preventDefault();
      toggleSidebar();
    }
    if (e.key === 'Escape') closeModal();
  });
}

// ---- Modal ----
export function openModal(title, bodyHtml, onInsert, isSimple = false) {
  const modal = document.getElementById('snippet-modal');
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  document.getElementById('modal-code-preview').style.display = 'none';
  modal.style.display = 'flex';

  const previewBtn = document.getElementById('modal-preview-btn');
  const insertBtn = document.getElementById('modal-insert-btn');

  // Mode simple (Renommer / Supprimer)
  if (isSimple) {
    previewBtn.style.display = 'none';
    insertBtn.textContent = 'Validé';
    insertBtn.classList.add('btn-primary');
  } else {
    previewBtn.style.display = 'flex';
    insertBtn.textContent = 'Insérer';
    insertBtn.classList.add('btn-primary');
  }

  const newPreviewBtn = previewBtn.cloneNode(true);
  previewBtn.parentNode.replaceChild(newPreviewBtn, previewBtn);
  newPreviewBtn.id = 'modal-preview-btn';
  newPreviewBtn.addEventListener('click', () => {
    const code = onInsert(true);
    if (code) {
      document.getElementById('modal-code-output').textContent = code;
      const preview = document.getElementById('modal-code-preview');
      preview.style.display = preview.style.display === 'none' ? 'block' : 'none';
    }
  });

  const newInsertBtn = insertBtn.cloneNode(true);
  insertBtn.parentNode.replaceChild(newInsertBtn, insertBtn);
  newInsertBtn.id = 'modal-insert-btn';
  newInsertBtn.addEventListener('click', () => {
    onInsert(false);
    closeModal();
  });
}

function closeModal() {
  document.getElementById('snippet-modal').style.display = 'none';
}

// ---- Toast ----
function showToast(message) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

// ---- Utils ----
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// =============================================
// PROJECT MANAGEMENT UI
// =============================================
function setupProjectUI() {
  const selectorBtn = document.getElementById('project-selector-btn');
  const dropdown = document.getElementById('project-dropdown');
  const newBtn = document.getElementById('btn-new-project');

  selectorBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('dropdown-hidden');
    selectorBtn.classList.toggle('open');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#project-selector')) {
      dropdown.classList.add('dropdown-hidden');
      selectorBtn.classList.remove('open');
    }
  });

  newBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.add('dropdown-hidden');
    selectorBtn.classList.remove('open');
    showTemplateChooser(true);
  });
}

function updateProjectName() {
  const nameEl = document.getElementById('project-name');
  const project = projects.find(p => p.id === currentProjectId);
  if (project) {
    nameEl.textContent = project.name;
    const crumb = document.getElementById('crumb-name');
    if (crumb) crumb.textContent = project.name;
    document.title = `${project.name} · LaTeX Studio`;
  }
}

function renderProjectList() {
  const list = document.getElementById('project-list');
  if (!list) return;

  list.innerHTML = projects.map(p => {
    const isActive = p.id === currentProjectId;
    const date = new Date(p.updated_at || p.updatedAt || p.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    return `
      <div class="project-item ${isActive ? 'active' : ''}" data-id="${p.id}">
        <div class="project-item-info">
          <span class="project-item-name">${escapeHtml(p.name)}</span>
          <span class="project-item-date">${date}</span>
        </div>
        <div class="project-item-actions">
          <button class="project-action-btn" data-action="rename" data-id="${p.id}" title="Renommer">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          ${!isActive && projects.length > 1 ? `<button class="project-action-btn danger" data-action="delete" data-id="${p.id}" title="Supprimer">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>` : ''}
        </div>
      </div>`;
  }).join('');

  list.querySelectorAll('.project-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('.project-action-btn')) return;
      const id = item.dataset.id;
      if (id !== currentProjectId) {
        socket.emit('switch-project', { projectId: id });
        document.getElementById('project-dropdown').classList.add('dropdown-hidden');
        document.getElementById('project-selector-btn').classList.remove('open');
        showToast('Document ouvert');
      }
    });
  });

  list.querySelectorAll('.project-action-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      if (action === 'rename') {
        const project = projects.find(p => p.id === id);
        const currentName = project?.name || 'Document';
        
        // Utilisation de la modale du studio pour renommer
        openModal('Renommer le document', `
          <div class="form-group">
            <label class="form-label">Nouveau nom</label>
            <input type="text" id="rename-input" class="form-input" value="${escapeHtml(currentName)}" autofocus>
          </div>
        `, () => {
          const newName = document.getElementById('rename-input').value;
          if (newName && newName.trim()) {
            socket.emit('rename-project', { projectId: id, name: newName.trim() });
            showToast('Renommé');
          }
        }, true);
      } else if (action === 'delete') {
        openModal('Confirmer la suppression', `
          <p style="margin-bottom: 8px;">Supprimer définitivement "<strong>${projects.find(p => p.id === id)?.name}</strong>" ?</p>
          <p style="color: var(--bad); font-size: 13px;">Cette action est irréversible.</p>
        `, () => {
          socket.emit('delete-project', { projectId: id });
          showToast('Supprimé');
        }, true);
      }
    });
  });
}

// =============================================
// TEMPLATE CHOOSER
// =============================================
function showTemplateChooser(isNewProject = false) {
  const overlay = document.createElement('div');
  overlay.id = 'template-overlay';
  overlay.innerHTML = `
    <div class="template-chooser">
      <button class="template-close" id="template-close" title="Fermer">✕</button>
      <div class="template-header">
        <span class="logo-icon">RR</span>
        <h2>${isNewProject ? 'Nouveau document' : 'Par quoi on commence ?'}</h2>
        <p>${isNewProject ? 'Choisis un modèle de départ.' : 'Choisis un modèle, ou garde le document d’exemple.'}</p>
      </div>
      <div class="template-grid">
        ${TEMPLATES.map(t => `
          <div class="template-card" data-template="${t.id}">
            <span class="template-card-icon">${t.icon}</span>
            <h3>${t.name}</h3>
            <p>${t.desc}</p>
          </div>
        `).join('')}
      </div>
      <div class="template-footer">
        ${isNewProject ? '<button class="template-overleaf" id="template-overleaf">Plus de modèles sur Overleaf ↗</button>' : ''}
        ${isNewProject ? '' : '<button class="template-skip" id="template-skip">Garder le document actuel</button>'}
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Close actions
  const closeBtn = overlay.querySelector('#template-close');
  if (closeBtn) closeBtn.onclick = () => overlay.remove();
  requestAnimationFrame(() => overlay.classList.add('visible'));

  overlay.querySelectorAll('.template-card').forEach(card => {
    card.addEventListener('click', () => {
      const template = TEMPLATES.find(t => t.id === card.dataset.template);
      if (!template) return;
      if (isNewProject) {
        // Au lieu de prompt(), on utilise le nom du template par défaut 
        // ou on pourrait ouvrir une petite modale custom. 
        // Pour aller vite et que ça marche à tous les coups :
        const name = template.name + " " + (projects.length + 1);
        socket.emit('create-project', { name, content: template.content });
        showToast(`"${name}" créé !`);
      } else {
        if (editorView) {
          editorView.dispatch({
            changes: { from: 0, to: editorView.state.doc.length, insert: template.content },
          });
          onDocumentChanged(template.content);
        }
      }
      closeTemplateChooser(overlay);
    });
  });

  const overleafBtn = overlay.querySelector('#template-overleaf');
  if (overleafBtn) {
    overleafBtn.addEventListener('click', () => {
      window.open('https://www.overleaf.com/latex/templates', '_blank');
    });
  }

  const skipBtn = overlay.querySelector('#template-skip');
  if (skipBtn) skipBtn.addEventListener('click', () => closeTemplateChooser(overlay));
}

function closeTemplateChooser(overlay) {
  localStorage.setItem('latex-studio-template-chosen', 'true');
  overlay.classList.remove('visible');
  overlay.classList.add('hiding');
  setTimeout(() => overlay.remove(), 400);
}

// ---- IMAGE MODAL ----
async function showImageModal() {
  if (!currentProjectId) {
    showToast('Créez d\'abord un document');
    return;
  }

  const overlay = document.createElement('div');
  overlay.id = 'image-overlay';
  overlay.innerHTML = `
    <div class="image-modal">
      <div class="modal-header">
        <h2>Insérer une image</h2>
        <button class="btn-close btn-icon-small" title="Fermer"><svg class="ic" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="modal-content">
        <!-- Upload section -->
        <div class="image-upload-section">
          <label for="image-file" class="upload-label">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <polyline points="21 15 16 10 5 21"/>
            </svg>
            <span>Cliquez pour télécharger une image</span>
          </label>
          <input type="file" id="image-file" accept="image/*" style="display:none;">
        </div>

        <!-- Image list -->
        <div class="image-list-section">
          <h3>Vos images</h3>
          <div id="image-list-container" class="image-list">
            <p class="loading">Chargement...</p>
          </div>
        </div>

        <!-- Preview -->
        <div id="image-preview-section" class="image-preview-section" style="display:none;">
          <h3>Aperçu</h3>
          <img id="image-preview" style="max-width:100%;max-height:200px;border-radius:4px;">
          <div class="image-config">
            <label>
              Largeur (cm): <input type="number" id="image-width" min="1" max="20" value="8" step="0.5">
            </label>
            <label>
              Légende: <input type="text" id="image-caption" placeholder="Optionnel">
            </label>
            <label class="checkbox-label">
              <input type="checkbox" id="image-frame"> Ajouter un cadre
            </label>
          </div>
          <button id="btn-insert-selected-image" class="btn-primary">Insérer l'image</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));

  // Load images
  await loadProjectImages();

  // File upload
  const fileInput = overlay.querySelector('#image-file');
  fileInput.addEventListener('change', (e) => uploadImage(e, overlay));

  // Close
  overlay.querySelector('.btn-close').addEventListener('click', () => closeImageModal(overlay));
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeImageModal(overlay);
  });
}

async function loadProjectImages() {
  try {
    console.log(`📸 Chargement images pour project: ${currentProjectId}`);
    const res = await fetch(`/api/projects/${currentProjectId}/images`);
    const data = await res.json();

    console.log('📸 Réponse images:', data);

    const container = document.getElementById('image-list-container');

    if (!data.images || data.images.length === 0) {
      container.innerHTML = '<p class="empty">Aucune image pour ce document</p>';
      return;
    }

    container.innerHTML = data.images.map(img => `
      <div class="image-item" onclick="selectImage('${img.url}', '${img.name}')">
        <img src="${img.url}" alt="${img.name}" style="max-width:80px;max-height:80px;">
        <p>${img.name}</p>
      </div>
    `).join('');
  } catch (e) {
    console.error('❌ Erreur chargement images:', e);
    const container = document.getElementById('image-list-container');
    container.innerHTML = `<p class="empty" style="color: var(--bad);">Erreur : ${escapeHtml(e.message)}</p>`;
  }
}

async function uploadImage(event, modal) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    setStatus('uploading', 'Upload...');

    // Lire le fichier en tant que buffer
    const arrayBuffer = await file.arrayBuffer();

    const res = await fetch(`/api/projects/${currentProjectId}/images`, {
      method: 'POST',
      headers: {
        'X-Filename': file.name,
        'Content-Type': file.type || 'image/png'
      },
      body: arrayBuffer
    });

    const data = await res.json();
    if (data.success) {
      showToast(`Image uploadée: ${file.name}`);
      await loadProjectImages();
      setStatus('idle', 'Prêt');
    } else {
      showToast(`${data.error}`);
      setStatus('idle', 'Prêt');
    }
  } catch (e) {
    console.error('Erreur upload:', e);
    showToast('Erreur upload');
    setStatus('idle', 'Prêt');
  }
}

function selectImage(url, name) {
  const preview = document.getElementById('image-preview-section');
  const img = document.getElementById('image-preview');
  img.src = url;
  img.dataset.url = url;
  img.dataset.name = name;
  preview.style.display = 'block';

  document.getElementById('btn-insert-selected-image').onclick = () => {
    insertImageInDocument(url, name);
  };
}

function insertImageInDocument(url, name) {
  const width = document.getElementById('image-width').value || '8';
  const caption = document.getElementById('image-caption').value || name;
  const hasFrame = document.getElementById('image-frame').checked;

  let imgCode = `\\includegraphics[width=${width}cm]{${name}}`;
  if (hasFrame) {
    imgCode = `\\setlength{\\fboxsep}{0pt}\\fbox{${imgCode}}`;
  }

  const latexCode = `
\\begin{figure}[htbp]
    \\centering
    ${imgCode}
    \\caption{${caption}}
    \\label{fig:${name.replace(/[^\w]/g, '_')}}
\\end{figure}
`;

  if (editorView) {
    editorView.dispatch({
      changes: { from: editorView.state.doc.length, insert: latexCode }
    });
    showToast('Image insérée');
    
    // Force immediate compilation
    onDocumentChanged(editorView.state.doc.toString());

    // Close modal
    const overlay = document.getElementById('image-overlay');
    if (overlay) closeImageModal(overlay);
  }
}

async function showImageConfigModal(url, name) {
  const overlay = document.createElement('div');
  overlay.id = 'image-overlay';
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="image-modal">
      <div class="modal-header">
        <h2>Insérer l’image</h2>
        <button class="btn-close btn-icon-small" title="Fermer"><svg class="ic" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="modal-content">
        <div id="image-preview-section" class="image-preview-section" style="display:block;">
          <img src="${url}" style="max-width:100%;max-height:200px;">
          <div class="image-config">
            <label>Largeur (cm) <input type="number" id="image-width" min="1" max="20" value="8" step="0.5"></label>
            <label>Légende <input type="text" id="image-caption" value="${escapeHtml(name)}"></label>
            <label class="checkbox-label"><input type="checkbox" id="image-frame"> Ajouter un cadre</label>
          </div>
          <button id="btn-insert-now" class="btn-primary" style="width:100%;">Insérer dans le document</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));

  overlay.querySelector('#btn-insert-now').onclick = () => {
    insertImageInDocument(url, name);
  };
  overlay.querySelector('.btn-close').onclick = () => closeImageModal(overlay);
  overlay.onclick = (e) => { if(e.target === overlay) closeImageModal(overlay); };
}

function closeImageModal(overlay) {
  overlay.classList.remove('visible');
  overlay.classList.add('hiding');
  setTimeout(() => overlay.remove(), 300);
}

// ---- SIDEBAR TABS ----
function setupSidebarTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.dataset.tab;

      // Deactivate all
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      // Activate selected
      btn.classList.add('active');
      document.getElementById(`${tabName}-panel`).classList.add('active');

      // Load content for tab
      if (tabName === 'images') {
        loadImagesList();
      } else if (tabName === 'bib') {
        loadBibList();
      }
    });
  });

  // Setup image upload
  const fileInput = document.getElementById('image-file-input');
  fileInput.addEventListener('change', handleImageUpload);

  // Setup bib panel
  setupBibPanel();
}

async function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  // Check project
  if (!currentProjectId) {
    showToast('Pas de projet actif');
    return;
  }

  console.log(`📸 Upload: ${file.name}, project: ${currentProjectId}`);

  try {
    setStatus('uploading', 'Upload...');

    const arrayBuffer = await file.arrayBuffer();
    const res = await fetch(`/api/projects/${currentProjectId}/images`, {
      method: 'POST',
      headers: {
        'X-Filename': file.name,
        'Content-Type': file.type || 'image/png'
      },
      body: arrayBuffer
    });

    console.log(`📸 Response status: ${res.status}`);

    const data = await res.json();
    console.log(`📸 Response data:`, data);

    if (data.success) {
      showToast(`Image uploadée`);
      await loadImagesList();
      setStatus('idle', 'Prêt');
      event.target.value = '';
    } else {
      showToast(`${data.error}`);
      setStatus('idle', 'Prêt');
    }
  } catch (e) {
    console.error('❌ Erreur upload:', e);
    showToast(`${e.message}`);
    setStatus('idle', 'Prêt');
  }
}

async function loadImagesList() {
  try {
    if (!currentProjectId) return;

    const res = await fetch(`/api/projects/${currentProjectId}/images`);
    const data = await res.json();
    const container = document.getElementById('images-list');

    if (!data.images || data.images.length === 0) {
      container.innerHTML = '<p class="empty">Aucune image pour ce document</p>';
      return;
    }

    container.innerHTML = '<div id="images-list-container"></div>';
    const listContainer = document.getElementById('images-list-container');

    data.images.forEach((img, idx) => {
      const row = document.createElement('div');
      row.className = 'sidebar-image-item';
      
      // Click to configure and insert
      row.addEventListener('click', (e) => {
        const editing = e.target.matches('.image-name-input:not([readonly])');
        if (!e.target.closest('.image-menu') && !editing && !row.querySelector('.btn-validate')) {
          showImageConfigModal(img.url, img.name);
        }
      });

      row.innerHTML = `
        <div class="img-thumb"><img src="${img.url}" alt=""></div>
        <input class="image-name-input" data-index="${idx}" value="${escapeHtml(img.name)}" readonly title="${escapeHtml(img.name)}">
        <div class="image-menu" data-index="${idx}">
          <button class="image-menu-btn" title="Options">⋯</button>
          <div class="image-menu-dropdown" style="display: none;">
            <button class="image-menu-item rename-menu" data-index="${idx}">Renommer</button>
            <button class="image-menu-item delete-menu" data-index="${idx}">Supprimer</button>
          </div>
        </div>
      `;
      listContainer.appendChild(row);
    });

    // Menu toggle
    document.querySelectorAll('.image-menu-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const dropdown = btn.nextElementSibling;
        const isOpen = dropdown.style.display !== 'none';

        // Fermer tous les autres menus
        document.querySelectorAll('.image-menu-dropdown').forEach(d => d.style.display = 'none');

        // Toggle ce menu
        dropdown.style.display = isOpen ? 'none' : 'block';
      });
    });

    // Rename from menu
    document.querySelectorAll('.rename-menu').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = btn.dataset.index;
        const input = listContainer.querySelector(`.image-name-input[data-index="${idx}"]`);

        // Fermer le menu
        btn.closest('.image-menu-dropdown').style.display = 'none';

        // Activer le mode édition
        input.readOnly = false;
        input.focus();
        input.select();

        // Créer un bouton valider temporaire
        const oldName = data.images[idx].name;
        const validateBtn = document.createElement('button');
        validateBtn.textContent = '✓';
        validateBtn.className = 'btn-validate';

        const row = input.closest('div');
        const oldMenu = row.querySelector('.image-menu');
        row.insertBefore(validateBtn, oldMenu);

        validateBtn.addEventListener('click', async () => {
          const newName = input.value.trim();

          if (newName === oldName) {
            input.readOnly = true;
            validateBtn.remove();
            return;
          }

          if (!newName) {
            showToast('Nom vide');
            input.value = oldName;
            input.readOnly = true;
            validateBtn.remove();
            return;
          }

          try {
            const res = await fetch(`/api/projects/${currentProjectId}/images/${encodeURIComponent(oldName)}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ newName })
            });

            const resData = await res.json();

            if (res.ok && resData.success) {
              showToast('Image renommée');
              loadImagesList();
            } else {
              showToast(`${resData.error || 'Erreur renommage'}`);
              input.value = oldName;
            }
          } catch (e) {
            console.error('Erreur rename:', e);
            showToast('Erreur renommage');
            input.value = oldName;
          }
          input.readOnly = true;
          validateBtn.remove();
        });

        input.addEventListener('blur', () => {
          setTimeout(() => {
            input.readOnly = true;
            if (validateBtn.parentNode) validateBtn.remove();
          }, 100);
        });
      });
    });

    // Delete from menu
    document.querySelectorAll('.delete-menu').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = btn.dataset.index;
        deleteImage(data.images[idx].name);
      });
    });

    // Fermer menu quand on clique ailleurs
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.image-menu')) {
        document.querySelectorAll('.image-menu-dropdown').forEach(d => d.style.display = 'none');
      }
    });
  } catch (e) {
    console.error('Erreur chargement images:', e);
  }
}

function sanitizeFilename(name) {
  // Garder le nom original - pas besoin de nettoyer
  return name.trim();
}

async function renameImage(oldName, input, btn) {
  let newName = input.value.trim();
  if (newName === oldName) return;

  try {
    const res = await fetch(`/api/projects/${currentProjectId}/images/${encodeURIComponent(oldName)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newName })
    });

    const resData = await res.json();
    if (res.ok && resData.success) {
      showToast('Image renommée');
      loadImagesList();
    } else {
      showToast(`${resData.error || 'Erreur'}`);
      input.value = oldName;
    }
  } catch (e) {
    showToast('Erreur');
    input.value = oldName;
  }
}

async function deleteImage(name) {
  console.log('🗑️ Delete clicked:', name, 'currentProjectId:', currentProjectId);
  if (!confirm('Supprimer cette image ?')) return;

  try {
    const url = `/api/projects/${currentProjectId}/images/${encodeURIComponent(name)}`;
    console.log('📤 Delete request:', url);

    const res = await fetch(url, {
      method: 'DELETE'
    });

    const data = await res.json();
    console.log('📥 Delete response:', res.status, data);

    if (data.success) {
      showToast('Image supprimée');
      await loadImagesList();
    } else {
      showToast(`${data.error}`);
    }
  } catch (e) {
    console.error('Erreur deletion:', e);
    showToast('Erreur suppression');
  }
}

// =============================================
// BIBLIOGRAPHY (.bib) PANEL
// =============================================
let currentBibFile = null;
let bibSaveTimeout = null;

function setupBibPanel() {
  // New .bib button
  document.getElementById('btn-new-bib').addEventListener('click', createBibFile);

  // Save button
  document.getElementById('btn-bib-save').addEventListener('click', () => {
    if (currentBibFile) {
      const content = document.getElementById('bib-editor-content').value;
      saveBibFile(currentBibFile, content);
    }
  });

  // Insert bibliography command
  document.getElementById('btn-bib-insert').addEventListener('click', () => {
    if (currentBibFile) insertBibCommand(currentBibFile);
  });

  // Close editor
  document.getElementById('btn-bib-close-editor').addEventListener('click', closeBibEditor);

  // Auto-save on typing (debounced)
  document.getElementById('bib-editor-content').addEventListener('input', () => {
    if (!currentBibFile) return;
    if (bibSaveTimeout) clearTimeout(bibSaveTimeout);
    bibSaveTimeout = setTimeout(() => {
      const content = document.getElementById('bib-editor-content').value;
      saveBibFile(currentBibFile, content, true);
    }, 2000);
  });
}

async function loadBibList() {
  if (!currentProjectId) return;

  try {
    const res = await fetch(`/api/projects/${currentProjectId}/bib`);
    const data = await res.json();
    const container = document.getElementById('bib-list');

    if (!data.files || data.files.length === 0) {
      container.innerHTML = '<p class="empty bib-empty-msg">Aucun fichier .bib</p>';
      return;
    }

    container.innerHTML = data.files.map(f => {
      const sizeKb = (f.size / 1024).toFixed(1);
      const isActive = currentBibFile === f.name;
      return `
        <div class="bib-item ${isActive ? 'active' : ''}" data-filename="${f.name}">
          <div class="bib-item-info">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            <span class="bib-item-name">${f.name}</span>
            <span class="bib-item-size">${sizeKb} Ko</span>
          </div>
          <div class="bib-item-actions">
            <button class="bib-action-btn bib-rename-btn" data-filename="${f.name}" title="Renommer">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="bib-action-btn bib-delete-btn" data-filename="${f.name}" title="Supprimer">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Click to open editor
    container.querySelectorAll('.bib-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('.bib-action-btn')) return;
        openBibEditor(item.dataset.filename);
      });
    });

    // Rename buttons
    container.querySelectorAll('.bib-rename-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        renameBibFile(btn.dataset.filename);
      });
    });

    // Delete buttons
    container.querySelectorAll('.bib-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteBibFile(btn.dataset.filename);
      });
    });
  } catch (e) {
    console.error('Erreur chargement bib:', e);
  }
}

async function createBibFile() {
  if (!currentProjectId) {
    showToast('Pas de projet actif');
    return;
  }

  // Use the modal for naming
  openModal('Nouveau fichier .bib', `
    <div class="form-group">
      <label class="form-label">Nom du fichier</label>
      <input type="text" id="bib-name-input" class="form-input" value="references" placeholder="references" autofocus>
      <p style="color: var(--text-muted); font-size: 11px; margin-top: 6px;">.bib sera ajouté automatiquement</p>
    </div>
  `, (isPreview) => {
    if (isPreview) return null;
    const name = document.getElementById('bib-name-input').value.trim() || 'references';
    doCreateBibFile(name);
  }, true);
}

async function doCreateBibFile(name) {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/bib`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: name })
    });
    const data = await res.json();
    if (data.success) {
      showToast(`${data.filename} créé`);
      await loadBibList();
      openBibEditor(data.filename);
    } else {
      showToast(`${data.error}`);
    }
  } catch (e) {
    showToast('Erreur création');
  }
}

async function openBibEditor(filename) {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/bib/${encodeURIComponent(filename)}`);
    const data = await res.json();

    if (data.content !== undefined) {
      currentBibFile = filename;
      document.getElementById('bib-editor-filename').textContent = filename;
      document.getElementById('bib-editor-content').value = data.content;
      document.getElementById('bib-editor-section').style.display = 'flex';

      // Highlight active in list
      document.querySelectorAll('.bib-item').forEach(item => {
        item.classList.toggle('active', item.dataset.filename === filename);
      });
    } else {
      showToast('Fichier introuvable');
    }
  } catch (e) {
    showToast('Erreur ouverture');
  }
}

function closeBibEditor() {
  // Save before closing
  if (currentBibFile) {
    const content = document.getElementById('bib-editor-content').value;
    saveBibFile(currentBibFile, content, true);
  }
  currentBibFile = null;
  document.getElementById('bib-editor-section').style.display = 'none';
  document.querySelectorAll('.bib-item').forEach(i => i.classList.remove('active'));
}

async function saveBibFile(filename, content, silent = false) {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/bib/${encodeURIComponent(filename)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });
    const data = await res.json();
    if (data.success && !silent) {
      showToast('Bibliographie sauvegardée');
    }
  } catch (e) {
    if (!silent) showToast('Erreur sauvegarde');
  }
}

async function renameBibFile(filename) {
  openModal('Renommer le fichier .bib', `
    <div class="form-group">
      <label class="form-label">Nouveau nom</label>
      <input type="text" id="bib-rename-input" class="form-input" value="${filename.replace('.bib', '')}" autofocus>
    </div>
  `, (isPreview) => {
    if (isPreview) return null;
    const newName = document.getElementById('bib-rename-input').value.trim();
    if (newName) {
      doRenameBibFile(filename, newName);
    }
  }, true);
}

async function doRenameBibFile(oldName, newName) {
  try {
    const res = await fetch(`/api/projects/${currentProjectId}/bib/${encodeURIComponent(oldName)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newName })
    });
    const data = await res.json();
    if (data.success) {
      showToast('Fichier renommé');
      if (currentBibFile === oldName) {
        currentBibFile = data.filename;
        document.getElementById('bib-editor-filename').textContent = data.filename;
      }
      await loadBibList();
    } else {
      showToast(`${data.error}`);
    }
  } catch (e) {
    showToast('Erreur renommage');
  }
}

async function deleteBibFile(filename) {
  if (!confirm(`Supprimer ${filename} ?`)) return;

  try {
    const res = await fetch(`/api/projects/${currentProjectId}/bib/${encodeURIComponent(filename)}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (data.success) {
      showToast('Fichier supprimé');
      if (currentBibFile === filename) closeBibEditor();
      await loadBibList();
    } else {
      showToast(`${data.error}`);
    }
  } catch (e) {
    showToast('Erreur suppression');
  }
}

function insertBibCommand(filename) {
  if (!editorView) return;

  const bibName = filename.replace('.bib', '');
  const doc = editorView.state.doc.toString();

  // Check if using biblatex
  const usesBiblatex = /\\usepackage(\[.*?\])?\{biblatex\}/.test(doc);

  let bibCode;
  if (usesBiblatex) {
    bibCode = `\\addbibresource{${filename}}`;
    // Insert before \begin{document}
    const beginIdx = doc.indexOf('\\begin{document}');
    if (beginIdx !== -1) {
      editorView.dispatch({ changes: { from: beginIdx, insert: bibCode + '\n\n' } });
      showToast('\\addbibresource inséré');
    } else {
      // Append at cursor
      const cursor = editorView.state.selection.main.head;
      editorView.dispatch({ changes: { from: cursor, insert: bibCode + '\n' } });
    }
  } else {
    // Traditional bibtex — insert before \end{document}
    const endIdx = doc.lastIndexOf('\\end{document}');
    bibCode = `\n\\bibliographystyle{plain}
\\bibliography{${bibName}}
`;
    if (endIdx !== -1) {
      editorView.dispatch({ changes: { from: endIdx, insert: bibCode + '\n' } });
      showToast('\\bibliography inséré');
    } else {
      const cursor = editorView.state.selection.main.head;
      editorView.dispatch({ changes: { from: cursor, insert: bibCode } });
    }
  }

  editorView.focus();
  onDocumentChanged(editorView.state.doc.toString());
}

// ---- Start ----
document.addEventListener('DOMContentLoaded', init);
