# Guide pour les assistants IA (Claude, ChatGPT/Codex, Cursor…)

Ce fichier explique comment LaTeX Studio est construit, pour que tu puisses le modifier à la demande de l'utilisateur. Il est lu automatiquement par Claude Code (via `CLAUDE.md`) et par les outils compatibles `AGENTS.md`.

## Licence : à rappeler si on te demande de publier

L'utilisateur peut tout modifier pour son propre usage. Il **ne peut pas publier ni distribuer une version modifiée** (code, installeur, release depuis un fork) sans l'accord de l'auteur : voir [LICENSE](LICENSE). Pour partager une amélioration, il doit proposer une pull request au dépôt d'origine.

## Lancer et tester

```bash
npm install
npm run dev        # interface sur http://localhost:5173 (rechargement à chaud), serveur sur :3456
npm start          # build de l'interface + serveur seul sur http://localhost:3456
npm run app        # app de bureau Electron
npm run dist:mac   # installeur macOS dans dist/ (aussi dist:win, dist:linux)
```

Après une modification de l'interface, vérifie dans le navigateur (`npm run dev`). Après une modification de `server.js`, relance le serveur. Il n'y a pas de suite de tests : teste en compilant un vrai document.

## Architecture

| Fichier | Rôle |
| --- | --- |
| `electron-main.js` | Fenêtre de bureau. Démarre `server.js` puis charge `http://127.0.0.1:3456`. |
| `server.js` | Express + Socket.io. Projets, images, `.bib`, compilation LaTeX, proxy OpenAI, réglages. |
| `src/index.html` | Structure de l'interface : barre latérale, barre du haut, éditeur, aperçu PDF, modales. |
| `src/css/style.css` | Tout le design (tokens clair/sombre en haut du fichier). |
| `src/js/app.js` | Éditeur CodeMirror 6, sockets, projets, images, bibliographie, erreurs, insertion des blocs. |
| `src/js/library.js` | Panneau « Blocs » : liste, recherche, formulaire de réglages, glisser-déposer. |
| `src/js/blocks/` | Bibliothèque de blocs (partagée avec l'app Stacky) : `data.ts` (définitions), `generators.ts` et `extra.ts` (code LaTeX généré), `index.ts` (packages à ajouter au préambule). |
| `src/js/templates.js` | Modèles de documents proposés à la création. |
| `src/js/onboarding.js` | Fenêtre de bienvenue et réglages (LaTeX, clé OpenAI, modèle). |
| `src/js/ai-assist.js` | Assistant IA (⌘K). |
| `resources/tex-packages.txt` | Packages installés avec TinyTeX. |

### Données

- En développement : `projects/<id>/` (un dossier par document : `main.tex`, images, `.bib`), `tmp/` (compilation), `settings.json` (clé OpenAI). Tout est ignoré par git.
- Dans l'app installée : même structure dans le dossier de données d'Electron (`~/Library/Application Support/LaTeX Studio/data/` sur macOS).
- Images et `.bib` sont **propres à chaque document**. Garde cette séparation.

### Compilation

`compileLatex()` dans `server.js` : TinyTeX est détecté en priorité (puis MacTeX, TeX Live, MiKTeX). La compilation passe par `latexmk` dans `tmp/build/<id>/`. Si un package manque et que TinyTeX est présent, il est installé avec `tlmgr` puis le document est recompilé une fois. Le moteur se choisit avec `% !TEX program = xelatex` ou en chargeant `fontspec`.

### Assistant IA

La clé OpenAI est stockée côté serveur (`settings.json`, droits 600) et n'est **jamais** renvoyée au navigateur. Les appels passent par `POST /api/ai/chat`. Ne mets jamais de clé dans le code du front ni dans un fichier suivi par git.

## Recettes courantes

- **Ajouter un bloc** : une entrée dans `src/js/blocks/data.ts` (nom, description, `requires` pour les packages, `config` pour les champs du formulaire), puis son générateur dans `EXTRA_GENERATORS` de `src/js/blocks/extra.ts`. Les packages listés dans `requires` sont ajoutés automatiquement au préambule.
- **Ajouter un modèle** : un objet `{ id, name, desc, icon, content }` dans `src/js/templates.js`. Les images utilisées doivent être facultatives (`\IfFileExists`), sinon la compilation échoue chez les autres.
- **Changer les couleurs ou le style** : modifie les variables de `:root` (et du bloc `prefers-color-scheme: dark`) en haut de `src/css/style.css` plutôt que des couleurs en dur.
- **Changer le prompt de l'assistant** : `callOpenAI()` dans `src/js/ai-assist.js`.
- **Ajouter une route serveur** : dans `server.js`, valide les identifiants de projet avec `isSafeId()` et les noms de fichiers avec `safeFileName()`.

## Règles de style

- Interface en français, tutoiement, phrases courtes.
- Design « papier » sobre : police système Apple (SF Pro), encre noire, couleurs uniquement pour l'information (statuts). Icônes au trait style Lucide, 16 px.
- Pas de nouvelle dépendance lourde sans raison : l'app doit rester légère.

## Sécurité à préserver

- Le serveur écoute uniquement sur `127.0.0.1`.
- Les requêtes venant d'une autre origine sont refusées (middleware au début de `server.js`) : c'est ce qui empêche un site web d'utiliser la clé OpenAI de l'utilisateur.
- Les noms de fichiers sont filtrés contre les `../`.
