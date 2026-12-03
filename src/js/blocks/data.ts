// Bibliothèque de blocs, reprise telle quelle de RR LaTeX Studio (snippets.json).
export interface SnippetConfig { key: string; label: string; type: 'text' | 'number' | 'select' | 'color' | 'checkbox' | 'textarea'; default?: any; min?: number; max?: number; options?: (string | { value: string; label: string })[] }
export interface Snippet { id: string; name: string; description: string; requires?: string[]; requiresOptions?: Record<string, string>; preamble?: Record<string, string>; config: SnippetConfig[] }
export interface SnippetCategory { category: string; icon: string; name: string; items: Snippet[] }

export const CATEGORIES: SnippetCategory[] = [
  {
    "category": "tables",
    "icon": "📊",
    "name": "Tableaux",
    "items": [
      {
        "id": "table-paste",
        "name": "Tableau depuis Excel",
        "description": "Colle des cellules d’Excel ou Numbers : tableau propre",
        "requires": [
          "booktabs"
        ],
        "config": [
          {
            "key": "data",
            "label": "Données (colle tes cellules)",
            "type": "textarea",
            "default": "Essai\tHauteur (m)\tPériode (s)\nA\t0,52\t1,8\nB\t1,10\t2,6\nC\t1,95\t3,4"
          },
          {
            "key": "header",
            "label": "1re ligne = en-têtes",
            "type": "select",
            "options": [
              "Oui",
              "Non"
            ],
            "default": "Oui"
          },
          {
            "key": "caption",
            "label": "Légende",
            "type": "text",
            "default": "Résultats des essais"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "tab:essais"
          }
        ]
      },
      {
        "id": "table-simple",
        "name": "Tableau simple",
        "description": "Tableau avec bordures classiques",
        "requires": [],
        "config": [
          {
            "key": "rows",
            "label": "Lignes",
            "type": "number",
            "default": 3,
            "min": 1,
            "max": 20
          },
          {
            "key": "cols",
            "label": "Colonnes",
            "type": "number",
            "default": 3,
            "min": 1,
            "max": 10
          },
          {
            "key": "caption",
            "label": "Légende",
            "type": "text",
            "default": "Mon tableau"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "tab:montableau"
          }
        ]
      },
      {
        "id": "table-colored",
        "name": "Tableau coloré",
        "description": "Avec en-tête coloré et alternance de lignes",
        "requires": [
          "xcolor",
          "colortbl"
        ],
        "config": [
          {
            "key": "rows",
            "label": "Lignes de données",
            "type": "number",
            "default": 4,
            "min": 1,
            "max": 20
          },
          {
            "key": "cols",
            "label": "Colonnes",
            "type": "number",
            "default": 3,
            "min": 2,
            "max": 10
          },
          {
            "key": "headerColor",
            "label": "Couleur en-tête",
            "type": "color",
            "default": "#2d4a7a"
          },
          {
            "key": "altColor",
            "label": "Couleur alternée",
            "type": "color",
            "default": "#e8f0fe"
          },
          {
            "key": "caption",
            "label": "Légende",
            "type": "text",
            "default": "Mon tableau coloré"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "tab:colore"
          }
        ]
      },
      {
        "id": "table-booktabs",
        "name": "Tableau scientifique",
        "description": "Style booktabs — propre et professionnel",
        "requires": [
          "booktabs"
        ],
        "config": [
          {
            "key": "rows",
            "label": "Lignes de données",
            "type": "number",
            "default": 3,
            "min": 1,
            "max": 20
          },
          {
            "key": "cols",
            "label": "Colonnes",
            "type": "number",
            "default": 4,
            "min": 2,
            "max": 10
          },
          {
            "key": "caption",
            "label": "Légende",
            "type": "text",
            "default": "Résultats expérimentaux"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "tab:resultats"
          }
        ]
      }
    ]
  },
  {
    "category": "equations",
    "icon": "📐",
    "name": "Équations",
    "items": [
      {
        "id": "eq-simple",
        "name": "Équation simple",
        "description": "Équation numérotée ou non",
        "requires": [
          "amsmath"
        ],
        "config": [
          {
            "key": "numbered",
            "label": "Numérotée",
            "type": "select",
            "options": [
              "Oui",
              "Non"
            ],
            "default": "Oui"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "eq:equation1"
          }
        ]
      },
      {
        "id": "eq-matrix",
        "name": "Matrice",
        "description": "Matrice configurable",
        "requires": [
          "amsmath"
        ],
        "config": [
          {
            "key": "rows",
            "label": "Lignes",
            "type": "number",
            "default": 3,
            "min": 1,
            "max": 10
          },
          {
            "key": "cols",
            "label": "Colonnes",
            "type": "number",
            "default": 3,
            "min": 1,
            "max": 10
          },
          {
            "key": "delimiter",
            "label": "Délimiteur",
            "type": "select",
            "options": [
              "Parenthèses ()",
              "Crochets []",
              "Accolades {}",
              "Barres ||",
              "Aucun"
            ],
            "default": "Parenthèses ()"
          }
        ]
      },
      {
        "id": "eq-system",
        "name": "Système d'équations",
        "description": "Plusieurs équations alignées",
        "requires": [
          "amsmath"
        ],
        "config": [
          {
            "key": "count",
            "label": "Nombre d'équations",
            "type": "number",
            "default": 3,
            "min": 2,
            "max": 8
          },
          {
            "key": "numbered",
            "label": "Numéroté",
            "type": "select",
            "options": [
              "Oui",
              "Non"
            ],
            "default": "Non"
          }
        ]
      },
      {
        "id": "eq-common",
        "name": "Équation type",
        "description": "Intégrale, somme, produit, limite, dérivée, équation différentielle",
        "requires": [
          "amsmath"
        ],
        "config": [
          {
            "key": "type",
            "label": "Type",
            "type": "select",
            "options": [
              "Intégrale",
              "Somme",
              "Produit",
              "Limite",
              "Dérivée",
              "Dérivée partielle",
              "Équation différentielle"
            ],
            "default": "Intégrale"
          },
          {
            "key": "numbered",
            "label": "Numérotée",
            "type": "select",
            "options": [
              "Non",
              "Oui"
            ],
            "default": "Non"
          },
          {
            "key": "label",
            "label": "Label (si numérotée)",
            "type": "text",
            "default": "eq:equation"
          }
        ]
      }
    ]
  },
  {
    "category": "figures",
    "icon": "🖼️",
    "name": "Figures",
    "items": [
      {
        "id": "fig-simple",
        "name": "Figure simple",
        "description": "Image avec légende et label",
        "requires": [
          "graphicx"
        ],
        "config": [
          {
            "key": "path",
            "label": "Chemin de l'image",
            "type": "text",
            "default": "example-image-a"
          },
          {
            "key": "width",
            "label": "Largeur",
            "type": "select",
            "options": [
              "0.3\\textwidth",
              "0.5\\textwidth",
              "0.7\\textwidth",
              "0.9\\textwidth",
              "\\textwidth"
            ],
            "default": "0.7\\textwidth"
          },
          {
            "key": "border",
            "label": "Bordure",
            "type": "select",
            "options": [
              "Aucune",
              "Mince",
              "Épaisse"
            ],
            "default": "Aucune"
          },
          {
            "key": "borderColor",
            "label": "Couleur bordure",
            "type": "color",
            "default": "#000000"
          },
          {
            "key": "backgroundColor",
            "label": "Couleur fond",
            "type": "color",
            "default": "#FFFFFF"
          },
          {
            "key": "caption",
            "label": "Légende",
            "type": "text",
            "default": "Description de la figure"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "fig:mafigure"
          },
          {
            "key": "position",
            "label": "Position",
            "type": "select",
            "options": [
              "h (ici)",
              "t (haut)",
              "b (bas)",
              "H (forcé ici)",
              "htbp (auto)"
            ],
            "default": "htbp (auto)"
          }
        ]
      },
      {
        "id": "fig-subfigures",
        "name": "Sous-figures",
        "description": "Plusieurs images côte à côte ou empilées",
        "requires": [
          "graphicx",
          "subcaption"
        ],
        "config": [
          {
            "key": "count",
            "label": "Nombre de sous-figures",
            "type": "number",
            "default": 2,
            "min": 2,
            "max": 4
          },
          {
            "key": "layout",
            "label": "Disposition",
            "type": "select",
            "options": [
              "Ligne (horizontale)",
              "Colonne (verticale)"
            ],
            "default": "Ligne (horizontale)"
          },
          {
            "key": "caption",
            "label": "Légende globale",
            "type": "text",
            "default": "Comparaison des résultats"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "fig:subfigures"
          }
        ]
      },
      {
        "id": "fig-wrap",
        "name": "Figure flottante",
        "description": "Image entourée de texte (wrapfigure)",
        "requires": [
          "graphicx",
          "wrapfig"
        ],
        "config": [
          {
            "key": "path",
            "label": "Chemin de l'image",
            "type": "text",
            "default": "example-image-a"
          },
          {
            "key": "side",
            "label": "Position",
            "type": "select",
            "options": [
              "r (droite)",
              "l (gauche)"
            ],
            "default": "r (droite)"
          },
          {
            "key": "width",
            "label": "Largeur",
            "type": "select",
            "options": [
              "0.25\\textwidth",
              "0.3\\textwidth",
              "0.4\\textwidth",
              "0.5\\textwidth"
            ],
            "default": "0.4\\textwidth"
          },
          {
            "key": "caption",
            "label": "Légende",
            "type": "text",
            "default": "Figure flottante"
          }
        ]
      }
    ]
  },
  {
    "category": "lists",
    "icon": "📝",
    "name": "Listes",
    "items": [
      {
        "id": "list-itemize",
        "name": "Liste à puces",
        "description": "Liste non-ordonnée (itemize)",
        "requires": [],
        "config": [
          {
            "key": "items",
            "label": "Nombre d'items",
            "type": "number",
            "default": 3,
            "min": 1,
            "max": 15
          },
          {
            "key": "nested",
            "label": "Imbriqué",
            "type": "select",
            "options": [
              "Non",
              "Oui (2 niveaux)"
            ],
            "default": "Non"
          }
        ]
      },
      {
        "id": "list-enumerate",
        "name": "Liste numérotée",
        "description": "Liste ordonnée (enumerate)",
        "requires": [
          "enumitem"
        ],
        "config": [
          {
            "key": "items",
            "label": "Nombre d'items",
            "type": "number",
            "default": 3,
            "min": 1,
            "max": 15
          },
          {
            "key": "style",
            "label": "Style",
            "type": "select",
            "options": [
              "1, 2, 3...",
              "a, b, c...",
              "i, ii, iii...",
              "I, II, III..."
            ],
            "default": "1, 2, 3..."
          }
        ]
      },
      {
        "id": "list-description",
        "name": "Liste de description",
        "description": "Termes et définitions",
        "requires": [],
        "config": [
          {
            "key": "items",
            "label": "Nombre d'items",
            "type": "number",
            "default": 3,
            "min": 1,
            "max": 15
          }
        ]
      }
    ]
  },
  {
    "category": "structure",
    "icon": "📑",
    "name": "Structure",
    "items": [
      {
        "id": "struct-section",
        "name": "Section / Sous-section",
        "description": "Titre de section avec label",
        "requires": [],
        "config": [
          {
            "key": "level",
            "label": "Niveau",
            "type": "select",
            "options": [
              "chapter",
              "section",
              "subsection",
              "subsubsection",
              "paragraph"
            ],
            "default": "section"
          },
          {
            "key": "title",
            "label": "Titre",
            "type": "text",
            "default": "Titre de la section"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "sec:masection"
          }
        ]
      },
      {
        "id": "struct-toc",
        "name": "Table des matières",
        "description": "Sommaire automatique",
        "requires": [],
        "config": [
          {
            "key": "depth",
            "label": "Profondeur",
            "type": "select",
            "options": [
              "1 (sections)",
              "2 (sous-sections)",
              "3 (sous-sous-sections)"
            ],
            "default": "2 (sous-sections)"
          }
        ]
      },
      {
        "id": "struct-titlepage",
        "name": "Page de garde",
        "description": "Page de titre complète",
        "requires": [
          "graphicx"
        ],
        "config": [
          {
            "key": "title",
            "label": "Titre",
            "type": "text",
            "default": "Mon Rapport"
          },
          {
            "key": "subtitle",
            "label": "Sous-titre",
            "type": "text",
            "default": ""
          },
          {
            "key": "author",
            "label": "Auteur",
            "type": "text",
            "default": "Auteur"
          },
          {
            "key": "institution",
            "label": "Institution",
            "type": "text",
            "default": ""
          },
          {
            "key": "date",
            "label": "Date",
            "type": "text",
            "default": "\\today"
          },
          {
            "key": "logo",
            "label": "Logo (chemin)",
            "type": "text",
            "default": ""
          }
        ]
      },
      {
        "id": "struct-appendix",
        "name": "Annexes",
        "description": "Début de section annexes",
        "requires": [],
        "config": [
          {
            "key": "title",
            "label": "Titre première annexe",
            "type": "text",
            "default": "Données complémentaires"
          }
        ]
      }
    ]
  },
  {
    "category": "layout",
    "icon": "📄",
    "name": "Mise en page",
    "items": [
      {
        "id": "layout-header",
        "name": "En-têtes / Pieds de page",
        "description": "Configuration avec fancyhdr",
        "requires": [
          "fancyhdr"
        ],
        "config": [
          {
            "key": "leftHead",
            "label": "En-tête gauche",
            "type": "text",
            "default": "\\textit{Mon Document}"
          },
          {
            "key": "rightHead",
            "label": "En-tête droit",
            "type": "text",
            "default": "\\thepage"
          },
          {
            "key": "leftFoot",
            "label": "Pied gauche",
            "type": "text",
            "default": ""
          },
          {
            "key": "centerFoot",
            "label": "Pied centre",
            "type": "text",
            "default": "\\thepage"
          },
          {
            "key": "rightFoot",
            "label": "Pied droit",
            "type": "text",
            "default": ""
          }
        ]
      },
      {
        "id": "layout-margins",
        "name": "Marges",
        "description": "Modifier les marges du document",
        "requires": [
          "geometry"
        ],
        "config": [
          {
            "key": "top",
            "label": "Haut (cm)",
            "type": "text",
            "default": "2.5"
          },
          {
            "key": "bottom",
            "label": "Bas (cm)",
            "type": "text",
            "default": "2.5"
          },
          {
            "key": "left",
            "label": "Gauche (cm)",
            "type": "text",
            "default": "2.5"
          },
          {
            "key": "right",
            "label": "Droite (cm)",
            "type": "text",
            "default": "2.5"
          }
        ]
      },
      {
        "id": "layout-columns",
        "name": "Deux colonnes",
        "description": "Texte sur deux colonnes",
        "requires": [
          "multicol"
        ],
        "config": [
          {
            "key": "type",
            "label": "Type",
            "type": "select",
            "options": [
              "Section entière",
              "Bloc seulement"
            ],
            "default": "Bloc seulement"
          }
        ]
      }
    ]
  },
  {
    "category": "science",
    "icon": "🧪",
    "name": "Scientifique",
    "items": [
      {
        "id": "sci-unit",
        "name": "Valeur avec unité",
        "description": "Nombre, incertitude et unité bien espacés (9,81 ± 0,02 m/s²)",
        "requires": [
          "siunitx"
        ],
        "config": [
          {
            "key": "value",
            "label": "Valeur",
            "type": "text",
            "default": "9.81"
          },
          {
            "key": "uncertainty",
            "label": "Incertitude (facultatif)",
            "type": "text",
            "default": "0.02"
          },
          {
            "key": "unit",
            "label": "Unité",
            "type": "text",
            "default": "m/s^2"
          },
          {
            "key": "mode",
            "label": "Affichage",
            "type": "select",
            "options": [
              "Inline",
              "Display"
            ],
            "default": "Inline"
          }
        ]
      },
      {
        "id": "sci-code",
        "name": "Code source",
        "description": "Bloc de code avec coloration",
        "requires": [
          "listings"
        ],
        "config": [
          {
            "key": "language",
            "label": "Langage",
            "type": "select",
            "options": [
              "Python",
              "C",
              "C++",
              "Java",
              "JavaScript",
              "MATLAB",
              "R",
              "SQL",
              "LaTeX",
              "bash"
            ],
            "default": "Python"
          },
          {
            "key": "caption",
            "label": "Légende",
            "type": "text",
            "default": "Mon code"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "lst:moncode"
          }
        ]
      },
      {
        "id": "sci-theorem",
        "name": "Théorème / Définition",
        "description": "Environnement de théorème",
        "requires": [
          "amsthm",
          "amsmath"
        ],
        "preamble": {
          "theorem": "\\newtheorem{theorem}{Théorème}[section]",
          "definition": "\\newtheorem{definition}{Définition}[section]",
          "proposition": "\\newtheorem{proposition}{Proposition}[section]",
          "lemma": "\\newtheorem{lemma}{Lemme}[section]",
          "corollary": "\\newtheorem{corollary}{Corollaire}[section]",
          "remark": "\\newtheorem{remark}{Remarque}[section]"
        },
        "config": [
          {
            "key": "type",
            "label": "Type",
            "type": "select",
            "options": [
              "Théorème",
              "Définition",
              "Proposition",
              "Lemme",
              "Corollaire",
              "Remarque",
              "Preuve"
            ],
            "default": "Théorème"
          },
          {
            "key": "title",
            "label": "Titre (optionnel)",
            "type": "text",
            "default": ""
          }
        ]
      },
      {
        "id": "sci-algorithm",
        "name": "Algorithme",
        "description": "Pseudo-code structuré",
        "requires": [
          "algorithm2e"
        ],
        "requiresOptions": {
          "algorithm2e": "[ruled,vlined]"
        },
        "config": [
          {
            "key": "caption",
            "label": "Nom de l'algorithme",
            "type": "text",
            "default": "Mon algorithme"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "alg:monalgo"
          }
        ]
      },
      {
        "id": "sci-block-diagram",
        "name": "Schéma bloc",
        "description": "Diagramme fonctionnel (blocs + flèches)",
        "requires": [
          "tikz"
        ],
        "config": [
          {
            "key": "blocks",
            "label": "Nombre de blocs",
            "type": "number",
            "default": 3,
            "min": 2,
            "max": 6
          },
          {
            "key": "direction",
            "label": "Direction",
            "type": "select",
            "options": [
              "Horizontal",
              "Vertical"
            ],
            "default": "Horizontal"
          }
        ]
      },
      {
        "id": "sci-function-graph",
        "name": "Graphe de fonction",
        "description": "Courbe d'une fonction avec pgfplots",
        "requires": [
          "pgfplots"
        ],
        "config": [
          {
            "key": "function",
            "label": "Fonction f(x)",
            "type": "text",
            "default": "x^2"
          },
          {
            "key": "xmin",
            "label": "X min",
            "type": "text",
            "default": "-3"
          },
          {
            "key": "xmax",
            "label": "X max",
            "type": "text",
            "default": "3"
          },
          {
            "key": "color",
            "label": "Couleur",
            "type": "select",
            "options": [
              "blue",
              "red",
              "green",
              "orange",
              "violet"
            ],
            "default": "blue"
          },
          {
            "key": "caption",
            "label": "Légende",
            "type": "text",
            "default": ""
          }
        ]
      },
      {
        "id": "sci-data-plot",
        "name": "Graphique de mesures",
        "description": "Colle deux colonnes (x, y) : points et droite de régression",
        "requires": [
          "pgfplots",
          "pgfplotstable"
        ],
        "config": [
          {
            "key": "data",
            "label": "Mesures (x et y)",
            "type": "textarea",
            "default": "Tension (V)\tHauteur (m)\n0,5\t0,055\n1,6\t0,038\n3,0\t0,019\n4,2\t0,002"
          },
          {
            "key": "style",
            "label": "Style",
            "type": "select",
            "options": [
              "Points + droite de régression",
              "Points",
              "Points reliés"
            ],
            "default": "Points + droite de régression"
          },
          {
            "key": "xlabel",
            "label": "Axe x (vide = 1re ligne)",
            "type": "text",
            "default": ""
          },
          {
            "key": "ylabel",
            "label": "Axe y (vide = 1re ligne)",
            "type": "text",
            "default": ""
          },
          {
            "key": "caption",
            "label": "Légende",
            "type": "text",
            "default": "Courbe d’étalonnage"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "fig:etalonnage"
          }
        ]
      },
      {
        "id": "sci-circuit",
        "name": "Circuit électrique",
        "description": "Schéma RC, RLC, diviseur de tension, filtre (circuitikz)",
        "requires": [
          "circuitikz"
        ],
        "requiresOptions": {
          "circuitikz": "[european, siunitx]"
        },
        "config": [
          {
            "key": "type",
            "label": "Circuit",
            "type": "select",
            "options": [
              "RC série",
              "RLC série",
              "Diviseur de tension",
              "Filtre RC (passe-bas)"
            ],
            "default": "RC série"
          },
          {
            "key": "caption",
            "label": "Légende",
            "type": "text",
            "default": "Circuit RC série"
          },
          {
            "key": "label",
            "label": "Label (ref)",
            "type": "text",
            "default": "fig:circuit"
          }
        ]
      },
      {
        "id": "sci-chem",
        "name": "Formule chimique",
        "description": "Formules et réactions (2 H2 + O2 -> 2 H2O)",
        "requires": [
          "mhchem"
        ],
        "requiresOptions": {
          "mhchem": "[version=4]"
        },
        "config": [
          {
            "key": "formula",
            "label": "Formule ou réaction",
            "type": "text",
            "default": "2 H2 + O2 -> 2 H2O"
          },
          {
            "key": "mode",
            "label": "Affichage",
            "type": "select",
            "options": [
              "Inline",
              "Display"
            ],
            "default": "Display"
          }
        ]
      }
    ]
  },
  {
    "category": "divers",
    "icon": "🔧",
    "name": "Divers",
    "items": [
      {
        "id": "div-callout",
        "name": "Encadré « À retenir »",
        "description": "À retenir, Attention, Exemple ou Définition",
        "requires": [
          "tcolorbox"
        ],
        "config": [
          {
            "key": "type",
            "label": "Type",
            "type": "select",
            "options": [
              "À retenir",
              "Attention",
              "Exemple",
              "Définition"
            ],
            "default": "À retenir"
          },
          {
            "key": "title",
            "label": "Titre (vide = le type)",
            "type": "text",
            "default": ""
          },
          {
            "key": "content",
            "label": "Contenu",
            "type": "textarea",
            "default": "Texte à mettre en valeur."
          }
        ]
      },
      {
        "id": "ref-footnote",
        "name": "Note de bas de page",
        "description": "Ajouter une note de bas de page",
        "requires": [],
        "config": [
          {
            "key": "text",
            "label": "Texte de la note",
            "type": "text",
            "default": "Texte de la note de bas de page."
          }
        ]
      },
      {
        "id": "div-colorbox",
        "name": "Encadré coloré",
        "description": "Boîte colorée pour mettre en valeur du texte",
        "requires": [
          "tcolorbox"
        ],
        "config": [
          {
            "key": "title",
            "label": "Titre",
            "type": "text",
            "default": "Note importante"
          },
          {
            "key": "color",
            "label": "Couleur",
            "type": "select",
            "options": [
              "blue",
              "red",
              "green",
              "orange",
              "violet",
              "gray"
            ],
            "default": "blue"
          }
        ]
      },
      {
        "id": "div-marginnote",
        "name": "Note marginale",
        "description": "Note dans la marge du document",
        "requires": [
          "marginnote"
        ],
        "config": [
          {
            "key": "text",
            "label": "Texte de la note",
            "type": "text",
            "default": "À retenir !"
          },
          {
            "key": "side",
            "label": "Côté",
            "type": "select",
            "options": [
              "Gauche",
              "Droite"
            ],
            "default": "Droite"
          }
        ]
      },
      {
        "id": "div-abstract",
        "name": "Résumé (Abstract)",
        "description": "Bloc de résumé en début de document",
        "requires": [],
        "config": []
      }
    ]
  }
]
