# 🚀 LaTeX Studio - Setup Supabase

## Configuration Supabase en 5 minutes

### Étape 1 : Créer compte Supabase
1. Va sur https://supabase.com
2. Clique "Start Your Project"
3. Crée un compte avec GitHub ou email
4. Crée une nouvelle organisation

### Étape 2 : Créer un projet
1. New Project
2. Name: `latex-studio`
3. Database Password: (note-la quelque part)
4. Région: `eu-west-1` (ou la plus proche)
5. Attends 1-2 minutes (création de la base de données)

### Étape 3 : Exécuter les requêtes SQL
1. Dans Supabase: SQL Editor → New Query
2. Copie tout le contenu de `SQL_SETUP.sql`
3. Colle dans l'éditeur
4. Clique "Run"

✅ Tes tables sont créées!

### Étape 4 : Obtenir les clés
Dans Supabase:
1. Settings → API
2. Copie:
   - **Project URL** → `SUPABASE_URL`
   - **anon public** → `SUPABASE_KEY`

### Étape 5 : Configurer l'app
```bash
# Crée le fichier .env.local
cat > .env.local << EOF
SUPABASE_URL=ta_url_ici
SUPABASE_KEY=ta_cle_ici
EOF
```

### Étape 6 : Lancer
```bash
npm install
npm run dev
```

Accède à http://localhost:5173 ✨

---

## Problèmes courants

### "Supabase non configuré"
→ Vérifie que `.env.local` existe avec tes clés

### "Impossible de récupérer les projets"
→ Attends que la base soit créée (~2 min)

### Images qui ne s'uploadent pas
→ Va dans Supabase Storage et crée un bucket "project-images"

---

## Fichiers modifiés
- ✅ `server.js` - Backend utilise maintenant Supabase
- ✅ `package.json` - Dépendances ajoutées
- ✅ `.env.example` - Exemple de configuration
- ✅ `public/js/supabase-client.js` - Client Supabase

## Fichiers à garder
- 📄 `SQL_SETUP.sql` - Les requêtes pour la base
- 📄 `.env.local` - Tes clés (créé manuellement)

## Données
- Tous les projets → `public.projects` dans Supabase
- Contenu LaTeX → `public.documents` dans Supabase
- Images → Supabase Storage (bucket "project-images")

---

**C'est tout! Supabase est intégré!** 🎉
