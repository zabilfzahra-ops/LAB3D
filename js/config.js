/*
 * Lab3D — configuration du backend Supabase.
 * Colle ici l'URL et la clé « anon public » de ton projet
 * (Supabase > Project Settings > API). La clé anon est faite pour être
 * publique : la sécurité vient des règles RLS de supabase/schema.sql.
 * Tant que ces deux valeurs sont vides, Lab3D marche sans backend
 * (la progression reste dans le navigateur).
 */
window.LAB3D_CONFIG = {
  SUPABASE_URL: 'https://gwnlnnmwlkuyfwuepfgh.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_KRfJPR2BjK1yLnRnO63ikw_98oSTly0',
  // Les comptes élèves utilisent cette boîte avec un « + » (ex. zabilfzahra+m123@gmail.com),
  // car Supabase refuse les adresses inventées. Aucun e-mail n'est envoyé aux élèves.
  ACCOUNTS_EMAIL: 'zabilfzahra@gmail.com'
};
