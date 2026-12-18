/*
 * Lab3D — accès au backend Supabase (comptes élèves et progression).
 * Si js/config.js n'est pas rempli, tout reste en mode local (localStorage).
 */
(function () {
  const cfg = window.LAB3D_CONFIG || {};
  const enabled = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase && window.supabase.createClient);
  let client = null;
  let profile = null;

  // L'élève se connecte avec son code Massar : on en fait une adresse technique
  // (Supabase demande un e-mail). L'e-mail réel est gardé dans le profil.
  // Supabase refuse les adresses dont le domaine n'existe pas : on utilise donc
  // la boîte de l'administrateur avec un « + » (ex. prof+m123@gmail.com).
  // Aucun e-mail n'est envoyé aux élèves (confirmation d'e-mail désactivée).
  const massarEmail = m => {
    const code = String(m).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const base = String(cfg.ACCOUNTS_EMAIL || '').trim().toLowerCase();
    const at = base.indexOf('@');
    return at > 0 ? `${base.slice(0, at)}+m${code}${base.slice(at)}` : `${code}@eleves.lab3d.ma`;
  };

  function frError(e) {
    const m = (e && (e.message || e.error_description)) || String(e);
    if (/Invalid login credentials/i.test(m)) return 'Code Massar ou mot de passe incorrect.';
    if (/already registered|already exists|duplicate/i.test(m)) return 'Un compte existe déjà avec ce code Massar. Connecte‑toi.';
    if (/at least 6|Password should be/i.test(m)) return 'Le mot de passe doit avoir au moins 6 caractères.';
    if (/Email address .* is invalid|email_address_invalid/i.test(m)) return 'Code Massar refusé par le serveur : vérifie ACCOUNTS_EMAIL dans js/config.js.';
    if (/Email not confirmed/i.test(m)) return 'Compte pas encore confirmé : désactive la confirmation d’e‑mail dans Supabase (voir le guide).';
    if (/fetch|network/i.test(m)) return 'Pas de connexion au serveur. Vérifie Internet.';
    return m;
  }

  async function loadProfile() {
    const { data: { user } } = await client.auth.getUser();
    if (!user) { profile = null; return null; }
    const { data, error } = await client.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (error) throw error;
    profile = data;
    if (profile) {
      // administrateur : vérifié par le serveur (connecté avec l'e-mail administrateur)
      const r = await client.rpc('is_admin');
      profile.is_admin = !r.error && r.data === true;
    }
    return profile;
  }

  const Backend = {
    enabled,
    get profile() { return profile; },

    async init() {
      if (!enabled) return null;
      client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      const { data: { session } } = await client.auth.getSession();
      if (!session) return null;
      try { return await loadProfile(); } catch (e) { console.warn('[Lab3D] profil', e); return null; }
    },

    async register({ name, massar, email, password, avatar, level }) {
      const { data, error } = await client.auth.signUp({
        email: massarEmail(massar), password,
        options: { data: { full_name: name, massar, contact_email: email || '', avatar: avatar || '👦🏽', level: level || '' } }
      });
      if (error) throw new Error(frError(error));
      if (!data.session) throw new Error(frError({ message: 'Email not confirmed' }));
      return await loadProfile();
    },

    async login(massar, password) {
      const { error } = await client.auth.signInWithPassword({ email: massarEmail(massar), password });
      if (error) throw new Error(frError(error));
      return await loadProfile();
    },

    // Administrateur : un seul e-mail autorisé + mot de passe (aucun e-mail envoyé)
    async adminCheckEmail(email) {
      const ok = await client.rpc('admin_email_ok', { p_email: email });
      if (ok.error) throw new Error(frError(ok.error));
      if (ok.data !== true) throw new Error("Cet e-mail n'est pas l'e-mail administrateur.");
    },
    async adminLogin(email, password) {
      email = String(email || '').trim().toLowerCase();
      await this.adminCheckEmail(email);
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw new Error(/Invalid login credentials/i.test(error.message) ? 'E-mail ou mot de passe incorrect. Première fois ? Clique sur « Créer mon mot de passe ».' : frError(error));
      const prof = await loadProfile();
      if (!prof || !prof.is_admin) { await client.auth.signOut(); profile = null; throw new Error("Ce compte n'est pas administrateur."); }
      return prof;
    },
    // Première fois seulement : crée le compte administrateur avec un mot de passe.
    async adminCreate(email, password) {
      email = String(email || '').trim().toLowerCase();
      await this.adminCheckEmail(email);
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: 'Administrateur' } } });
      if (error) throw new Error(/already registered|already exists/i.test(error.message) ? 'Le mot de passe administrateur existe déjà : connecte-toi avec.' : frError(error));
      if (!data.session || (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)) {
        throw new Error('Le compte administrateur existe déjà ou la confirmation d’e-mail est encore activée dans Supabase.');
      }
      const prof = await loadProfile();
      if (!prof || !prof.is_admin) { await client.auth.signOut(); profile = null; throw new Error("Ce compte n'est pas administrateur."); }
      return prof;
    },
    async adminOverview() {
      const [p, g] = await Promise.all([
        client.from('profiles').select('id, full_name, massar, avatar, level, role, created_at').order('created_at', { ascending: false }),
        client.from('experiment_progress').select('*')
      ]);
      if (p.error) throw new Error(frError(p.error));
      if (g.error) throw new Error(frError(g.error));
      return { users: (p.data || []).filter(u => u.role !== 'admin' && u.id !== profile.id), progress: g.data || [] };
    },
    async setUserRole(userId, role) {
      const { error } = await client.rpc('set_user_role', { p_user: userId, p_role: role });
      if (error) throw new Error(frError(error));
    },

    async logout() { if (client) await client.auth.signOut(); profile = null; },

    async updateAvatar(avatar) {
      if (!profile) return;
      const { error } = await client.from('profiles').update({ avatar }).eq('id', profile.id);
      if (error) throw new Error(frError(error));
      profile.avatar = avatar;
    },

    // L'élève choisit son niveau une seule fois ; ensuite seul l'enseignant peut le changer.
    async setLevel(level) {
      if (!profile) return;
      const { error } = await client.from('profiles').update({ level }).eq('id', profile.id);
      if (error) throw new Error(frError(error));
      profile.level = level;
    },

    // Enseignant : changer le niveau d'un élève
    async setStudentLevel(userId, level) {
      const { error } = await client.rpc('set_student_level', { p_user: userId, p_level: level });
      if (error) throw new Error(frError(error));
    },

    async recordCompletion(experimentId, level, durationSeconds) {
      if (!profile) return null;
      const { data, error } = await client.rpc('record_experiment', { p_experiment: experimentId, p_level: level || null, p_duration: durationSeconds });
      if (error) throw new Error(frError(error));
      return data;
    },

    async recordQuiz(experimentId, score) {
      if (!profile) return;
      const { error } = await client.from('experiment_progress').update({ quiz_score: score }).eq('user_id', profile.id).eq('experiment_id', experimentId);
      if (error) throw new Error(frError(error));
    },

    async myProgress() {
      if (!profile) return [];
      const { data, error } = await client.from('experiment_progress').select('*').eq('user_id', profile.id);
      if (error) throw new Error(frError(error));
      return data || [];
    },

    // Enseignant : tous les élèves et toute la progression
    async teacherOverview() {
      const [p, g] = await Promise.all([
        client.from('profiles').select('id, full_name, massar, avatar, level, role, created_at').order('full_name'),
        client.from('experiment_progress').select('*')
      ]);
      if (p.error) throw new Error(frError(p.error));
      if (g.error) throw new Error(frError(g.error));
      return { students: (p.data || []).filter(s => s.role === 'eleve'), progress: g.data || [] };
    }
  };
  window.Backend = Backend;
})();
