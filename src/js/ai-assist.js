// =============================================
// Assistant IA — OpenAI via le serveur local
// La clé reste sur l'ordinateur (réglages), le navigateur ne la voit jamais.
// =============================================
import { openSettings, getAISettings } from './onboarding.js';

let aiState = {
  modifiedText: '',
  cursorPosition: 0,
  contextFrom: 0,
  contextTo: 0,
  selectedText: '',
  isSelection: false,
};

const $ = (id) => document.getElementById(id);

export function initAIAssistance(editorView) {
  $('ai-modal-close')?.addEventListener('click', closeAIModal);
  $('ai-btn-cancel')?.addEventListener('click', closeAIModal);
  document.querySelector('#ai-modal .ai-modal-overlay')?.addEventListener('click', closeAIModal);
  $('btn-ai-assist')?.addEventListener('click', () => openAIModal(editorView));

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openAIModal(editorView);
    }
    if (e.key === 'Escape' && !$('ai-modal').classList.contains('hidden')) closeAIModal();
  });

  $('ai-command')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleAISubmit();
    }
  });

  document.querySelectorAll('#ai-modal .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      $('ai-command').value = chip.dataset.prompt;
      $('ai-command').focus();
    });
  });

  $('ai-btn-reject')?.addEventListener('click', () => {
    showSection('input');
    $('ai-command')?.focus();
  });
  $('ai-btn-submit')?.addEventListener('click', handleAISubmit);
  $('ai-btn-accept')?.addEventListener('click', () => {
    applyChanges(editorView);
    closeAIModal();
  });
  $('ai-btn-open-settings')?.addEventListener('click', () => {
    closeAIModal();
    openSettings({ focusKey: true });
  });
}

async function openAIModal(editorView) {
  $('ai-modal').classList.remove('hidden');

  const doc = editorView.state.doc;
  const selection = editorView.state.selection.main;
  aiState.cursorPosition = selection.from;
  aiState.isSelection = selection.from !== selection.to;

  if (aiState.isSelection) {
    aiState.contextFrom = selection.from;
    aiState.contextTo = selection.to;
    aiState.selectedText = doc.sliceString(selection.from, selection.to);
  } else {
    aiState.contextFrom = Math.max(0, selection.from - 400);
    aiState.contextTo = Math.min(doc.length, selection.from + 400);
    aiState.selectedText = doc.sliceString(aiState.contextFrom, aiState.contextTo);
  }

  $('ai-modal-subtitle').textContent = aiState.isSelection
    ? `Modification de la sélection (${aiState.selectedText.length} caractères).`
    : 'Rien de sélectionné : l’IA insère au curseur.';

  const settings = await getAISettings();
  $('ai-model-hint').textContent = settings.model || '';
  if (!settings.hasOpenAIKey) {
    showSection('nokey');
    return;
  }
  showSection('input');
  $('ai-command').focus();
}

function closeAIModal() {
  $('ai-modal').classList.add('hidden');
  $('ai-command').value = '';
  aiState.modifiedText = '';
}

function showSection(which) {
  $('ai-nokey-section').classList.toggle('hidden', which !== 'nokey');
  $('ai-input-section').classList.toggle('hidden', which !== 'input');
  $('ai-preview-section').classList.toggle('hidden', which !== 'preview');
}

async function handleAISubmit() {
  const command = $('ai-command').value.trim();
  if (!command) {
    $('ai-command').focus();
    return;
  }

  const btn = $('ai-btn-submit');
  try {
    btn.disabled = true;
    btn.textContent = 'Génération…';
    const modifiedText = await callOpenAI(command, aiState.selectedText, aiState.isSelection);
    if (!modifiedText) throw new Error('Réponse vide');
    aiState.modifiedText = modifiedText;
    $('ai-preview-content').textContent = modifiedText;
    showSection('preview');
  } catch (error) {
    if (error.code === 'no_key') {
      showSection('nokey');
    } else {
      $('ai-model-hint').textContent = `Erreur : ${error.message}`;
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Générer';
  }
}

async function callOpenAI(command, contextText, isSelection) {
  const prompt = isSelection
    ? `L'utilisateur veut MODIFIER ce passage LaTeX :
"""
${contextText}
"""

Demande : "${command}"

Règles :
1. Applique la modification demandée.
2. Renvoie UNIQUEMENT le texte LaTeX qui remplace la sélection.
3. N'ajoute pas \\documentclass ni \\begin{document} s'ils ne font pas partie de la sélection.
4. Pas d'explication, pas de markdown.`
    : `L'utilisateur veut INSÉRER du contenu à la position du curseur.

Contexte autour du curseur :
"""
${contextText}
"""

Demande : "${command}"

Règles :
1. Génère UNIQUEMENT le code LaTeX à insérer au curseur.
2. Il doit s'intégrer au contexte (indentation, packages déjà chargés).
3. Ne répète pas le contexte.
4. Pas d'explication, pas de markdown.`;

  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [
        { role: 'system', content: 'Tu es un expert LaTeX. Tu réponds uniquement avec du code LaTeX brut, sans explication ni markdown.' },
        { role: 'user', content: prompt },
      ],
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error?.message || `Erreur ${response.status}`);
    err.code = data.error?.code;
    if (response.status === 401) err.message = 'Clé OpenAI refusée — vérifie-la dans Réglages.';
    if (response.status === 429) err.message = 'Quota OpenAI dépassé ou crédit épuisé.';
    throw err;
  }

  let content = data.choices?.[0]?.message?.content || '';
  return content.replace(/^```[\w]*\n?|\n?```$/g, '').trim();
}

function applyChanges(editorView) {
  if (!aiState.modifiedText) return;
  const text = aiState.modifiedText;
  if (aiState.isSelection) {
    editorView.dispatch({
      changes: { from: aiState.contextFrom, to: aiState.contextTo, insert: text },
      selection: { anchor: aiState.contextFrom + text.length },
    });
  } else {
    editorView.dispatch({
      changes: { from: aiState.cursorPosition, insert: text },
      selection: { anchor: aiState.cursorPosition + text.length },
    });
  }
  editorView.focus();
}
