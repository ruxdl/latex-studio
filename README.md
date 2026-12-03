<p align="center">
  <img src="build/icon.png" width="96" alt="">
</p>

<h1 align="center">LaTeX Studio</h1>

<p align="center">
  Un éditeur LaTeX calme et local : tu écris à gauche, le PDF se met à jour à droite.<br>
  Snippets en glisser-déposer, modèles prêts à l’emploi et un assistant IA qui utilise <b>ta propre clé OpenAI</b>.
</p>

<p align="center">
  <a href="https://github.com/ruxdl/latex-studio/releases/latest"><b>Télécharger</b></a> ·
  <a href="#premier-lancement">Premier lancement</a> ·
  <a href="#connecter-chatgpt-openai">Connecter ChatGPT</a> ·
  <a href="#personnaliser-lapp-avec-claude-ou-une-autre-ia">Personnaliser avec une IA</a>
</p>

<p align="center">
  <img src="docs/screenshot.png" alt="Capture d’écran de LaTeX Studio" width="900">
</p>

---

## Fonctionnalités

- **Aperçu PDF en direct** : recompilation automatique deux secondes après ta dernière frappe, ou tout de suite avec <kbd>⌘</kbd><kbd>↵</kbd>.
- **LaTeX léger** : TinyTeX s’installe en un clic et les packages manquants se téléchargent tout seuls.
- **Bibliothèque de blocs** : tableau collé depuis Excel, équations, figures, circuits, chimie, graphiques de mesures, encadrés… Clique pour régler ou glisse dans le code ; les packages nécessaires sont ajoutés tout seuls au préambule.
- **Modèles** : rapport scientifique, article, lettre, CV, calendrier.
- **Images et bibliographie par document** : chaque document a ses propres images et fichiers `.bib` (BibTeX et Biber détectés automatiquement).
- **Assistant IA** (<kbd>⌘</kbd><kbd>K</kbd>), avec ta propre clé OpenAI, sans abonnement : corrige, reformule, traduit ou génère du LaTeX à partir d’une phrase. Il modifie la sélection ou insère au curseur, et tu valides avant que quoi que ce soit change.
- **Erreurs lisibles** : clique sur une erreur pour aller à la ligne concernée.
- **Clair / sombre** : suit le thème de ton système.
- **100 % local** : pas de compte, pas de serveur distant. Tes documents restent sur ton disque.

## Télécharger

