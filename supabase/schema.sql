-- Lab3D — schéma Supabase
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».
-- Crée les profils élèves, la progression des expériences et les règles de sécurité.

-- 1. Profils (un par compte)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  massar text unique,
  email text,
  avatar text default '👦🏽',
  level text,                              -- 1AP … 6AP (facultatif)
  role text not null default 'eleve' check (role in ('eleve', 'enseignant', 'admin')),
  created_at timestamptz not null default now()
);

-- 2. Expériences terminées
create table if not exists public.experiment_progress (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  experiment_id text not null,             -- ex. 'plantation', 'flotte'
  level text,                              -- ex. '1AP'
  completed_at timestamptz not null default now(),
  duration_seconds integer,                -- temps passé sur la dernière réussite
  attempts integer not null default 1,     -- nombre de fois où l'élève l'a réussie
  unique (user_id, experiment_id)
);
-- Score du petit quiz de fin d'expérience (0 à 3). Ligne sans risque à relancer.
alter table public.experiment_progress add column if not exists quiz_score smallint;
create index if not exists experiment_progress_user_idx on public.experiment_progress (user_id);

-- 2b. Administrateur : un seul e-mail (une seule ligne possible dans cette table)
create table if not exists public.app_admin (
  singleton boolean primary key default true check (singleton),
  email text not null
);
alter table public.app_admin enable row level security;   -- aucune règle : illisible depuis le site
insert into public.app_admin (email) values ('zabilfzahra@gmail.com') on conflict (singleton) do nothing;
-- pour changer l'e-mail administrateur plus tard :
-- update public.app_admin set email = 'nouvel.email@exemple.com';

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('eleve', 'enseignant', 'admin'));

-- Est-ce un administrateur ? Il faut être connecté avec l'e-mail administrateur
-- (e-mail + mot de passe ; aucun autre e-mail n'est accepté).
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(lower(auth.jwt() ->> 'email') = (select lower(email) from public.app_admin), false)
     and exists (select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) m
                 where m ->> 'method' in ('password', 'otp', 'magiclink'));
$$;
grant execute on function public.is_admin() to authenticated;

-- Le site demande seulement « cet e-mail est-il l'administrateur ? » (oui / non)
create or replace function public.admin_email_ok(p_email text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(lower(trim(p_email)) = (select lower(email) from public.app_admin), false);
$$;
grant execute on function public.admin_email_ok(text) to anon, authenticated;

-- 3. Création automatique du profil à l'inscription
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, massar, email, avatar, level, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    upper(nullif(new.raw_user_meta_data ->> 'massar', '')),
    nullif(new.raw_user_meta_data ->> 'contact_email', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar', '👦🏽'),
    nullif(new.raw_user_meta_data ->> 'level', ''),
    case when lower(new.email) = (select lower(email) from public.app_admin) then 'admin' else 'eleve' end
  )
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Est-ce que l'utilisateur connecté est enseignant ?
create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'enseignant');
$$;

-- 5. Sécurité : chaque élève ne voit et ne modifie que ses données ;
--    un enseignant peut lire tous les élèves.
alter table public.profiles enable row level security;
alter table public.experiment_progress enable row level security;

drop policy if exists "profil: lire le sien ou enseignant" on public.profiles;
create policy "profil: lire le sien ou enseignant" on public.profiles
  for select using (id = auth.uid() or public.is_teacher() or public.is_admin());

drop policy if exists "profil: modifier le sien" on public.profiles;
create policy "profil: modifier le sien" on public.profiles
  for update using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select role from public.profiles where id = auth.uid())
    -- le niveau se choisit une seule fois : ensuite seul l'enseignant le change
    and (level is not distinct from (select level from public.profiles where id = auth.uid())
         or (select level from public.profiles where id = auth.uid()) is null
         or public.is_teacher())
  );

drop policy if exists "progression: lire la sienne ou enseignant" on public.experiment_progress;
create policy "progression: lire la sienne ou enseignant" on public.experiment_progress
  for select using (user_id = auth.uid() or public.is_teacher() or public.is_admin());

drop policy if exists "progression: ajouter la sienne" on public.experiment_progress;
create policy "progression: ajouter la sienne" on public.experiment_progress
  for insert with check (user_id = auth.uid());

drop policy if exists "progression: modifier la sienne" on public.experiment_progress;
create policy "progression: modifier la sienne" on public.experiment_progress
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 6. Enregistrer une réussite (crée la ligne ou ajoute un essai réussi)
create or replace function public.record_experiment(p_experiment text, p_level text, p_duration integer)
returns public.experiment_progress language plpgsql security invoker set search_path = public as $$
declare r public.experiment_progress;
begin
  insert into public.experiment_progress (user_id, experiment_id, level, duration_seconds)
  values (auth.uid(), p_experiment, p_level, p_duration)
  on conflict (user_id, experiment_id) do update
    set attempts = experiment_progress.attempts + 1,
        completed_at = now(),
        duration_seconds = excluded.duration_seconds
  returning * into r;
  return r;
end; $$;

-- Pour donner le rôle enseignant à un compte (à lancer à la main) :
-- update public.profiles set role = 'enseignant' where massar = 'CODE_MASSAR_DE_L_ENSEIGNANT';

-- 7. Enseignant : changer le niveau d'un élève (le seul champ qu'il peut modifier)
create or replace function public.set_student_level(p_user uuid, p_level text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not (public.is_teacher() or public.is_admin()) then raise exception 'Réservé aux enseignants'; end if;
  update public.profiles set level = nullif(p_level, '') where id = p_user and role = 'eleve';
end; $$;
grant execute on function public.set_student_level(uuid, text) to authenticated;

-- 8. Administrateur : donner ou retirer le rôle enseignant
create or replace function public.set_user_role(p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Réservé à l''administrateur'; end if;
  if p_role not in ('eleve', 'enseignant') then raise exception 'Rôle inconnu'; end if;
  update public.profiles set role = p_role where id = p_user and role <> 'admin';
end; $$;
grant execute on function public.set_user_role(uuid, text) to authenticated;

-- Droits d'accès aux tables pour les comptes connectés
-- (les nouveaux projets Supabase ne les donnent plus tout seuls ;
--  les règles RLS ci-dessus limitent toujours qui voit quoi)
grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.experiment_progress to authenticated;
