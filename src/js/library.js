// =============================================
// LaTeX Studio — Library Module
// Snippet browsing, configuration, and code generation
// =============================================

import { openModal, getEditorContent, insertPackagesInPreamble } from './app.js';
import snippetsDataRaw from './snippets.json';

let snippetsData = snippetsDataRaw;
let insertFunction = null;

// ---- Initialize Library ----
export async function initLibrary(insertFn) {
  insertFunction = insertFn;

  renderCategories(snippetsData);
  setupSearch();
}

// ---- Render Categories ----
function renderCategories(categories) {
  const container = document.getElementById('library-categories');
  container.innerHTML = '';

  categories.forEach(cat => {
    const catEl = document.createElement('div');
    catEl.className = 'library-category';
    catEl.innerHTML = `
      <div class="category-header" data-category="${cat.category}">
        <span class="category-icon">${cat.icon}</span>
        <span class="category-name">${cat.name}</span>
        <span class="category-count">${cat.items.length}</span>
        <span class="category-chevron">▶</span>
      </div>
      <div class="category-items" data-category="${cat.category}">
        ${cat.items.map(item => `
          <div class="snippet-item" data-snippet-id="${item.id}" draggable="true">
            <div class="snippet-info">
              <div class="snippet-name">${item.name}</div>
              <div class="snippet-desc">${item.description}</div>
            </div>
            <div class="snippet-insert-icon">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    // Toggle category
    const header = catEl.querySelector('.category-header');
    const items = catEl.querySelector('.category-items');
    header.addEventListener('click', () => {
      header.classList.toggle('open');
      items.classList.toggle('open');
    });

    // Snippet click -> open config modal
    catEl.querySelectorAll('.snippet-item').forEach(itemEl => {
      itemEl.addEventListener('click', (e) => {
        e.stopPropagation();
        const snippet = findSnippet(itemEl.dataset.snippetId);
        if (snippet) openSnippetModal(snippet);
      });

      // Drag and drop
      itemEl.addEventListener('dragstart', (e) => {
        const snippet = findSnippet(itemEl.dataset.snippetId);
        if (!snippet) return;
        itemEl.classList.add('dragging');
        const code = generateSnippetCode(snippet.id, getDefaultConfig(snippet));
        e.dataTransfer.setData('text/snippet-id', snippet.id);
        e.dataTransfer.setData('text/snippet-code', code);
        e.dataTransfer.effectAllowed = 'copy';
        // Custom drag ghost
        const ghost = document.createElement('div');
        ghost.className = 'drag-ghost';
        ghost.textContent = snippet.name;
        document.body.appendChild(ghost);
        e.dataTransfer.setDragImage(ghost, 0, 0);
        setTimeout(() => ghost.remove(), 0);
      });
      itemEl.addEventListener('dragend', () => {
        itemEl.classList.remove('dragging');
      });
    });

    container.appendChild(catEl);
  });
}

// ---- Get default config values for a snippet ----
function getDefaultConfig(snippet) {
  const cfg = {};
  if (snippet.config) {
    snippet.config.forEach(c => { cfg[c.key] = c.default; });
  }
  return cfg;
}

// ---- Search ----
function setupSearch() {
  const input = document.getElementById('library-search-input');
  input.addEventListener('input', () => {
    const query = input.value.toLowerCase().trim();

    if (!query) {
      renderCategories(snippetsData);
      return;
    }

    // Filter categories and items
    const filtered = snippetsData.map(cat => ({
      ...cat,
      items: cat.items.filter(item =>
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        cat.name.toLowerCase().includes(query)
      )
    })).filter(cat => cat.items.length > 0);

    renderCategories(filtered);

    // Auto-open all filtered categories
    document.querySelectorAll('.category-header').forEach(h => h.classList.add('open'));
    document.querySelectorAll('.category-items').forEach(i => i.classList.add('open'));
  });
}

// ---- Find Snippet ----
function findSnippet(id) {
  for (const cat of snippetsData) {
    const found = cat.items.find(item => item.id === id);
    if (found) return found;
  }
  return null;
}