Va sur la page **[Releases](https://github.com/ruxdl/latex-studio/releases/latest)** et prends le fichier qui correspond à ton système :

| Système | Fichier |
| --- | --- |
| macOS (Apple Silicon M1–M4) | `LaTeX-Studio-x.y.z-mac-arm64.dmg` |
| macOS (Intel) | `LaTeX-Studio-x.y.z-mac-x64.dmg` |
| Windows 10/11 | `LaTeX-Studio-x.y.z-win-x64.exe` |
| Linux | `LaTeX-Studio-x.y.z-linux-x86_64.AppImage` |

## Premier lancement

Au premier démarrage, une petite fenêtre de bienvenue te guide en trois étapes : vérifier LaTeX, connecter ta clé OpenAI (facultatif) et découvrir les raccourcis. Tu peux la rouvrir quand tu veux via **Aide & bienvenue**, en bas de la barre latérale.

### macOS : « l’app ne peut pas être ouverte »

L’app n’est pas signée par Apple (ça coûte 99 $/an). La première fois :

1. Fais un **clic droit** sur *LaTeX Studio* dans Applications, puis **Ouvrir**.
2. Confirme avec **Ouvrir**.

Si macOS refuse toujours, va dans *Réglages Système → Confidentialité et sécurité* et clique sur **Ouvrir quand même**. En dernier recours, dans le Terminal :

```bash
xattr -cr "/Applications/LaTeX Studio.app"
```

### Windows : « Windows a protégé votre ordinateur »

Clique sur **Informations complémentaires**, puis sur **Exécuter quand même**.

### Installer LaTeX (TinyTeX, en un clic)

LaTeX Studio a besoin de LaTeX pour fabriquer le PDF. S’il manque, la fenêtre de bienvenue propose un bouton **Installer TinyTeX** :

- [TinyTeX](https://yihui.org/tinytex/) est une version légère de TeX Live : environ 250 Mo, contre 5 Go pour MacTeX ;
- il s’installe dans ton dossier personnel, **sans mot de passe administrateur** ;
- si un document utilise un package absent, l’app le télécharge automatiquement à la première compilation, puis recompile.

Tu préfères l’installer toi-même ?

```bash
curl -sL "https://yihui.org/tinytex/install-bin-unix.sh" | sh
```

Sur Windows, télécharge et lance [install-bin-windows.bat](https://yihui.org/tinytex/install-bin-windows.bat).

Tu as déjà **MacTeX**, **TeX Live** ou **MiKTeX** ? Ils sont détectés automatiquement ; seule l’installation automatique des packages est réservée à TinyTeX, car elle ne demande pas de droits administrateur. La compilation passe par `latexmk`, qui enchaîne lui-même les passes et BibTeX/Biber. Pour XeLaTeX ou LuaLaTeX, ajoute `% !TEX program = xelatex` en première ligne, ou charge `fontspec`.

## Connecter ChatGPT (OpenAI)

L’assistant IA passe par **ta** clé API OpenAI. Pas besoin d’abonnement ChatGPT Plus.

1. Connecte-toi sur [platform.openai.com](https://platform.openai.com/) avec ton compte OpenAI (le même que pour ChatGPT).
2. Crée une clé dans [API keys](https://platform.openai.com/api-keys) (elle commence par `sk-`).
3. Dans LaTeX Studio, ouvre **Réglages → Assistant IA**, colle la clé et clique sur **Enregistrer**. L’app vérifie la clé auprès d’OpenAI avant de l’enregistrer.

Tu peux changer de modèle dans les réglages (`gpt-4o-mini` par défaut, `gpt-4.1-mini`, `gpt-4.1`…). Si l’assistant affiche « quota dépassé », regarde l’onglet [Usage](https://platform.openai.com/usage) de ton compte.

### Où va ma clé ?

- Elle est enregistrée **uniquement sur ton ordinateur**, dans le dossier de données de l’app (fichier `settings.json`, lisible par ton seul compte utilisateur) :
  - macOS : `~/Library/Application Support/LaTeX Studio/data/`
  - Windows : `%APPDATA%\LaTeX Studio\data\`
  - Linux : `~/.config/LaTeX Studio/data/`
- Elle n’est envoyée qu’à `api.openai.com`. L’interface ne la reçoit jamais : les appels passent par le petit serveur local de l’app.
- Pour la retirer : **Réglages → Supprimer la clé de cet ordinateur**.

## Raccourcis

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| Compiler maintenant | <kbd>⌘</kbd> <kbd>↵</kbd> | <kbd>Ctrl</kbd> <kbd>↵</kbd> |
| Assistant IA | <kbd>⌘</kbd> <kbd>K</kbd> | <kbd>Ctrl</kbd> <kbd>K</kbd> |
| Barre latérale | <kbd>⌘</kbd> <kbd>B</kbd> | <kbd>Ctrl</kbd> <kbd>B</kbd> |
| Rechercher | <kbd>⌘</kbd> <kbd>F</kbd> | <kbd>Ctrl</kbd> <kbd>F</kbd> |

## Lancer depuis le code

Prérequis : [Node.js](https://nodejs.org/) 20 ou plus récent. LaTeX (TinyTeX) peut s’installer depuis l’app.

```bash
git clone https://github.com/ruxdl/latex-studio.git
cd latex-studio
npm install
```

| Commande | Effet |
| --- | --- |
| `npm run dev` | Mode développement avec rechargement à chaud sur http://localhost:5173 |
| `npm start` | Construit l’interface puis ouvre la version web sur http://localhost:3456 |
| `npm run app` | Lance l’app de bureau (Electron) |
| `npm run dist` | Fabrique l’installeur pour ton système dans `dist/` |

En mode développement, les documents sont stockés dans `projects/` et la clé dans `settings.json`, à la racine du projet. Les deux sont ignorés par git.

### Publier une nouvelle version

Le workflow [`.github/workflows/release.yml`](.github/workflows/release.yml) construit l’app pour macOS, Windows et Linux, puis crée la Release GitHub à chaque tag :

```bash
npm version patch
git push --follow-tags
```

### Options avancées (facultatives)

Copie `.env.example` en `.env.local` pour :

- définir une clé OpenAI par défaut (`OPENAI_API_KEY`) ;
- activer la **synchro cloud Supabase** (`SUPABASE_URL`, `SUPABASE_KEY`, voir [SUPABASE_QUICK_START.md](SUPABASE_QUICK_START.md) et [SQL_SETUP.sql](SQL_SETUP.sql)) ;
- protéger la version web par mot de passe (`APP_PASSWORD`).

## Architecture

```
electron-main.js      Fenêtre de bureau, démarre le serveur local
server.js             Express + Socket.io : projets, images, .bib, compilation latexmk/TinyTeX, proxy OpenAI
resources/            Liste des packages TeX installés avec TinyTeX
src/
├── index.html        Interface (barre latérale, éditeur, aperçu PDF)
├── css/style.css     Design system (tokens clair/sombre)
└── js/
    ├── app.js        Éditeur CodeMirror 6, projets, images, bibliographie
    ├── onboarding.js Fenêtre de bienvenue + réglages (clé OpenAI, LaTeX)
    ├── ai-assist.js  Assistant IA
    ├── library.js    Panneau des blocs + glisser-déposer
    ├── blocks/       Bibliothèque de blocs (définitions, générateurs, préambule)
    └── templates.js  Modèles de documents
```

### Ajouter un bloc

Ajoute sa définition (nom, réglages, packages requis) dans `src/js/blocks/data.ts`, puis son générateur de code dans `src/js/blocks/extra.ts` (`EXTRA_GENERATORS`).

## Personnaliser l’app, avec Claude ou une autre IA

LaTeX Studio est fait pour être modifié : tu peux tout changer pour toi, les couleurs, les blocs, les modèles, le prompt de l’assistant, ou ajouter des fonctionnalités entières. Pas besoin de savoir coder : une IA peut faire les modifications à ta place.

1. Récupère le code et installe-le :
   ```bash
   git clone https://github.com/ruxdl/latex-studio.git
   cd latex-studio
   npm install
   ```
2. Ouvre le dossier avec ton assistant ([Claude Code](https://claude.com/claude-code), Cursor, Codex…) et décris ce que tu veux, par exemple :
   - « Ajoute un bloc pour un schéma de mécanique avec un ressort »
   - « Mets un accent bleu au lieu du noir »
   - « Ajoute un modèle de compte rendu de TP »
   - « Fais que l’assistant réponde en anglais »

   Le fichier [AGENTS.md](AGENTS.md) explique l’architecture aux IA : elles savent où modifier quoi.
3. Essaie le résultat avec `npm run dev`, puis fabrique ta propre app avec `npm run dist:mac` (ou `dist:win`, `dist:linux`).

**Une seule règle** : ta version modifiée est pour toi. Tu ne peux pas la publier ni la distribuer, ni le code ni l’app (voir la [licence](LICENSE)). Si ton amélioration peut servir à tout le monde, propose-la au projet avec une *pull request* : elle pourra rejoindre la version officielle.

## Sécurité

- Le serveur n’écoute que sur `127.0.0.1` (jamais sur le réseau).
- Les requêtes venant d’autres sites ouverts dans ton navigateur sont refusées, pour qu’une page web ne puisse pas utiliser ta clé.
- Les noms de fichiers sont filtrés pour empêcher de sortir du dossier du projet.

## Licence

Voir [LICENSE](LICENSE). En résumé :

- ✅ utiliser l’app gratuitement, pour toi, tes études ou ton travail ;
- ✅ modifier tout le code comme tu veux, à la main ou avec n’importe quelle IA, et utiliser ta version ;
- ✅ partager l’app officielle, non modifiée, avec un lien vers ce dépôt ;
- ✅ proposer tes modifications au projet (pull request) ;
- ❌ publier ou distribuer une version modifiée (code, installeur, release depuis un fork), ou une app dérivée sous un autre nom, sans accord.
