export const TEMPLATES = [
  {
    id: 'rapport',
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
    name: 'Rapport scientifique',
    desc: 'Page de garde, table des matières, en-têtes, numérotation',
    content: `\\documentclass[11pt,a4paper]{article}

% =========================================================
% PACKAGES
% =========================================================
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[french,english]{babel}
\\usepackage{lmodern}
\\usepackage{geometry}
\\geometry{margin=2.5cm}
\\usepackage{setspace}
\\usepackage{graphicx}
\\usepackage{xcolor}
\\usepackage{hyperref}
\\usepackage{bookmark}
\\usepackage{titlesec}
\\usepackage{fancyhdr}
\\usepackage{amsmath,amssymb}
\\usepackage{booktabs}
\\usepackage{caption}
\\usepackage{subcaption}
\\usepackage{float}
\\usepackage{enumitem}
\\usepackage{csquotes}

% =========================================================
% BIBLIOGRAPHIE AUTOMATIQUE
% =========================================================
\\usepackage[backend=biber,style=alphabetic,sorting=nyt]{biblatex}
\\addbibresource{bibliographie.bib}
% =========================================================
% MISE EN PAGE
% =========================================================
\\onehalfspacing
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{0.6em}

\\pagestyle{fancy}
\\fancyhf{}
\\fancyhead[L]{Rapport scientifique / technique}
\\fancyhead[R]{\\thepage}

\\hypersetup{
    colorlinks=true,
    linkcolor=blue,
    citecolor=blue,
    urlcolor=blue,
    pdftitle={Titre personnalisé du rapport},
    pdfauthor={Nom Prénom}
}

% =========================================================
% INFORMATIONS A PERSONNALISER
% =========================================================
\\newcommand{\\univname}{Nom de l'université}
\\newcommand{\\schoolname}{Nom de l'école}
\\newcommand{\\reporttitle}{Titre personnalisé du rapport}
\\newcommand{\\reportsubtitle}{TP de XXX / Projet de XXX / Étude de XXX}
\\newcommand{\\authorname}{Nom Prénom}
\\newcommand{\\formation}{Formation / Année}
\\newcommand{\\teachername}{Nom de l'enseignant}
\\newcommand{\\dateofreport}{\\today}

% =========================================================
% DEBUT DU DOCUMENT
% =========================================================
\\begin{document}

% =========================================================
% PAGE DE GARDE
% =========================================================
\\begin{titlepage}
    \\centering
    
    \\vspace*{1cm}
    
    {\\Large \\textbf{\\univname}\\par}
    \\vspace{0.3cm}
    {\\large \\schoolname\\par}
    
    \\vspace{2cm}
    
    % Logos éventuels :
    % \\includegraphics[width=0.2\\textwidth]{logo_universite.png}\\hfill
    % \\includegraphics[width=0.2\\textwidth]{logo_ecole.png}
    
    \\vspace{1.5cm}
    
    {\\Huge \\textbf{\\reporttitle}\\par}
    \\vspace{0.5cm}
    {\\Large \\textit{\\reportsubtitle}\\par}
    
    \\vspace{2cm}
    
    \\begin{tabular}{rl}
        \\textbf{Auteur :} & \\authorname \\\\
        \\textbf{Formation :} & \\formation \\\\
        \\textbf{Encadrant / Enseignant :} & \\teachername \\\\
        \\textbf{Date :} & \\dateofreport \\\\
    \\end{tabular}
    
    \\vfill
    
    {\\large Année universitaire 2025--2026\\par}
\\end{titlepage}

% =========================================================
% RESUME EN ANGLAIS
% =========================================================
\\selectlanguage{english}
\\section*{Abstract}
This report presents a scientific and technical study carried out in the framework of \\reportsubtitle. The aim is to analyze the problem under consideration, introduce the main theoretical and methodological elements, and discuss the obtained results in a clear and rigorous way. The report is organized so as to guide the reader progressively from the general context and state of the art to the methodology, results, and interpretation. Particular attention is paid to the quality of scientific writing, the proper use of references, and the pedagogical presentation of figures, tables, and explanations.

\\textbf{Keywords:} scientific report, methodology, analysis, modelling, results

% =========================================================
% RESUME EN FRANCAIS
% =========================================================
\\selectlanguage{french}
\\section*{Résumé}
Ce rapport présente une étude scientifique et technique réalisée dans le cadre de \\reportsubtitle. L'objectif est d'analyser le problème considéré, de présenter les principaux éléments théoriques et méthodologiques, puis de discuter les résultats obtenus de manière claire et rigoureuse. Le document est structuré de façon à guider progressivement le lecteur depuis le contexte général et l'état de l'art jusqu'à la méthodologie, aux résultats et à leur interprétation. Une attention particulière est portée à la qualité de la rédaction scientifique, à l'usage correct des références bibliographiques, ainsi qu'à la présentation pédagogique des figures, tableaux et explications.

\\textbf{Mots-clés :} rapport scientifique, méthodologie, analyse, modélisation, résultats

\\newpage

% =========================================================
% TABLE DES MATIERES
% =========================================================
\\tableofcontents
\\newpage

% =========================================================
% INTRODUCTION
% =========================================================
\\section{Introduction}

Cette introduction a pour objectif de présenter le contexte général du sujet, les travaux déjà existants, puis de situer précisément l'objet du présent rapport. Elle doit permettre au lecteur de comprendre rapidement pourquoi le sujet est pertinent, dans quel cadre scientifique ou technique il s'inscrit, et quelle est la démarche adoptée dans le document.

\\subsection{Contexte et état de l'art}

Avant de présenter le contenu du rapport, il est indispensable de replacer le sujet dans son contexte scientifique ou technique. Cette partie doit exposer les notions essentielles, rappeler les principales approches existantes et citer des références pertinentes. Par exemple, on peut s'appuyer sur des ouvrages généraux, des articles scientifiques ou des rapports techniques pour montrer que le problème étudié s'inscrit dans un cadre plus large \\cite{einstein1905,knuth1984,lamport1994}.

Il est important de rappeler qu'une référence bibliographique n'a de sens que si elle est effectivement citée dans le corps du texte. Inversement, toute référence utile à la compréhension ou à la justification du travail doit apparaître explicitement dans la rédaction. Le même principe vaut pour les figures et les tableaux : ils doivent être introduits, commentés et exploités dans le texte.

\\subsection{Objectif du rapport}

Dans ce rapport, nous nous intéressons à [\\textit{indiquer ici clairement le problème traité}]. L'objectif est de [\\textit{préciser ici ce qui est réalisé : modéliser, expérimenter, comparer, simuler, analyser, valider, etc.}]. Cette partie de l'introduction doit être concise mais précise, afin que le lecteur comprenne immédiatement la finalité du document.

\\subsection{Organisation du rapport}

Le rapport est organisé comme suit. La Section~\\ref{sec:dev} présente le développement principal et expose la démarche adoptée pour traiter le problème. La Section~\\ref{sec:results} regroupe les résultats obtenus ainsi que leur analyse. La Section~\\ref{sec:conclusion} conclut le document en résumant les principaux apports du travail et en ouvrant éventuellement sur des perspectives. Enfin, des annexes peuvent être ajoutées en fin de document si certains compléments techniques sont utiles sans alourdir la lecture principale.

% =========================================================
% DEVELOPPEMENT
% =========================================================
\\section{Développement}
\\label{sec:dev}

Cette section constitue le cœur du rapport. Elle doit présenter de manière progressive et pédagogique la problématique étudiée, les outils mobilisés, les hypothèses formulées et la méthode utilisée. Il est important d'éviter une succession brute de titres : chaque section ou sous-section doit commencer par quelques phrases d'introduction annonçant son contenu.

\\subsection{Présentation du problème}

Dans cette sous-section, il convient d'exposer clairement le problème étudié. On peut y rappeler les données, les hypothèses de départ, les objectifs intermédiaires ainsi que les éventuelles notations utilisées dans la suite du rapport. Le lecteur doit pouvoir comprendre ce qui est étudié sans avoir à deviner les éléments implicites.

\\subsection{Méthodologie}

Cette partie présente la méthode suivie pour traiter le problème. Selon la nature du travail, il peut s'agir d'une démarche théorique, numérique, expérimentale ou mixte. L'essentiel est d'expliquer les choix effectués, leur justification et leur articulation logique.

\\subsubsection{Outils et hypothèses}

Ici, on peut détailler les outils mobilisés, les logiciels utilisés, les modèles retenus, les paramètres choisis ou encore les hypothèses simplificatrices. Cette partie doit rester explicative et non simplement descriptive.

\\subsubsection{Étapes de traitement}

Dans cette sous-sous-section, on peut présenter les différentes étapes mises en œuvre pour conduire l'étude. La rédaction doit être structurée, précise et suffisamment pédagogique pour que le lecteur puisse suivre le raisonnement.

\\subsection{Exemple de figure et de tableau}

Les figures et tableaux doivent toujours être accompagnés d'une légende explicite et être cités dans le texte. Par exemple, la Figure~\\ref{fig:example} illustre un schéma générique, tandis que le Tableau~\\ref{tab:example} montre un exemple de présentation de résultats.

\\begin{figure}[H]
    \\centering
    % \\includegraphics[width=0.6\\textwidth]{example-figure}
    \\fbox{\\rule{0pt}{5cm}\\rule{0.8\\textwidth}{0pt}}
    \\caption{Exemple de figure avec une légende explicite.}
    \\label{fig:example}
\\end{figure}

\\begin{table}[H]
    \\centering
    \\caption{Exemple de tableau correctement légendé.}
    \\label{tab:example}
    \\begin{tabular}{ccc}
        \\toprule
        Cas & Paramètre & Valeur \\\\
        \\midrule
        1 & \$a\$ & 1.25 \\\\
        2 & \$b\$ & 3.40 \\\\
        3 & \$c\$ & 5.10 \\\\
        \\bottomrule
    \\end{tabular}
\\end{table}

% =========================================================
% RESULTATS
% =========================================================
\\section{Résultats et discussion}
\\label{sec:results}

Cette section présente les principaux résultats obtenus. Elle ne doit pas se limiter à une simple juxtaposition de valeurs, de figures ou de captures d'écran. Les résultats doivent être interprétés, comparés et discutés de manière argumentée.

\\subsection{Présentation des résultats}

On expose ici les résultats les plus importants, en veillant à mettre en évidence ce qu'ils montrent réellement. Une bonne pratique consiste à rappeler brièvement ce que l'on cherche à vérifier ou à illustrer avant de commenter les données obtenues.

\\subsection{Analyse et discussion}

Les résultats doivent être discutés avec recul. Il est pertinent de signaler les points forts de la méthode, ses limites éventuelles, les écarts observés ou encore les difficultés rencontrées. Lorsque cela est possible, une comparaison avec des références de la littérature peut enrichir considérablement l'analyse \\cite{einstein1905,knuth1984}.

% =========================================================
% CONCLUSION
% =========================================================
\\section{Conclusion}
\\label{sec:conclusion}

Cette conclusion doit résumer les principaux éléments du rapport sans répéter mot à mot l'introduction ou les sections précédentes. Elle rappelle brièvement le problème traité, la méthode suivie et les résultats essentiels. Elle peut également proposer quelques perspectives d'amélioration, d'extension ou d'approfondissement.

% =========================================================
% GLOSSAIRE (OPTIONNEL)
% =========================================================
\\section*{Glossaire (optionnel)}
\\addcontentsline{toc}{section}{Glossaire (optionnel)}

\\begin{description}[leftmargin=2.5cm,style=nextline]
    \\item[Modèle] Représentation simplifiée d'un phénomène réel.
    \\item[Méthodologie] Ensemble structuré des étapes suivies pour conduire l'étude.
    \\item[État de l'art] Synthèse des travaux existants sur le sujet.
\\end{description}

% =========================================================
% BIBLIOGRAPHIE
% =========================================================
\\newpage
\\printbibliography

% =========================================================
% ANNEXES (OPTIONNELLES)
% =========================================================
\\appendix

\\section{Annexe A : Compléments techniques}

Les annexes permettent d'ajouter des éléments utiles mais secondaires pour la lecture principale du rapport : démonstrations longues, détails de calcul, scripts, jeux de données, résultats complémentaires, etc.

\\end{document}

\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[french,english]{babel}
\\usepackage{lmodern}
\\usepackage{geometry}
\\geometry{margin=2.5cm}
\\usepackage{setspace}
\\usepackage{graphicx}
\\usepackage{xcolor}
\\usepackage{hyperref}
\\usepackage{titlesec}
\\usepackage{fancyhdr}
\\usepackage{amsmath,amssymb}
\\usepackage{booktabs}
\\usepackage{caption}

\\onehalfspacing
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{0.6em}

\\pagestyle{fancy}
\\fancyhf{}
\\fancyhead[L]{Rapport scientifique / technique}
\\fancyhead[R]{\\thepage}

\\newcommand{\\univname}{Université}
\\newcommand{\\reporttitle}{Titre du rapport}
\\newcommand{\\authorname}{Nom Prénom}
\\newcommand{\\dateofreport}{\\today}

\\begin{document}

\\begin{titlepage}
    \\centering
    \\vspace*{1cm}
    {\\Large \\textbf{\\univname}\\par}
    \\vspace{2cm}
    {\\Huge \\textbf{\\reporttitle}\\par}
    \\vspace{2cm}
    Auteur: \\authorname
    \\vfill
    {\\large Date: \\dateofreport\\par}
\\end{titlepage}

\\tableofcontents
\\newpage

\\section{Introduction}
Commencez à écrire votre introduction ici.

\\section{Développement}
Contenu principal du rapport.

\\section{Conclusion}
Résumé des conclusions.

\\end{document}`
  },
  {
    id: 'article',
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    name: 'Article simple',
    desc: 'Document simple, idéal pour un devoir ou un essai',
    content: `\\documentclass[12pt,a4paper]{article}

\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[french]{babel}
\\usepackage[margin=2.5cm]{geometry}
\\usepackage{amsmath, amssymb}
\\usepackage{graphicx}
\\usepackage{hyperref}

\\title{Mon Document}
\\author{Nom Prénom}
\\date{\\today}

\\begin{document}

\\maketitle

\\section{Introduction}
Commencez à écrire ici...

\\end{document}

\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[french]{babel}
\\usepackage[margin=2.5cm]{geometry}
\\usepackage{amsmath, amssymb}
\\usepackage{graphicx}
\\usepackage{hyperref}

\\title{Mon Document}
\\author{Nom Prénom}
\\date{\\today}

\\begin{document}

\\maketitle

\\section{Introduction}
Commencez à écrire ici...

\\section{Développement}
Contenu de votre article.

\\end{document}`
  },
  {
    id: 'lettre',
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
    name: 'Lettre formelle',
    desc: 'Lettre avec en-tête et signature',
    content: `\\documentclass[12pt,a4paper]{letter}

\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[french]{babel}
\\usepackage[margin=1.5cm]{geometry}

\\signature{Votre Nom}
\\address{Votre Adresse \\\\ Code Postal, Ville}

\\begin{document}

\\begin{letter}{Destinataire \\\\ Adresse \\\\ Code Postal, Ville}

\\opening{Madame, Monsieur,}

Corps de la lettre...

\\closing{Veuillez agréer l'expression de mes salutations distinguées.}

\\end{letter}

\\end{document}

\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[french]{babel}
\\usepackage[margin=1.5cm]{geometry}

\\signature{Votre Nom}
\\address{Votre Adresse \\\\ Code Postal, Ville}

\\begin{document}

\\begin{letter}{Destinataire \\\\ Adresse \\\\ Code Postal, Ville}

\\opening{Madame, Monsieur,}

Corps de la lettre...

\\closing{Veuillez agréer mes salutations distinguées.}

\\end{letter}

\\end{document}`
  },
  {
    id: 'cv',
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    name: 'CV complet',
    desc: 'Curriculum vitae professionnel avec sections détaillées',
    content: `\\documentclass[10pt,A4]{article}	
\\usepackage[utf8]{inputenc}		
\\usepackage{xstring, xifthen}

% some tex-live fonts - choose your own

%\\usepackage[defaultsans]{droidsans}
%\\usepackage[default]{comfortaa}
%\\usepackage{cmbright}
%\\usepackage[default]{raleway}
%\\usepackage{fetamont}
\\usepackage[default]{gillius}
%\\usepackage[light,math]{iwona}
%\\usepackage[thin]{roboto} 

% set font default
\\renewcommand*\\familydefault{\\sfdefault} 	
\\usepackage[T1]{fontenc}

% more font size definitions
\\usepackage{moresize}

%----------------------------------------------------------------------------------------
%	FONT AWESOME ICONS
%---------------------------------------------------------------------------------------- 

% include the fontawesome icon set
\\usepackage{fontawesome}

% use to vertically center content
\\newcommand{\\vcenteredinclude}[1]{\\begingroup
\\setbox0=\\hbox{\\includegraphics{#1}}%
\\parbox{\\wd0}{\\box0}\\endgroup}

% use to vertically center content
\\newcommand*{\\vcenteredhbox}[1]{\\begingroup
\\setbox0=\\hbox{#1}\\parbox{\\wd0}{\\box0}\\endgroup}

% icon shortcut
\\newcommand{\\icon}[3] { 						
	\\makebox(#2, #2){\\textcolor{maincol}{\\csname fa#1\\endcsname}}
}	

% icon with text shortcut
\\newcommand{\\icontext}[4]{ 						
	\\vcenteredhbox{\\icon{#1}{#2}{#3}}  \\hspace{2pt}  \\parbox{0.9\\mpwidth}{\\textcolor{#4}{#3}}
}

% icon with website url
\\newcommand{\\iconhref}[5]{ 						
    \\vcenteredhbox{\\icon{#1}{#2}{#5}}  \\hspace{2pt} \\href{#4}{\\textcolor{#5}{#3}}
}

% icon with email link
\\newcommand{\\iconemail}[5]{ 						
    \\vcenteredhbox{\\icon{#1}{#2}{#5}}  \\hspace{2pt} \\href{mailto:#4}{\\textcolor{#5}{#3}}
}

%----------------------------------------------------------------------------------------
%	PAGE LAYOUT  DEFINITIONS
%----------------------------------------------------------------------------------------

% page outer frames (debug-only)
% \\usepackage{showframe}		

% we use paracol to display breakable two columns
\\usepackage{paracol}

% define page styles using geometry
\\usepackage[a4paper]{geometry}

% remove all possible margins
\\geometry{top=1cm, bottom=1cm, left=1cm, right=1cm}

\\usepackage{fancyhdr}
\\pagestyle{empty}

% space between header and content
% \\setlength{\\headheight}{0pt}

% indentation is zero
\\setlength{\\parindent}{0mm}

%----------------------------------------------------------------------------------------
%	TABLE /ARRAY DEFINITIONS
%---------------------------------------------------------------------------------------- 

% extended aligning of tabular cells
\\usepackage{array}

% custom column right-align with fixed width
% use like p{size} but via x{size}
\\newcolumntype{x}[1]{%
>{\\raggedleft\\hspace{0pt}}p{#1}}%


%----------------------------------------------------------------------------------------
%	GRAPHICS DEFINITIONS
%---------------------------------------------------------------------------------------- 

%for header image
\\usepackage{graphicx}

% use this for floating figures
% \\usepackage{wrapfig}
% \\usepackage{float}
% \\floatstyle{boxed} 
% \\restylefloat{figure}

%for drawing graphics		
\\usepackage{tikz}				
\\usetikzlibrary{shapes, backgrounds,mindmap, trees}

%----------------------------------------------------------------------------------------
%	Color DEFINITIONS
%---------------------------------------------------------------------------------------- 
\\usepackage{transparent}
\\usepackage{color}

% primary color
\\definecolor{maincol}{RGB}{ 225, 0, 0 }

% accent color, secondary
% \\definecolor{accentcol}{RGB}{ 250, 150, 10 }

% dark color
\\definecolor{darkcol}{RGB}{ 70, 70, 70 }

% light color
\\definecolor{lightcol}{RGB}{245,245,245}


% Package for links, must be the last package used
\\usepackage[hidelinks]{hyperref}

% returns minipage width minus two times \\fboxsep
% to keep padding included in width calculations
% can also be used for other boxes / environments
\\newcommand{\\mpwidth}{\\linewidth-\\fboxsep-\\fboxsep}
	


%============================================================================%
%
%	CV COMMANDS
%
%============================================================================%

%----------------------------------------------------------------------------------------
%	 CV LIST
%----------------------------------------------------------------------------------------

% renders a standard latex list but abstracts away the environment definition (begin/end)
\\newcommand{\\cvlist}[1] {
	\\begin{itemize}{#1}\\end{itemize}
}

%----------------------------------------------------------------------------------------
%	 CV TEXT
%----------------------------------------------------------------------------------------

% base class to wrap any text based stuff here. Renders like a paragraph.
% Allows complex commands to be passed, too.
% param 1: *any
\\newcommand{\\cvtext}[1] {
	\\begin{tabular*}{1\\mpwidth}{p{0.98\\mpwidth}}
		\\parbox{1\\mpwidth}{#1}
	\\end{tabular*}
}

%----------------------------------------------------------------------------------------
%	CV SECTION
%----------------------------------------------------------------------------------------

% Renders a a CV section headline with a nice underline in main color.
% param 1: section title
\\newcommand{\\cvsection}[1] {
	\\vspace{14pt}
	\\cvtext{
		\\textbf{\\LARGE{\\textcolor{darkcol}{\\uppercase{#1}}}}\\\\[-4pt]
		\\textcolor{maincol}{ \\rule{0.1\\textwidth}{2pt} } \\\\
	}
}

%----------------------------------------------------------------------------------------
%	META SKILL
%----------------------------------------------------------------------------------------

% Renders a progress-bar to indicate a certain skill in percent.
% param 1: name of the skill / tech / etc.
% param 2: level (for example in years)
% param 3: percent, values range from 0 to 1
\\newcommand{\\cvskill}[3] {
	\\begin{tabular*}{1\\mpwidth}{p{0.72\\mpwidth}  r}
 		\\textcolor{black}{\\textbf{#1}} & \\textcolor{maincol}{#2}\\\\
	\\end{tabular*}%
	
	\\hspace{4pt}
	\\begin{tikzpicture}[scale=1,rounded corners=2pt,very thin]
		\\fill [lightcol] (0,0) rectangle (1\\mpwidth, 0.15);
		\\fill [maincol] (0,0) rectangle (#3\\mpwidth, 0.15);
  	\\end{tikzpicture}%
}


%----------------------------------------------------------------------------------------
%	 CV EVENT
%----------------------------------------------------------------------------------------

% Renders a table and a paragraph (cvtext) wrapped in a parbox (to ensure minimum content
% is glued together when a pagebreak appears).
% Additional Information can be passed in text or list form (or other environments).
% the work you did
% param 1: time-frame i.e. Sep 14 - Jan 15 etc.
% param 2:	 event name (job position etc.)
% param 3: Customer, Employer, Industry
% param 4: Short description
% param 5: work done (optional)
% param 6: technologies include (optional)
% param 7: achievements (optional)
\\newcommand{\\cvevent}[7] {
	
	% we wrap this part in a parbox, so title and description are not separated on a pagebreak
	% if you need more control on page breaks, remove the parbox
	\\parbox{\\mpwidth}{
		\\begin{tabular*}{1\\mpwidth}{p{0.72\\mpwidth}  r}
	 		\\textcolor{black}{\\textbf{#2}} & \\colorbox{maincol}{\\makebox[0.25\\mpwidth]{\\textcolor{white}{#1}}} \\\\
			\\textcolor{maincol}{\\textbf{#3}} & \\\\
		\\end{tabular*}\\\\[8pt]
	
		\\ifthenelse{\\isempty{#4}}{}{
			\\cvtext{#4}\\\\
		}
	}

	\\ifthenelse{\\isempty{#5}}{}{
		\\vspace{9pt}
		{#5}
	}

	\\ifthenelse{\\isempty{#6}}{}{
		\\vspace{9pt}
		\\cvtext{\\textbf{Technologies include:}}\\\\
		{#6}
	}

	\\ifthenelse{\\isempty{#7}}{}{
		\\vspace{9pt}
		\\cvtext{\\textbf{Achievements include:}}\\\\
		{#7}
	}
	\\vspace{14pt}
}

%----------------------------------------------------------------------------------------
%	 CV META EVENT
%----------------------------------------------------------------------------------------

% Renders a CV event on the sidebar
% param 1: title
% param 2: subtitle (optional)
% param 3: customer, employer, etc,. (optional)
% param 4: info text (optional)
\\newcommand{\\cvmetaevent}[4] {
	\\textcolor{maincol} {\\cvtext{\\textbf{\\begin{flushleft}#1\\end{flushleft}}}}

	\\ifthenelse{\\isempty{#2}}{}{
	\\textcolor{darkcol} {\\cvtext{\\textbf{#2}} }
	}

	\\ifthenelse{\\isempty{#3}}{}{
		\\cvtext{{ \\textcolor{darkcol} {#3} }}\\\\
	}

	\\cvtext{#4}\\\\[14pt]
}

%---------------------------------------------------------------------------------------
%	QR CODE
%----------------------------------------------------------------------------------------

% Renders a qrcode image (centered, relative to the parentwidth)
% param 1: percent width, from 0 to 1
\\newcommand{\\cvqrcode}[1] {
	\\begin{center}
		\\IfFileExists{qrcode.png}{\\includegraphics[width={#1}\\mpwidth]{qrcode}}{}% ajoute qrcode.png dans Images pour l'afficher
	\\end{center}
}


%============================================================================%
%
%
%
%	DOCUMENT CONTENT
%
%
%
%============================================================================%
\\begin{document}
\\columnratio{0.31}
\\setlength{\\columnsep}{2.2em}
\\setlength{\\columnseprule}{4pt}
\\colseprulecolor{lightcol}
\\begin{paracol}{2}
\\begin{leftcolumn}
%---------------------------------------------------------------------------------------
%	META IMAGE
%----------------------------------------------------------------------------------------
% \\includegraphics[width=\\linewidth]{photo.png}	% ta photo (ajoute-la dans l'onglet Images)

%---------------------------------------------------------------------------------------
%	META SKILLS
%----------------------------------------------------------------------------------------
\\cvsection{SKILLS}

\\cvskill{Python} {5+ yrs} {1} \\\\[-2pt]

\\cvskill{Ansible} {5+ yrs} {1} \\\\[-2pt]

\\cvskill{Linux} {5+ yrs} {1} \\\\[-2pt]

\\cvskill{Open Source Tools} {5+ yrs} {1} \\\\[-2pt]

\\cvskill{Django} {5+ yrs} {0.8} \\\\[-2pt]

\\cvskill{Html/CSS} {3+ yrs} {0.72} \\\\[-2pt]

\\cvskill{Javascript} {3+ yrs} {0.69} \\\\[-2pt]

\\cvskill{GIT} {3+ yrs} {1} \\\\[-2pt]



\\vfill\\null
\\cvsection{CONTACT}
	
\\icontext{MapMarker}{12}{Example St. 1\\\\12345 Somewhere}{black}\\\\[6pt]
\\icontext{MobilePhone}{12}{+49 178 910 11 12 13}{black}\\\\[6pt]
\\iconemail{Envelope}{12}{contact@example.com}{contact@example.com}{black}\\\\[6pt]

\\vfill\\null
\\cvqrcode{0.7}

%---------------------------------------------------------------------------------------
%	EDUCATION
%----------------------------------------------------------------------------------------
\\newpage
\\cvsection{EDUCATION}

\\cvmetaevent
{2009 - 2011}
{M. Sc. Physics.}
{Universität Bonn}
{Main thematic priority of those master studies was numerical time series analysis of non-linear dynamical systems. Besides data analysis and transformation, great importance was attached to fast algorithms and efficient software architecture.

In the master thesis a numerical approach for the detection of the direction of interaction was proposed. Analysis of this new approach was performed with the help computer simulations to find out its limits and to compare it to another commonly used approaches.

This numerical approach was highly optimised for cluster computing and implemented in c++ . For those purposes a distributed computing cluster had to be set up and administrated.}

\\cvmetaevent
{2006 - 2009}
{B. Sc. Physics.}
{Universität Bonn}
{The topic for the bachelor's thesis was 'Feshbach resonance'. A numerical application was built to calculate the diagrams.}

\\vfill\\null
\\cvqrcode{0.7}

%---------------------------------------------------------------------------------------
%	CERTIFICATION
%----------------------------------------------------------------------------------------
\\newpage
\\cvsection{CERTIFICATIONS}

\\cvmetaevent
{LPIC 1 - Linux administrator}
{}
{}
{Certificate issued by the Linux Professional Institute to prove abilities in Linux administration}

\\cvmetaevent
{IBM InfoSphere Advanced DataStage Essentials}
{}
{}
{Intense course about the ETL technologies and the use of IBM DataStage.}

\\cvmetaevent
{Jump Start Program}
{}
{}
{Two months full-time training in object oriented programming in Java SE/EE, software development, testing and modern enterprise web-frameworks. Other topics were object oriented design patterns, test-driven development, SQL-databases and webservers in Java environment (Tomcat / Glasfish / JBoss / Jety)}


\\cvmetaevent
{Online Classes}
{}
{}
{It is important for me to stay up to date with the newest topics in the field of IT. In DevOps it is also important to have a general overview and a hands-on experience on them. Therefore, besides intense article studies, I also keep myself up to date with online classes.}

\\vfill
\\cvqrcode{0.7}

\\newpage
\\mbox{} % hotfix to place qrcode on the bottom when there are not other elements
\\vfill
\\cvqrcode{0.7}

\\end{leftcolumn}
\\begin{rightcolumn}
%---------------------------------------------------------------------------------------
%	TITLE  HEADER
%----------------------------------------------------------------------------------------
\\fcolorbox{white}{darkcol}{\\begin{minipage}[c][3.5cm][c]{1\\mpwidth}
	\\begin {center}
		\\HUGE{ \\textbf{ \\textcolor{white}{ \\uppercase{ ILYA RUMYANTSEV } } } } \\\\[-24pt]
		\\textcolor{white}{ \\rule{0.1\\textwidth}{1.25pt} } \\\\[4pt]
		\\large{ \\textcolor{white} {Freelance Automation  Consultant and Developer} }
	\\end {center}
\\end{minipage}} \\\\[14pt]
\\vspace{-12pt}

%---------------------------------------------------------------------------------------
%	PROFILE
%----------------------------------------------------------------------------------------
\\vfill\\null
\\cvsection{PROFILE}

\\cvtext{IT Consultant with strong theoretical skills and a passion for OpenSource sofware.\\\\

DevOps Engineer, specialized both in automation and in custom application development, experienced with large projects and heterogeneous infrastructures. The link between development and operations, comfortable in both.\\\\

Customer-oriented and structured method of working, focused on quality and maintainability. Highly motivated to work in a team, both comfortable in big companies as in small teams.\\\\

}

%---------------------------------------------------------------------------------------
%	WORK EXPERIENCE
%----------------------------------------------------------------------------------------
\\vfill\\null
\\cvsection{WORK EXPERIENCE}

\\cvevent
	{Sep 15 - NOW}
	{DevOps/FullStack developer}
	{Research and Development}
	{A large IAM project required an intuitive interface for role-based access and rights management. At the same time, new workfows for role based access, life time and monitoring had to be established}
	{\\cvlist{
		\\item Creation of a web portal for role- and rights management
		\\item Establishing a connection to the existing MicroFocus role solution
		\\item Development of new role-based workfows and processes, as well as training and support
		\\item Maintenance of existing infrastructure
	}}
	{\\cvlist {
		\\item Django for the roles- and rights management tool backend (backend is a REST interface)
		\\item Angular for the easy frontend interaction
		\\item HTML5/CSS3/Bootstrap3 for the frontend
		\\item Ansible + Docker for 1-click deployments
	}}
	{\\cvlist{
		\\item A web based tool for an intuitive role assignment and administration
		\\item Online overview of company structures, projects, etc
		\\item Tools for role review, reporting and troubleshooting
	}}

\\vfill\\null
\\cvevent
	{Jan 15 - Sep 15}
	{DevOps engineer}
	{Research and Development}
	{Responsible for infrastructure architecture with regard on the future development and tool selection in the field of identity and access management}
	{\\cvlist{
		\\item Selection of future-proof tools for a large infrastructure
		\\item Infrastructure migration into a cloudstack cloud
		\\item Quality assurance in terms of documentation
		\\item Tool development for infrastructure overview
		\\item Development of Ansible modules for client
	}}
	{\\cvlist {
		\\item Python for custom tool development
		\\item Ansible for infrastructure migration and cloud configuration
		\\item SLES12
		\\item Django for Visualization
	}}
	{\\cvlist{
		\\item Ansible module for SLES12 System + Package registration
		\\item Python tool for ACL-administration in cloud
		\\item Fully automated migration of old systems into cloud with Ansible playbooks/roles
		\\item Django tool on LDAP - Schema Review
	}}

\\vfill\\null
\\cvevent
	{Mar 14 - Jan 15}
	{Systems Analyst}
	{Research and Development}
	{Responsible for infrastructure architecture / automaton as well as custom tool development on a project for directory services and identity / access management in a large heterogeneous environment.}
	{\\cvlist{
		\\item Design and implementation of update and deployment process automaton
		\\item Quality assurance by design of infrastructure monitoring, centralized logging solutions and documentation
		\\item Customized tool creation for ldap operations
		\\item Installation and maintenance of single sign on solutions
		\\item Customer support in ldap / infrastructural / programming concerns
	}}
	{\\cvlist {
		\\item Ansible for infrastructure automaton and configuration management
		\\item Python for custom Tool development
		\\item nxLog + rsyslog + graylog for logging infrastructure
		\\item NOVELL eDirectory
		\\item Shibboleth as identity Provider combined with ldap
		\\item SLES11
		\\item Git for configuration and documentation versioning
	}}
	{\\cvlist{
		\\item Drastically accelerated (~20x faster) the update process and improved its reliability by introduction of centralized configuration management
		\\item Extended the python-ldap library with interfaces for simplified access and modification of LDAP-Objects and searches
		\\item  Introduction of a complete and reliable centralized logging solution including log filtering and alerting for both windows and Linux systems
	}}

\\vfill\\null
\\cvevent
	{Sep 13 - Mar 14}
	{Systems Analyst}
	{Tourism industry}
	{Responsible for data transformation and tool customization on a migration (legacy c++ code from Solaris to Linux systems) project. The tasks include}
	{\\cvlist{
		\\item Tool development for identification of critical spots in code
		\\item Legacy code analysis
		\\item Quality assurance
		\\item Department-wide training in python
		\\item Consulting in topics of migration to Git
	}}
	{\\cvlist {
		\\item Python
		\\item Git
		\\item Linux (Debian)
	}}
	{\\cvlist{
		\\item Implementing code coverage and dynamic code checker for c++ legacy source code based on gcov
		\\item Introduction of Python + Environment in project
	}}

\\vfill\\null
\\cvevent
	{Oct 12 - Sep 13}
	{Systems Analyst}
	{Tourism industry}
	{Responsible for the infrastructure including performance and quality assurance on a large social media project.}
	{\\cvlist{
		\\item Organization and care of a cloud network (Debian systems)
		\\item Support for software developers
		\\item Configuration of open source tools for code quality and documentation
		\\item Implementation of performance checks
		\\item Implementation of automated reports on code quality and performance
	}}
	{\\cvlist {
		\\item Python + Django for tool development
		\\item Sonar as static and dynamic tool for code analysis
		\\item OpenLDAP for user rights management
		\\item JIRA as the issue tracking/SCRUM tool
	}}
	{\\cvlist{
		\\item Customized wiki and documentation application for developers with Jenkins and Git integration
		\\item Django web application to test the product performance using selenium tests in background with customizable tests / test environments ad a graphical evaluation using the jqPlot library (also Jaiascript / jQuery)
		\\item Improvement of the overall code quality by raising test coverage (+ ~30%) and identification + elimination of potential code flaws
	}}

\\vfill\\null
\\cvevent
	{Oct 11 - Oct 12}
	{IT Consultant}
	{Accenture Tech. Solutions}
	{Large public service project with the goal to establish a platform for handling of finance processes with a very high number of transactions. Main focus was the migration of legacy data, by assuring data quality and transformation into various formats}
	{\\cvlist{
		\\item Customer consulting with regard to loading / unloading interfaces
		\\item Definition of requirements for transformation of legacy data
		\\item Implementation of algorithms for data transformation
		\\item Tool development for secure data transport
		\\item Tool development for tests of data quality/interface implementation
	}}
	{\\cvlist {
		\\item Standard Linux tools, such as awk, sed, grep, ...
		\\item Python for in-depth data analysis
		\\item Java for transport layers
		\\item IBM DataStage
	}}
	{\\cvlist{
		\\item Definition of uniform standards
		\\item Introduction of the standard Linux stack as global toolset for data analysis in project
	}}

% hotfixes to create fake-space to ensure the whole height is used
\\mbox{}
\\vfill
\\mbox{}
\\vfill
\\mbox{}
\\vfill
\\mbox{}
\\end{rightcolumn}
\\end{paracol}
\\end{document}

\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[a4paper]{geometry}
\\geometry{top=1cm, bottom=1cm, left=1cm, right=1cm}
\\usepackage{fancyhdr}
\\usepackage{graphicx}
\\usepackage{color}
\\definecolor{maincol}{RGB}{ 225, 0, 0 }
\\definecolor{darkcol}{RGB}{ 70, 70, 70 }
\\usepackage[hidelinks]{hyperref}

\\pagestyle{empty}
\\setlength{\\parindent}{0mm}

\\begin{document}

{\\Large \\textbf{\\textcolor{darkcol}{VOTRE NOM}}}

\\vspace{0.5cm}

\\textbf{PROFIL}

Votre profil professionnel...

\\vspace{0.3cm}

\\textbf{CONTACT}

Téléphone: +XX XXX XXX XXX

Email: contact@exemple.com

\\vspace{0.3cm}

\\textbf{COMPÉTENCES}

\\begin{itemize}
  \\item Compétence 1
  \\item Compétence 2
  \\item Compétence 3
\\end{itemize}

\\textbf{FORMATION}

\\textbf{2020 - 2022} Université - Master / Formation

\\textbf{2017 - 2020} Université - Licence / Formation

\\end{document}`
  },
  {
    id: 'calendrier',
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    name: 'Calendrier / Emploi du temps',
    desc: 'Calendrier hebdomadaire avec TikZ',
    content: `\\documentclass[a4paper,landscape]{article}
\\usepackage[top=1.5cm, bottom=0.5cm, left=0.5cm, right=0.5cm]{geometry}
\\usepackage{tikz}
\\usepackage{graphicx}

\\begin{document}

% Header row: M/A and Objectives with dotted lines
\\noindent
\\begin{tabular}{@{}p{6cm}@{\\hspace{3cm}}p{19.5cm}@{}}
    \\textbf{\\LARGE M/A:}\\hspace{0.3cm}\\dotfill & \\textbf{Objectifs:} \\dotfill
\\end{tabular}

\\vspace{0.1cm}

\\begin{center}
\\begin{tikzpicture}

% === Cell dimensions ===
\\def\\cellh{3}     % row height (weeks)
\\def\\headerh{0.7} % header row height
\\def\\cellw{3.5}   % column width (days)
\\def\\col0w{3}     % width of the "Objectives" column

% === Number of rows and columns ===
\\def\\nrows{4} % number of weeks (rows)
\\def\\ncols{8} % 1 Objectives + 7 days

% === Horizontal lines ===
\\draw (0,0) -- (\\col0w+7*\\cellw,0);                   % top line (header start)
\\draw (0,-\\headerh) -- (\\col0w+7*\\cellw,-\\headerh);   % bottom of header
\\foreach \\i in {1,...,\\nrows} {
    \\draw (0,-\\headerh-\\i*\\cellh) -- (\\col0w+7*\\cellw,-\\headerh-\\i*\\cellh);
}

% === Vertical lines ===
\\draw (0,0) -- (0,-\\headerh-\\nrows*\\cellh);           % left border
\\draw (\\col0w,0) -- (\\col0w,-\\headerh-\\nrows*\\cellh); % end of objectives column
\\foreach \\j in {1,...,7} {
    \\draw (\\col0w+\\j*\\cellw,0) -- (\\col0w+\\j*\\cellw,-\\headerh-\\nrows*\\cellh);
}

% === Header text ===
\\node at (\\col0w/2,-\\headerh/2) {Focus};
\\node at (\\col0w+0.5*\\cellw,-\\headerh/2) {Lundi};
\\node at (\\col0w+1.5*\\cellw,-\\headerh/2) {Mardi};
\\node at (\\col0w+2.5*\\cellw,-\\headerh/2) {Mercredi};
\\node at (\\col0w+3.5*\\cellw,-\\headerh/2) {Jeudi};
\\node at (\\col0w+4.5*\\cellw,-\\headerh/2) {Vendredi};
\\node at (\\col0w+5.5*\\cellw,-\\headerh/2) {Samedi};
\\node at (\\col0w+6.5*\\cellw,-\\headerh/2) {Dimanche};

% === Week labels on the left side ===
\\foreach \\i in {1,...,\\nrows} {
    \\node[rotate=90, anchor=center] at (-0.4,-\\headerh-\\i*\\cellh+\\cellh/2) {Semaine \\i};
}

% === Dotted lines inside Objectives column ===
\\foreach \\i in {1,...,\\nrows} { % loop over weeks
    \\foreach \\k in {1,...,6} {   % six dotted rows inside each week
        \\draw (0.05*\\col0w, -\\headerh-\\i*\\cellh + \\cellh*\\k/7 - 0.15) 
              node[anchor=west] {\\$\\cdot\\cdot\\cdot\\cdot\\cdot\\cdot\\cdot\\cdot\\cdot\\cdot\\cdot\\cdot\\cdot\\;\\cdot\\$};
    }
}

% === Small horizontal lines inside each day cell ===
\\foreach \\i in {1,...,\\nrows} {
    \\foreach \\j in {1,...,7} {
        % Compute coordinates
        \\pgfmathsetmacro\\x{\\col0w + (\\j-1)*\\cellw}
        \\pgfmathsetmacro\\y{-\\headerh - (\\i-1)*\\cellh}
        % Draw line
        \\node[anchor=north west, xshift=2pt, yshift=-8pt] at (\\x,\\y) {\\rule{0.5cm}{0.1pt}};
    }
}

% === Logo en filigrane (facultatif : ajoute logo.png dans l'onglet Images) ===
% \\node[opacity=0.1]
%     at ({(\\col0w + 7*\\cellw)/2}, {-(\\headerh + \\nrows*\\cellh)/2})
%     {\\includegraphics[width=20cm]{logo.png}};

\\end{tikzpicture}
\\end{center}

\\vspace{0.3cm}
\\noindent
\\textbf{Résultats:} \\dotfill

\\end{document}`
  }
];

