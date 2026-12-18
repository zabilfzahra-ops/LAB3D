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
3. Ouvre `js/config.js` et remplis (ACCOUNTS_EMAIL = l’e‑mail de l’administrateur : Supabase refuse les adresses inventées, donc les comptes élèves deviennent `admin+m<code>@…`) :

```js
window.LAB3D_CONFIG = {
  SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOi...'
};
```

La clé *anon* est faite pour être publique. Ne mets **jamais** la clé `service_role` dans le site.

4. Redéploie sur Netlify (tout le dossier : `index.html`, `js/`, `supabase/`).

## 5. Créer un compte enseignant

Le plus simple : l'administrateur choisit « Enseignant » dans la colonne **Rôle** de son tableau de bord. Ou à la main :

1. Inscris‑toi sur le site comme un élève (avec un code, par ex. `PROF01`).
2. Dans **SQL Editor**, exécute :

```sql
update public.profiles set role = 'enseignant' where massar = 'PROF01';
```

3. Déconnecte‑toi puis reconnecte‑toi : le lien **Tableau de bord** apparaît dans le menu.

## 6. Compte administrateur (un seul e‑mail)

L'administrateur voit le nombre d'élèves inscrits, les inscriptions par niveau, la progression de chaque élève, et peut changer un niveau ou donner le rôle enseignant.

- L'e‑mail administrateur est enregistré dans `schema.sql` (table `app_admin`, une seule ligne possible). Pour le changer : `update public.app_admin set email = 'autre@exemple.com';`
- Connexion : **Se connecter → 🛡️ Espace administrateur**, puis l'e‑mail administrateur et son **mot de passe**. Aucun e‑mail n'est envoyé, et tout autre e‑mail est refusé.
- **Première fois** : entre l'e‑mail administrateur, choisis un mot de passe (6 caractères minimum), puis clique **Créer mon mot de passe**. Fais‑le dès la mise en ligne. Ensuite, utilise toujours **Se connecter**.
- Il faut que **Confirm email** soit désactivé (étape 3).
- Si le site dit que le compte existe déjà mais que tu n'as pas de mot de passe : **Authentication → Users**, supprime la ligne de l'e‑mail administrateur, puis refais « Créer mon mot de passe ».

## Niveau de l'élève

À l'inscription, l'élève choisit son niveau (1AP … 6AP, 1AC … 3AC, TC, 1BAC, 2BAC). Les autres niveaux sont verrouillés pour lui.
Il ne peut plus le changer seul : l'enseignant ou l'administrateur le modifie dans son tableau de bord (colonne « Niveau »), par exemple au passage en classe supérieure.
Une expérience terminée est verrouillée : l'élève peut seulement revoir son résultat (date, durée, quiz, résumé).

> Si tu avais déjà lancé `schema.sql` avant cette version, relance‑le une fois (il ne supprime aucune donnée) pour ajouter le verrouillage du niveau et le compte administrateur.

## Ce qui est enregistré

| Donnée | Où |
| --- | --- |
| Nom, code Massar, niveau, avatar, e‑mail (facultatif) | `profiles` |
| Expérience réussie, niveau, date, durée, nombre de fois | `experiment_progress` |

Le mot de passe est géré par Supabase Auth (chiffré) et n'est jamais stocké dans le navigateur.
