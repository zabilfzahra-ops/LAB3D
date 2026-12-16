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
  const massarEmail = m => `${String(m).trim().toLowerCase().replace(/[^a-z0-9]/g, '')}@eleves.lab3d.ma`;

  function frError(e) {
    const m = (e && (e.message || e.error_description)) || String(e);
    if (/Invalid login credentials/i.test(m)) return 'Code Massar ou mot de passe incorrect.';
    if (/already registered|already exists|duplicate/i.test(m)) return 'Un compte existe déjà avec ce code Massar. Connecte‑toi.';
    if (/at least 6|Password should be/i.test(m)) return 'Le mot de passe doit avoir au moins 6 caractères.';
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

    async register({ name, massar, email, password, avatar }) {
      const { data, error } = await client.auth.signUp({
        email: massarEmail(massar), password,
        options: { data: { full_name: name, massar, contact_email: email || '', avatar: avatar || '👦🏽' } }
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

    async logout() { if (client) await client.auth.signOut(); profile = null; },

    async updateAvatar(avatar) {
      if (!profile) return;
      const { error } = await client.from('profiles').update({ avatar }).eq('id', profile.id);
      if (error) throw new Error(frError(error));
      profile.avatar = avatar;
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
      return { students: (p.data || []).filter(s => s.role !== 'enseignant'), progress: g.data || [] };
    }
  };
  window.Backend = Backend;
})();