// ---- Open Snippet Config Modal ----
function openSnippetModal(snippet) {
  // Build form HTML
  let formHtml = '';

  if (!snippet.config || snippet.config.length === 0) {
    // No config, just insert directly
    const code = generateSnippetCode(snippet.id, {});
    autoAddPackages(snippet, {});
    insertFunction(code);
    // Explicitly call update logic in app.js
    if (window.onDocumentChangedManual) window.onDocumentChangedManual();
    return;
  }

  snippet.config.forEach(cfg => {
    formHtml += `<div class="form-group">`;
    formHtml += `<label class="form-label">${cfg.label}</label>`;

    if (cfg.type === 'number') {
      formHtml += `<input class="form-input" type="number" data-key="${cfg.key}" 
        value="${cfg.default}" min="${cfg.min || 1}" max="${cfg.max || 99}">`;
    } else if (cfg.type === 'text') {
      formHtml += `<input class="form-input" type="text" data-key="${cfg.key}" 
        value="${cfg.default}" placeholder="${cfg.label}">`;
    } else if (cfg.type === 'select') {
      formHtml += `<select class="form-select" data-key="${cfg.key}">`;
      cfg.options.forEach(opt => {
        formHtml += `<option value="${opt}" ${opt === cfg.default ? 'selected' : ''}>${opt}</option>`;
      });
      formHtml += `</select>`;
    } else if (cfg.type === 'color') {
      formHtml += `<div class="form-color-input">
        <input type="color" data-key="${cfg.key}" value="${cfg.default}">
        <input class="form-input" type="text" data-key="${cfg.key}-text" value="${cfg.default}" style="flex:1;">
      </div>`;
    }

    formHtml += `</div>`;
  });

  openModal(snippet.name, formHtml, (previewOnly) => {
    // Gather config values
    const config = {};
    const modal = document.getElementById('modal-body');

    snippet.config.forEach(cfg => {
      if (cfg.type === 'color') {
        const colorInput = modal.querySelector(`input[type="color"][data-key="${cfg.key}"]`);
        config[cfg.key] = colorInput ? colorInput.value : cfg.default;
      } else {
        const input = modal.querySelector(`[data-key="${cfg.key}"]`);
        if (input) {
          config[cfg.key] = cfg.type === 'number' ? parseInt(input.value) || cfg.default : input.value;
        }
      }
    });

    // Sync color inputs
    const colorInputs = modal.querySelectorAll('input[type="color"]');
    colorInputs.forEach(ci => {
      const textInput = modal.querySelector(`[data-key="${ci.dataset.key}-text"]`);
      if (textInput) {
        ci.addEventListener('input', () => { textInput.value = ci.value; });
        textInput.addEventListener('input', () => { ci.value = textInput.value; });
      }
    });

    const code = generateSnippetCode(snippet.id, config);

    if (previewOnly) {
      return code;
    } else {
      // Auto-add required packages to preamble
      autoAddPackages(snippet, config);
      insertFunction(code);
      // Explicitly call update logic in app.js
      if (window.onDocumentChangedManual) window.onDocumentChangedManual();
      return code;
    }
  });
}

// ---- Auto-add required packages to preamble ----
function autoAddPackages(snippet, config) {
  const doc = getEditorContent();
  if (!doc) return;

  const packages = snippet.requires || [];
  const options = snippet.requiresOptions || {};
  const preambleEntries = snippet.preamble || {};
  const addedPackages = [];
  const addedPreamble = [];

  // Check which packages are missing
  for (const pkg of packages) {
    // Check if \usepackage{pkg} or \usepackage[...]{pkg} already exists
    const regex = new RegExp(`\\\\usepackage(\\[.*?\\])?\\{[^}]*\\b${pkg}\\b[^}]*\\}`);
    if (!regex.test(doc)) {
      const opts = options[pkg] || '';
      addedPackages.push(`\\usepackage${opts}{${pkg}}`);
    }
  }

  // Check for preamble entries (like \newtheorem)
  if (Object.keys(preambleEntries).length > 0) {
    // Determine which preamble entry we need based on config
    const envMap = {
      'Théorème': 'theorem', 'Définition': 'definition',
      'Proposition': 'proposition', 'Lemme': 'lemma',
      'Corollaire': 'corollary', 'Remarque': 'remark',
    };
    const envKey = envMap[config.type];
    if (envKey && preambleEntries[envKey]) {
      // Check if \newtheorem{envKey} already exists
      const thmRegex = new RegExp(`\\\\newtheorem\\{${envKey}\\}`);
      if (!thmRegex.test(doc)) {
        addedPreamble.push(preambleEntries[envKey]);
      }
    }
  }

  // Insert missing packages + preamble into the document
  if (addedPackages.length > 0 || addedPreamble.length > 0) {
    const linesToAdd = [...addedPackages, ...addedPreamble].join('\n');
    insertPackagesInPreamble(linesToAdd);
  }
}

