// Blocs écrits pour stacky (en plus de ceux repris de RR LaTeX Studio) : équation type, unités au format
// siunitx actuel, tableau collé depuis un tableur, circuit, chimie, graphique de mesures, encadrés.

type Cfg = Record<string, any>

// Caractères spéciaux de LaTeX dans du texte collé (cellules de tableur…).
const escapeTex = (s: string) => s
  .replace(/\\/g, '\\textbackslash{}')
  .replace(/([&%$#_{}])/g, '\\$1')
  .replace(/~/g, '\\textasciitilde{}')
  .replace(/\^/g, '\\textasciicircum{}')

/** Découpe un collage de tableur : tabulations (Excel, Numbers), sinon « ; », sinon plusieurs espaces. */
// `loose` : un seul espace sépare aussi les colonnes (mesures numériques) ; sinon il en faut deux (texte).
function parseCells(raw: string, loose = false): string[][] {
  const lines = String(raw ?? '').replace(/\r/g, '').split('\n').filter(l => l.trim())
  const sep = lines.some(l => l.includes('\t')) ? /\t/ : lines.some(l => l.includes(';')) ? /;/ : loose ? /\s+/ : /\s{2,}/
  const rows = lines.map(l => l.split(sep).map(c => c.trim()))
  const n = Math.max(1, ...rows.map(r => r.length))
  return rows.map(r => [...r, ...Array(n - r.length).fill('')])
}
const isNum = (s: string) => /^[-+]?\d+([.,]\d+)?(e[-+]?\d+)?\s*%?$/i.test(s.trim())

function equationType(c: Cfg) {
  const forms: Record<string, string> = {
    'Intégrale': '\\int_{a}^{b} f(x) \\, \\mathrm{d}x',
    'Somme': '\\sum_{i=1}^{n} a_i',
    'Produit': '\\prod_{i=1}^{n} a_i',
    'Limite': '\\lim_{x \\to +\\infty} f(x)',
    'Dérivée': '\\frac{\\mathrm{d}f}{\\mathrm{d}x}',
    'Dérivée partielle': '\\frac{\\partial f}{\\partial x}',
    'Équation différentielle': 'm \\ddot{x} + c \\dot{x} + k x = F(t)',
  }
  const body = forms[c.type] ?? forms['Intégrale']
  return c.numbered === 'Oui'
    ? `\\begin{equation}\n    ${body}\n    \\label{${c.label || 'eq:equation'}}\n\\end{equation}`
    : `\\[\n    ${body}\n\\]`
}

function unit(c: Cfg) {
  const value = String(c.value ?? '9.81').replace(',', '.')
  const unc = String(c.uncertainty ?? '').trim().replace(',', '.')
  const q = `\\qty{${value}${unc ? ` +- ${unc}` : ''}}{${c.unit || 'm/s^2'}}`
  return c.mode === 'Display' ? `\\[ ${q} \\]` : q
}

function pastedTable(c: Cfg) {
  const rows = parseCells(c.data)
  if (!rows.length) return '% Colle d’abord des cellules dans le réglage « Données »'
  const header = c.header !== 'Non'
  const body = header ? rows.slice(1) : rows
  // Colonnes de nombres alignées à droite, texte à gauche.
  const spec = rows[0].map((_, j) => body.length && body.every(r => !r[j] || isNum(r[j])) ? 'r' : 'l').join(' ')
  const line = (r: string[], bold = false) => '        ' + r.map(x => bold && x ? `\\textbf{${escapeTex(x)}}` : escapeTex(x)).join(' & ') + ' \\\\'
  return `\\begin{table}[htbp]
    \\centering
    \\caption{${c.caption || 'Mon tableau'}}
    \\label{${c.label || 'tab:donnees'}}
    \\begin{tabular}{${spec}}
        \\toprule
${header ? line(rows[0], true) + '\n        \\midrule\n' : ''}${body.map(r => line(r)).join('\n')}
        \\bottomrule
    \\end{tabular}
\\end{table}`
}

function circuit(c: Cfg) {
  const schemas: Record<string, string> = {
    'RC série': `\\draw (0,0) to[V, l=$E$] (0,3)
          to[R, l=$R$] (3,3)
          to[C, l=$C$, v^=$u_C$] (3,0) -- (0,0);`,
    'RLC série': `\\draw (0,0) to[V, l=$E$] (0,3)
          to[R, l=$R$] (3,3)
          to[L, l=$L$] (6,3)
          to[C, l=$C$, v^=$u_C$] (6,0) -- (0,0);`,
    'Diviseur de tension': `\\draw (0,0) to[V, l=$E$] (0,4)
          -- (2,4) to[R, l=$R_1$] (2,2)
          to[R, l=$R_2$, v^=$u_s$] (2,0) -- (0,0);`,
    'Filtre RC (passe-bas)': `\\draw (0,0) to[open, v^=$u_e$] (0,3)
          to[R, l=$R$, o-] (3,3)
          to[C, l=$C$, *-*] (3,0) -- (0,0);
    \\draw (3,3) to[short, -o] (5,3);
    \\draw (3,0) to[short, -o] (5,0);
    \\draw (5,3) to[open, v^=$u_s$] (5,0);`,
  }
  return `\\begin{figure}[htbp]
    \\centering
    \\begin{circuitikz}
    ${schemas[c.type] ?? schemas['RC série']}
    \\end{circuitikz}
    \\caption{${c.caption || 'Schéma électrique'}}
    \\label{${c.label || 'fig:circuit'}}
\\end{figure}`
}

function chemistry(c: Cfg) {
  const ce = `\\ce{${c.formula || '2 H2 + O2 -> 2 H2O'}}`
  return c.mode === 'Display' ? `\\[ ${ce} \\]` : ce
}

function dataPlot(c: Cfg) {
  // Virgule décimale française acceptée (« 0,5 ») : séparer les colonnes par tabulation, « ; » ou espace.
  const rows = parseCells(String(c.data ?? '').replace(/(\d),(\d)/g, '$1.$2'), true)
  let xl = c.xlabel || '$x$', yl = c.ylabel || '$y$'
  // Première ligne non numérique = noms des colonnes.
  if (rows.length && !isNum(rows[0][0] ?? '') ) {
    if (!c.xlabel) xl = escapeTex(rows[0][0] || 'x')
    if (!c.ylabel) yl = escapeTex(rows[0][1] || 'y')
    rows.shift()
  }
  const pts = rows.filter(r => isNum(r[0] ?? '') && isNum(r[1] ?? '')).map(r => `${r[0].replace(',', '.')} ${r[1].replace(',', '.')}`)
  const table = `x y\\\\ ${pts.join('\\\\ ')}\\\\`
  const style = c.style ?? 'Points + droite de régression'
  const plots = style === 'Points reliés'
    ? `\\addplot[mark=*, thick] table[row sep=\\\\] {${table}};`
    : style === 'Points'
      ? `\\addplot[only marks, mark=*] table[row sep=\\\\] {${table}};`
      : `\\addplot[only marks, mark=*] table[row sep=\\\\] {${table}};
        \\addlegendentry{Mesures}
        \\addplot[thick, no markers] table[row sep=\\\\, y={create col/linear regression={y=y}}] {${table}};
        \\addlegendentry{Régression linéaire}`
  return `\\begin{figure}[htbp]
    \\centering
    \\begin{tikzpicture}
    \\begin{axis}[
        xlabel={${xl}}, ylabel={${yl}},
        grid=major, width=10cm, height=7cm,
        /pgf/number format/use comma,
        legend style={at={(0.5,-0.22)}, anchor=north, legend columns=2, draw=none},
    ]
        ${plots}
    \\end{axis}
    \\end{tikzpicture}
    \\caption{${c.caption || 'Mesures'}}
    \\label{${c.label || 'fig:mesures'}}
\\end{figure}`
}

function callout(c: Cfg) {
  const kinds: Record<string, [string, string]> = {
    'À retenir': ['blue!70!black', 'blue!4!white'],
    'Attention': ['red!70!black', 'red!4!white'],
    'Exemple': ['green!45!black', 'green!4!white'],
    'Définition': ['black!65', 'black!3'],
  }
  const t = c.type in kinds ? c.type : 'À retenir'
  const [frame, back] = kinds[t]
  return `\\begin{tcolorbox}[colframe=${frame}, colback=${back}, title={${c.title || t}}, fonttitle=\\bfseries, arc=2mm]
${c.content || 'Texte à mettre en valeur.'}
\\end{tcolorbox}`
}

export const EXTRA_GENERATORS: Record<string, (c: Cfg) => string> = {
  'eq-common': equationType,
  'sci-unit': unit,
  'table-paste': pastedTable,
  'sci-circuit': circuit,
  'sci-chem': chemistry,
  'sci-data-plot': dataPlot,
  'div-callout': callout,
}
