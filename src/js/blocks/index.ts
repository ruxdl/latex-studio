// Blocs LaTeX : code généré + packages à ajouter au préambule (bibliothèque partagée avec Stacky).
import { CATEGORIES, type Snippet } from './data'
import { generateSnippetCode } from './generators'
import { EXTRA_GENERATORS } from './extra'
export { CATEGORIES, type Snippet, type SnippetCategory, type SnippetConfig } from './data'

export const ALL_SNIPPETS: Snippet[] = CATEGORIES.flatMap(c => c.items)
export const findSnippet = (id: string) => ALL_SNIPPETS.find(s => s.id === id)

export function defaultConfig(s: Snippet): Record<string, any> {
  const cfg: Record<string, any> = {}
  for (const c of s.config ?? []) cfg[c.key] = c.default
  return cfg
}

// Blocs dont le code porte un autre nom dans les générateurs repris de RR LaTeX Studio
// (sans ce lien, ils n'inséraient qu'un commentaire « Snippet non trouvé »).
const GENERATOR_OF: Record<string, string> = {
  'struct-appendix': 'div-appendix',
  'sci-block-diagram': 'tikz-block',
  'sci-function-graph': 'tikz-graph',
}
export const generate = (id: string, cfg: Record<string, any>): string =>
  EXTRA_GENERATORS[id] ? EXTRA_GENERATORS[id](cfg) : generateSnippetCode(GENERATOR_OF[id] ?? id, cfg)

// Réglages de préambule à ajouter une fois, en plus des packages.
const PGF_COMPAT = { test: /\\pgfplotsset\{[^}]*compat/, line: '\\pgfplotsset{compat=1.18}' }
// Avec babel en français, « ; : ! ? » deviennent actifs et cassent TikZ (circuits, schémas) : la bibliothèque babel de TikZ corrige ça.
const TIKZ_BABEL = { test: /\\usetikzlibrary\{[^}]*\bbabel\b/, line: '\\usetikzlibrary{babel}' }
const EXTRA_PREAMBLE: Record<string, { test: RegExp; line: string }[]> = {
  'sci-function-graph': [PGF_COMPAT, TIKZ_BABEL],
  'sci-data-plot': [PGF_COMPAT, TIKZ_BABEL],
  'sci-circuit': [TIKZ_BABEL],
  'sci-block-diagram': [TIKZ_BABEL],
  // Virgule décimale et espaces à la française (9,81 m/s²).
  // Incertitude écrite « 9,81 ± 0,02 » plutôt que la forme compacte « 9,81(2) ».
  'sci-unit': [{ test: /\\sisetup\{[^}]*locale/, line: '\\sisetup{locale = FR, uncertainty-mode = separate}' }],
}

// Environnements de théorèmes : nom affiché → nom LaTeX (pour \newtheorem).
const THEOREMS: Record<string, string> = {
  'Théorème': 'theorem', 'Définition': 'definition', 'Proposition': 'proposition',
  'Lemme': 'lemma', 'Corollaire': 'corollary', 'Remarque': 'remark',
}
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Lignes de préambule qui manquent au document pour ce bloc (\usepackage, \newtheorem). */
const loads = (text: string, pkg: string) => new RegExp(`\\\\usepackage(\\[.*?\\])?\\{[^}]*\\b${esc(pkg)}\\b[^}]*\\}`).test(text)

export function missingPreamble(doc: string, s: Snippet, cfg: Record<string, any>, code = ''): string[] {
  const out: string[] = []
  for (const pkg of s.requires ?? []) {
    // Déjà dans le document, ou chargé par le bloc lui-même (ex. « Marges » charge geometry avec ses options).
    if (!loads(doc, pkg) && !loads(code, pkg)) out.push(`\\usepackage${s.requiresOptions?.[pkg] ?? ''}{${pkg}}`)
  }
  const env = THEOREMS[cfg.type]
  if (env && s.preamble?.[env] && !new RegExp(`\\\\newtheorem\\{${env}\\}`).test(doc)) out.push(s.preamble[env])
  for (const x of EXTRA_PREAMBLE[s.id] ?? []) if (!x.test.test(doc)) out.push(x.line)
  return out
}

// Blocs qui n'ont de sens que dans le préambule : insérés avant \begin{document}, quel que soit le curseur.
export const PREAMBLE_BLOCKS = new Set(['layout-margins'])
// Bloc qui crée l'en-tête complet d'un document (\documentclass…) : seulement dans un document vide.
export const HEADER_BLOCKS = new Set(['struct-document'])

/** Position d'insertion dans le préambule : juste avant \begin{document}. -1 si absent. */
export const preambleInsertPos = (doc: string) => doc.indexOf('\\begin{document}')

/** Code d'un bloc de préambule adapté au document : si geometry est déjà chargé, on règle avec \geometry{…}. */
export function adaptPreambleCode(doc: string, code: string): string {
  const m = code.match(/^\\usepackage\[(.+)\]\{geometry\}\s*$/)
  return m && loads(doc, 'geometry') ? `\\geometry{${m[1]}}` : code
}

export interface Insertion { preamble: string[]; body: string | null; warning?: string }

/** Ce qu'il faut ajouter au document pour insérer ce bloc : lignes de préambule et code à placer au curseur. */
export function planInsertion(doc: string, s: Snippet, cfg: Record<string, any>): Insertion {
  const code = generate(s.id, cfg)
  if (HEADER_BLOCKS.has(s.id)) {
    return /\\documentclass/.test(doc)
      ? { preamble: [], body: null, warning: 'Ce bloc crée l’en-tête complet d’un document : il ne s’insère que dans un document vide.' }
      : { preamble: [], body: code }
  }
  if (PREAMBLE_BLOCKS.has(s.id)) {
    const adapted = adaptPreambleCode(doc, code)
    return { preamble: [...missingPreamble(doc, s, cfg, adapted), adapted], body: null }
  }
  return { preamble: missingPreamble(doc, s, cfg, code), body: code }
}