// =============================================
// CODE GENERATORS
// =============================================

function generateSnippetCode(id, cfg) {
  const generators = {
    // ---- TABLES ----
    'table-simple': (c) => {
      const cols = c.cols || 3;
      const rows = c.rows || 3;
      const colSpec = '|' + Array(cols).fill('c').join('|') + '|';
      const headerRow = Array.from({ length: cols }, (_, i) => `\\textbf{Col ${i + 1}}`).join(' & ');
      const dataRows = Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, col) => `Cellule ${r + 1}-${col + 1}`).join(' & ')
      ).join(' \\\\\n    \\hline\n    ');

      return `
\\begin{table}[htbp]
    \\centering
    \\caption{${c.caption || 'Mon tableau'}}
    \\label{${c.label || 'tab:montableau'}}
    \\begin{tabular}{${colSpec}}
    \\hline
    ${headerRow} \\\\
    \\hline
    ${dataRows} \\\\
    \\hline
    \\end{tabular}
\\end{table}`;
    },

    'table-colored': (c) => {
      const cols = c.cols || 3;
      const rows = c.rows || 4;
      const hex = c.headerColor || '#2d4a7a';
      const altHex = c.altColor || '#e8f0fe';

      // Convert hex to RGB
      const hR = parseInt(hex.slice(1, 3), 16);
      const hG = parseInt(hex.slice(3, 5), 16);
      const hB = parseInt(hex.slice(5, 7), 16);
      const aR = parseInt(altHex.slice(1, 3), 16);
      const aG = parseInt(altHex.slice(3, 5), 16);
      const aB = parseInt(altHex.slice(5, 7), 16);

      const colSpec = Array(cols).fill('c').join('|');
      const headerRow = Array.from({ length: cols }, (_, i) => `\\textbf{\\textcolor{white}{Col ${i + 1}}}`).join(' & ');
      const dataRows = Array.from({ length: rows }, (_, r) => {
        const rowColor = r % 2 === 1 ? `\\rowcolor{altrow}` : '';
        const cells = Array.from({ length: cols }, (_, col) => `Donnée ${r + 1}-${col + 1}`).join(' & ');
        return `    ${rowColor}${cells} \\\\`;
      }).join('\n');

      return `
\\definecolor{headercolor}{RGB}{${hR},${hG},${hB}}
\\definecolor{altrow}{RGB}{${aR},${aG},${aB}}

\\begin{table}[htbp]
    \\centering
    \\caption{${c.caption || 'Mon tableau coloré'}}
    \\label{${c.label || 'tab:colore'}}
    \\begin{tabular}{${colSpec}}
    \\hline
    \\rowcolor{headercolor}
    ${headerRow} \\\\
    \\hline
${dataRows}
    \\hline
    \\end{tabular}
\\end{table}`;
    },

    'table-booktabs': (c) => {
      const cols = c.cols || 4;
      const rows = c.rows || 3;
      const colSpec = Array(cols).fill('c').join(' ');
      const headerRow = Array.from({ length: cols }, (_, i) => `\\textbf{Colonne ${i + 1}}`).join(' & ');
      const dataRows = Array.from({ length: rows }, (_, r) =>
        '    ' + Array.from({ length: cols }, (_, col) => `${(Math.random() * 100).toFixed(1)}`).join(' & ')
      ).join(' \\\\\n');

      return `
\\begin{table}[htbp]
    \\centering
    \\caption{${c.caption || 'Résultats expérimentaux'}}
    \\label{${c.label || 'tab:resultats'}}
    \\begin{tabular}{${colSpec}}
    \\toprule
    ${headerRow} \\\\
    \\midrule
${dataRows} \\\\
    \\bottomrule
    \\end{tabular}
\\end{table}`;
    },

    // ---- EQUATIONS ----
    'eq-simple': (c) => {
      const env = c.numbered === 'Oui' ? 'equation' : 'equation*';
      const label = c.numbered === 'Oui' ? `\n    \\label{${c.label || 'eq:equation1'}}` : '';
      return `
\\begin{${env}}${label}
    E = mc^2
\\end{${env}}`;
    },

    'eq-fraction': (c) => {
      return `$\\frac{${c.numerator || 'a + b'}}{${c.denominator || 'c + d'}}$`;
    },

    'eq-matrix': (c) => {
      const rows = c.rows || 3;
      const cols = c.cols || 3;
      const delimMap = {
        'Parenthèses ()': 'pmatrix',
        'Crochets []': 'bmatrix',
        'Accolades {}': 'Bmatrix',
        'Barres ||': 'vmatrix',
        'Aucun': 'matrix',
      };
      const env = delimMap[c.delimiter] || 'pmatrix';
      const matrixRows = Array.from({ length: rows }, (_, r) =>
        '    ' + Array.from({ length: cols }, (_, col) => `a_{${r + 1}${col + 1}}`).join(' & ')
      ).join(' \\\\\n');

      return `
\\[
\\begin{${env}}
${matrixRows}
\\end{${env}}
\\]`;
    },

    'eq-system': (c) => {
      const count = c.count || 3;
      const env = c.numbered === 'Oui' ? 'align' : 'align*';
      const eqs = Array.from({ length: count }, (_, i) => {
        const letter = String.fromCharCode(97 + i); // a, b, c...
        return `    ${letter}x + ${letter}y &= ${i + 1}`;
      }).join(' \\\\\n');

      return `
\\begin{${env}}
${eqs}
\\end{${env}}`;
    },

    'eq-integral': (c) => {
      const typeMap = {
        'Définie': '\\int',
        'Indéfinie': '\\int',
        'Double': '\\iint',
        'Triple': '\\iiint',
      };
      const intCmd = typeMap[c.type] || '\\int';
      const bounds = c.type === 'Indéfinie' ? '' : `_{${c.lower || '0'}}^{${c.upper || '\\infty'}}`;

      return `
\\[
${intCmd}${bounds} ${c.integrand || 'f(x)'} \\, \\mathrm{d}${c.variable || 'x'}
\\]`;
    },

    'eq-sum': (c) => {
      const cmd = c.type === 'Produit (Π)' ? '\\prod' : '\\sum';
      return `
\\[
${cmd}_{${c.lower || 'i=1'}}^{${c.upper || 'n'}} ${c.expression || 'a_i'}
\\]`;
    },

    // ---- FIGURES ----
    'fig-simple': (c) => {
      const posMap = {
        'h (ici)': 'h', 't (haut)': 't', 'b (bas)': 'b',
        'H (forcé ici)': 'H', 'htbp (auto)': 'htbp',
      };
      const pos = posMap[c.position] || 'htbp';
      let imgCode = `\\includegraphics[width=${c.width || '0.7\\textwidth'}]{${c.path || 'image.png'}}`;
      
      if (c.border && c.border !== 'Aucune') {
        const thickness = c.border === 'Épaisse' ? '2pt' : '0.5pt';
        imgCode = `\\setlength{\\fboxsep}{0pt}\\setlength{\\fboxrule}{${thickness}}\\fbox{${imgCode}}`;
      }

      return `
\\begin{figure}[${pos}]
    \\centering
    ${imgCode}
    \\caption{${c.caption || 'Description de la figure'}}
    \\label{${c.label || 'fig:mafigure'}}
\\end{figure}`;
    },

    'fig-subfigures': (c) => {
      const count = c.count || 2;
      const subWidth = (0.9 / count).toFixed(2);
      const subs = Array.from({ length: count }, (_, i) => `
    \\begin{subfigure}[b]{${subWidth}\\textwidth}
        \\centering
        \\includegraphics[width=\\textwidth]{image${i + 1}.png}
        \\caption{Sous-figure ${i + 1}}
        \\label{fig:sub${i + 1}}
    \\end{subfigure}
    \\hfill`).join('\n');

      return `
\\begin{figure}[htbp]
    \\centering${subs}
    \\caption{${c.caption || 'Comparaison des résultats'}}
    \\label{${c.label || 'fig:subfigures'}}
\\end{figure}`;
    },

    'fig-wrap': (c) => {
      const side = c.side?.charAt(0) || 'r';
      return `
\\begin{wrapfigure}{${side}}{${c.width || '0.4\\textwidth'}}
    \\centering
    \\includegraphics[width=${c.width || '0.4\\textwidth'}]{${c.path || 'image.png'}}
    \\caption{${c.caption || 'Figure flottante'}}
\\end{wrapfigure}`;
    },

    // ---- LISTS ----
    'list-itemize': (c) => {
      const items = c.items || 3;
      const nested = c.nested === 'Oui (2 niveaux)';
      let content = Array.from({ length: items }, (_, i) => {
        let item = `    \\item Item ${i + 1}`;
        if (nested && i === 0) {
          item += `\n    \\begin{itemize}\n        \\item Sous-item 1\n        \\item Sous-item 2\n    \\end{itemize}`;
        }
        return item;
      }).join('\n');

      return `
\\begin{itemize}
${content}
\\end{itemize}`;
    },

    'list-enumerate': (c) => {
      const items = c.items || 3;
      const styleMap = {
        '1, 2, 3...': '',
        'a, b, c...': '[label=\\alph*)]',
        'i, ii, iii...': '[label=\\roman*)]',
        'I, II, III...': '[label=\\Roman*)]',
      };
      const style = styleMap[c.style] || '';
      const content = Array.from({ length: items }, (_, i) =>
        `    \\item Élément ${i + 1}`
      ).join('\n');

      return `
\\begin{enumerate}${style}
${content}
\\end{enumerate}`;
    },

    'list-description': (c) => {
      const items = c.items || 3;
      const content = Array.from({ length: items }, (_, i) =>
        `    \\item[Terme ${i + 1}] Description du terme ${i + 1}.`
      ).join('\n');

      return `
\\begin{description}
${content}
\\end{description}`;
    },

    // ---- STRUCTURE ----
    'struct-section': (c) => {
      const level = c.level || 'section';
      return `
\\${level}{${c.title || 'Titre de la section'}}
\\label{${c.label || 'sec:masection'}}

`;
    },

    'struct-toc': (c) => {
      const depthMap = {
        '1 (sections)': 1,
        '2 (sous-sections)': 2,
        '3 (sous-sous-sections)': 3,
      };
      const depth = depthMap[c.depth] || 2;
      return `
\\setcounter{tocdepth}{${depth}}
\\tableofcontents
\\newpage`;
    },

    'struct-titlepage': (c) => {
      let page = `
\\begin{titlepage}
    \\centering
    \\vspace*{2cm}`;

      if (c.logo) {
        page += `\n    \\includegraphics[width=0.3\\textwidth]{${c.logo}}\\\\[1cm]`;
      }

      page += `
    {\\Huge\\bfseries ${c.title || 'Mon Rapport'} \\\\[0.4cm]}`;

      if (c.subtitle) {
        page += `\n    {\\Large\\itshape ${c.subtitle} \\\\[1cm]}`;
      }

      page += `\n    \\vspace{1cm}
    {\\Large ${c.author || 'Auteur'} \\\\[0.5cm]}`;

      if (c.institution) {
        page += `\n    {\\large ${c.institution} \\\\[0.5cm]}`;
      }

      page += `
    \\vfill
    {\\large ${c.date || '\\today'}}
\\end{titlepage}`;

      return page;
    },

    'struct-document': (c) => {
      const langPkg = {
        'french': '\\usepackage[french]{babel}',
        'english': '\\usepackage[english]{babel}',
        'german': '\\usepackage[german]{babel}',
        'spanish': '\\usepackage[spanish]{babel}',
      };
      return `\\documentclass[${c.fontsize || '12pt'},${c.paper || 'a4paper'}]{${c.class || 'article'}}

% === Encodage et langue ===
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
${langPkg[c.lang] || langPkg['french']}

% === Packages courants ===
\\usepackage[margin=2.5cm]{geometry}
\\usepackage{graphicx}
\\usepackage{amsmath, amssymb}
\\usepackage{hyperref}
\\usepackage{xcolor}
\\usepackage{booktabs}
\\usepackage{fancyhdr}
\\usepackage{enumitem}
\\usepackage{siunitx}

\\title{Mon Document}
\\author{Auteur}
\\date{\\today}

\\begin{document}

\\maketitle
\\tableofcontents
\\newpage

\\section{Introduction}

Contenu ici...

\\end{document}`;
    },

    // ---- LAYOUT ----
    'layout-header': (c) => {
      return `
\\pagestyle{fancy}
\\fancyhf{}
\\fancyhead[L]{${c.leftHead || '\\textit{Mon Document}'}}
\\fancyhead[R]{${c.rightHead || '\\thepage'}}
\\fancyfoot[L]{${c.leftFoot || ''}}
\\fancyfoot[C]{${c.centerFoot || '\\thepage'}}
\\fancyfoot[R]{${c.rightFoot || ''}}
\\renewcommand{\\headrulewidth}{0.4pt}
\\renewcommand{\\footrulewidth}{0.4pt}`;
    },

    'layout-margins': (c) => {
      return `\\usepackage[top=${c.top || '2.5'}cm, bottom=${c.bottom || '2.5'}cm, left=${c.left || '2.5'}cm, right=${c.right || '2.5'}cm]{geometry}`;
    },

    'layout-columns': (c) => {
      if (c.type === 'Section entière') {
        return `\\twocolumn`;
      }
      return `
\\begin{multicols}{2}
Texte première colonne...

\\columnbreak

Texte deuxième colonne...
\\end{multicols}`;
    },

    'layout-pagebreak': (c) => {
      return `\n${c.type || '\\newpage'}\n`;
    },

    'layout-text-format': (c) => {
      let text = c.text || 'Votre texte ici';
      const fontSizeMap = {
        'Petit': '\\small',
        'Normal': '',
        'Moyen': '\\large',
        'Grand': '\\Large',
        'Très grand': '\\huge',
      };
      const fontSize = fontSizeMap[c.fontsize || 'Normal'];
      const isBold = c.bold === 'Oui';
      const isItalic = c.italic === 'Oui';
      const isUnderline = c.underline === 'Oui';
      const highlightColor = c.highlight !== 'Non' ? c.highlight : null;
      const textColor = c.color || '#000000';

      // Build text with transformations (avoid nesting hl and underline)
      // Apply highlight OR underline, not both (soul package limitation)
      if (highlightColor) {
        text = `\\hl{${text}}`;
      } else if (isUnderline) {
        text = `\\underline{${text}}`;
      }

      // Apply text color
      if (textColor && textColor !== '#000000') {
        const r = parseInt(textColor.slice(1, 3), 16);
        const g = parseInt(textColor.slice(3, 5), 16);
        const b = parseInt(textColor.slice(5, 7), 16);
        text = `\\textcolor[RGB]{${r},${g},${b}}{${text}}`;
      }

      // Apply italic
      if (isItalic) {
        text = `\\textit{${text}}`;
      }

      // Apply bold
      if (isBold) {
        text = `\\textbf{${text}}`;
      }

      // Apply font size (wrapper)
      if (fontSize) {
        text = `{${fontSize} ${text}}`;
      }

      return text;
    },

    // ---- REFERENCES ----
    'ref-cite': (c) => {
      const typeMap = {
        '\\cite{}': `\\cite{${c.key || 'author2024'}}`,
        '\\textcite{}': `\\textcite{${c.key || 'author2024'}}`,
        '\\parencite{}': `\\parencite{${c.key || 'author2024'}}`,
        '\\footcite{}': `\\footcite{${c.key || 'author2024'}}`,
      };
      return typeMap[c.type] || `\\cite{${c.key || 'author2024'}}`;
    },

    'ref-label': (c) => {
      const prefixMap = {
        'Figure': 'fig',
        'Tableau': 'tab',
        'Équation': 'eq',
        'Section': 'sec',
      };
      const prefix = prefixMap[c.type] || 'fig';
      return `\\label{${prefix}:${c.name || 'monlabel'}} % à placer dans l'élément
% Pour référencer : voir ${c.type} \\ref{${prefix}:${c.name || 'monlabel'}}`;
    },

    'ref-bibliography': (c) => {
      return `
\\bibliographystyle{${c.style || 'plain'}}
\\bibliography{${c.file || 'references'}}`;
    },

    'ref-footnote': (c) => {
      return `\\footnote{${c.text || 'Texte de la note de bas de page.'}}`;
    },

    // ---- SCIENCE ----
    'sci-unit': (c) => {
      if (c.inline === 'Inline') {
        return `\\SI{${c.value || '9.81'}}{${c.unit || 'm/s^2'}}`;
      }
      return `
\\[
\\SI{${c.value || '9.81'}}{${c.unit || 'm/s^2'}}
\\]`;
    },

    'sci-code': (c) => {
      return `
\\begin{lstlisting}[language=${c.language || 'Python'}, caption={${c.caption || 'Mon code'}}, label={${c.label || 'lst:moncode'}}, basicstyle=\\ttfamily\\small, frame=single, numbers=left, breaklines=true]
% Votre code ici
def hello():
    print("Hello World!")
\\end{lstlisting}`;
    },

    'sci-theorem': (c) => {
      const envMap = {
        'Théorème': 'theorem',
        'Définition': 'definition',
        'Proposition': 'proposition',
        'Lemme': 'lemma',
        'Corollaire': 'corollary',
        'Remarque': 'remark',
        'Preuve': 'proof',
      };
      const env = envMap[c.type] || 'theorem';
      const titleStr = c.title ? `[${c.title}]` : '';

      if (env === 'proof') {
        return `
\\begin{proof}
Contenu de la preuve...
\\end{proof}`;
      }

      return `
\\begin{${env}}${titleStr}
Contenu du ${c.type.toLowerCase()}...
\\end{${env}}`;
    },

    'sci-algorithm': (c) => {
      return `
\\begin{algorithm}[H]
\\SetAlgoLined
\\KwIn{Données d'entrée}
\\KwOut{Résultat}
\\BlankLine
initialiser les variables\\;
\\For{$i \\leftarrow 1$ \\KwTo $n$}{
    traiter l'élément $i$\\;
    \\If{condition}{
        action\\;
    }
}
\\Return résultat\\;
\\caption{${c.caption || 'Mon algorithme'}}
\\label{${c.label || 'alg:monalgo'}}
\\end{algorithm}`;
    },

    // ---- TIKZ ----
    'tikz-axes': (c) => {
      const grid = c.grid === 'Oui' ? `\n    \\draw[gray!30, very thin] (${c.xmin},${c.ymin}) grid (${c.xmax},${c.ymax});` : '';
      return `
\\begin{tikzpicture}${grid}
    \\draw[->] (${c.xmin},0) -- (${c.xmax},0) node[right] {$x$};
    \\draw[->] (0,${c.ymin}) -- (0,${c.ymax}) node[above] {$y$};
    \\foreach \\x in {${c.xmin},...,${c.xmax}} \\draw (\\x,0.1) -- (\\x,-0.1) node[below] {\\x};
    \\foreach \\y in {${c.ymin},...,${c.ymax}} \\draw (0.1,\\y) -- (-0.1,\\y) node[left] {\\y};
\\end{tikzpicture}`;
    },

    'tikz-circle': (c) => {
      return `
\\begin{tikzpicture}
    \\draw[${c.color || 'blue'}, thick] (0,0) circle (${c.radius || 2});
    \\fill (0,0) circle (1.5pt) node[below right] {$${c.label || 'O'}$};
    \\draw[${c.color || 'blue'}, dashed] (0,0) -- (${c.radius || 2},0) node[midway, above] {$r=${c.radius || 2}$};
\\end{tikzpicture}`;
    },

    'tikz-block': (c) => {
      const n = c.blocks || 3;
      const horiz = c.direction === 'Horizontal';
      const blocks = Array.from({length: n}, (_, i) => {
        const x = horiz ? i * 4 : 0;
        const y = horiz ? 0 : -i * 2;
        return `    \\node[draw, rectangle, minimum width=2.5cm, minimum height=1cm, fill=blue!10] (b${i}) at (${x},${y}) {Bloc ${i+1}};`;
      }).join('\n');
      const arrows = Array.from({length: n-1}, (_, i) =>
        `    \\draw[->, thick] (b${i}) -- (b${i+1});`
      ).join('\n');
      return `
\\begin{tikzpicture}[node distance=2cm]
${blocks}
${arrows}
\\end{tikzpicture}`;
    },

    'tikz-arrow': (c) => {
      return `
\\begin{tikzpicture}
    \\draw[->, ${c.color || 'red'}, very thick] (0,0) -- (${c.length || 3},0) node[midway, above] {${c.text || 'Force $\\vec{F}$'}};
\\end{tikzpicture}`;
    },

    'tikz-graph': (c) => {
      let code = `
\\begin{figure}[htbp]
    \\centering
    \\begin{tikzpicture}
    \\begin{axis}[
        axis lines=middle,
        xlabel=$x$, ylabel=$y$,
        xmin=${c.xmin || -3}, xmax=${c.xmax || 3},
        grid=major,
        width=10cm, height=7cm,
    ]
    \\addplot[${c.color || 'blue'}, thick, smooth, domain=${c.xmin || -3}:${c.xmax || 3}, samples=100] {${c.function || 'x^2'}};
    \\end{axis}
    \\end{tikzpicture}`;
      if (c.caption) code += `\n    \\caption{${c.caption}}`;
      code += `\n\\end{figure}`;
      return code;
    },

    // ---- DIVERS ----
    'div-lorem': (c) => {
      return `\\lipsum[1-${c.paragraphs || 1}]`;
    },

    'div-hrule': (c) => {
      const styles = {
        'Simple': '\\noindent\\rule{\\textwidth}{0.4pt}',
        'Double': '\\noindent\\rule{\\textwidth}{0.4pt}\n\\vspace{2pt}\n\\noindent\\rule{\\textwidth}{0.4pt}',
        'Épais': '\\noindent\\rule{\\textwidth}{1.5pt}',
        'Pointillé': '\\noindent\\dotfill',
      };
      return styles[c.style] || styles['Simple'];
    },

    'div-colorbox': (c) => {
      return `
\\begin{tcolorbox}[colback=${c.color || 'blue'}!5!white, colframe=${c.color || 'blue'}!75!black, title={${c.title || 'Note importante'}}]
Contenu de l'encadré...
\\end{tcolorbox}`;
    },

    'div-marginnote': (c) => {
      const side = c.side === 'Gauche' ? '\\reversemarginpar' : '';
      return `${side}\\marginnote{${c.text || 'À retenir !'}}`;
    },

    'div-abstract': () => {
      return `
\\begin{abstract}
Résumé du document...
\\end{abstract}`;
    },

    'div-appendix': (c) => {
      return `
\\appendix
\\section{${c.title || 'Données complémentaires'}}
Contenu de l'annexe...`;
    },
  };

  const generator = generators[id];
  if (generator) {
    return generator(cfg).trimStart();
  }

  return `% Snippet "${id}" non trouvé`;
}
