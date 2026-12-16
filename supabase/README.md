# Lab3D : brancher le serveur Supabase

Sans configuration, Lab3D marche en **mode local** : les comptes et les expériences réussies restent dans le navigateur de l'élève.
Avec Supabase, chaque élève a un vrai compte (code Massar + mot de passe), chaque expérience terminée est enregistrée sur le serveur, et l'enseignant voit la progression de toute la classe.

## 1. Créer le projet (5 minutes, gratuit)

1. Va sur https://supabase.com, crée un compte puis **New project**. Choisis la région la plus proche (par ex. *West EU (Paris)*) et note le mot de passe de la base.
2. Attends que le projet soit prêt.

## 2. Créer les tables

1. Menu **SQL Editor** → **New query**.
2. Copie tout le contenu de `supabase/schema.sql`, colle‑le, puis **Run**.
   Cela crée les tables `profiles` et `experiment_progress`, les règles de sécurité (chaque élève ne voit que ses données, l'enseignant voit tout) et la fonction `record_experiment`.

## 3. Désactiver la confirmation d'e‑mail

Les élèves se connectent avec leur code Massar, pas avec un e‑mail.
Menu **Authentication** → **Sign In / Providers** → **Email** → désactive **Confirm email** → **Save**.

## 4. Coller les clés dans le site

1. Menu **Project Settings** → **API** (ou **Data API** / **API Keys**).
2. Copie **Project URL** et la clé **anon public**.
3. Ouvre `js/config.js` et remplis :

```js
window.LAB3D_CONFIG = {
  SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOi...'
};
```

La clé *anon* est faite pour être publique. Ne mets **jamais** la clé `service_role` dans le site.

4. Redéploie sur Netlify (tout le dossier : `index.html`, `js/`, `supabase/`).

## 5. Créer un compte enseignant

1. Inscris‑toi sur le site comme un élève (avec un code, par ex. `PROF01`).
2. Dans **SQL Editor**, exécute :

```sql
update public.profiles set role = 'enseignant' where massar = 'PROF01';
```

3. Déconnecte‑toi puis reconnecte‑toi : le lien **Tableau de bord** apparaît dans le menu.

## Ce qui est enregistré

| Donnée | Où |
| --- | --- |
| Nom, code Massar, avatar, e‑mail (facultatif) | `profiles` |
| Expérience réussie, niveau, date, durée, nombre de fois | `experiment_progress` |

Le mot de passe est géré par Supabase Auth (chiffré) et n'est jamais stocké dans le navigateur.
