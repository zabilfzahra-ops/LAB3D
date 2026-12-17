/*
 * Lab3D — Expériences interactives du primaire (moteur : js/lab-kit.js)
 *   2AP  flotte    يطفو أم يغوص؟ – Flotte ou coule ?
 *   3AP  melanges  الخلائط والترشيح – Mélanges, décantation, filtration
 *   4AP  conducteur موصل أم عازل؟ – Conducteur ou isolant ?
 *   5AP  dissolution الذوبان – La dissolution
 *   6AP  bougie    مكونات الهواء – La composition de l'air
 */
(function () {
  const E = window.LabExperiments = window.LabExperiments || {};
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pick = (api, land, port) => (api.portrait ? port : land);
  const KM = window.KitModels;

  /* ================================================================== */
  /* 2AP — Flotte ou coule ?                                            */
  /* ================================================================== */
  E.flotte = {
    steps: [
      { ar: 'أضع الأشياء الستة في الماء', fr: 'Je lâche les 6 objets dans l\'eau' },
      { ar: 'أملأ القارورة بالماء وأعيد التجربة', fr: 'Je remplis la bouteille et je la reteste' },
      { ar: 'أصنع قاربا من العجين وأجربه', fr: 'Je fais une barque en pâte à modeler et je la teste' }
    ],
    intro: ['اسحب كل شيء وضعه في حوض الماء. هل يطفو أم يغوص؟', 'Fais glisser chaque objet dans le bac d\'eau. Flotte‑t‑il ou coule‑t‑il ?'],
    camera: { landscape: { pos: [0, 3.4, 4.8], target: [0, -0.5, 0.1], fov: 42 }, portrait: { pos: [0, 6.2, 4.6], target: [0, -0.7, 0.2], fov: 52 } },

    build(api) {
      const { M, TABLE_Y } = api;
      const s = api.state;
      s.tested = {}; s.slots = 0;
      const W = api.portrait ? 1.5 : 1.9, D = 0.95, H = 0.75;
      s.waterY = TABLE_Y + 0.55; s.floorY = TABLE_Y + 0.04; s.W = W;

      // Aquarium
      const tank = KM.tank(W, D, H, 0.55);
      tank.add(api.proxy(Math.max(W, D) / 2, H, H / 2));
      tank.position.copy(api.at([0, pick(api, 0.15, -0.55)]));
      api.target(tank, 'tank', { radius: W / 2 + 0.1 });
      s.tank = tank; s.surf = tank.userData.surf;

      // Objets à tester (origine = bas de l'objet)
      const mk = { cork: KM.cork, key: () => KM.key(), apple: KM.apple, stone: KM.stone, bottle: KM.bottle, clay: () => KM.clay('#8b5cf6') };
      const info = {
        cork: ['فلين', 'Bouchon', true, 0.25], key: ['مفتاح', 'Clé', false], apple: ['تفاحة', 'Pomme', true, 0.55],
        stone: ['حجر', 'Caillou', false], bottle: ['قارورة فارغة', 'Bouteille vide', true, 0.3], clay: ['كرة عجين', 'Boule de pâte', false]
      };
      s.info = info;
      const spots = api.portrait
        ? { cork: [-1.35, 0.5], key: [-0.5, 0.55], apple: [0.45, 0.55], stone: [1.3, 0.5], bottle: [-1.5, 1.85], clay: [1.5, 1.85] }
        : { cork: [-2.1, -0.7], key: [-1.9, 0.35], apple: [-1.8, 1.35], stone: [1.9, -0.7], bottle: [2.0, 0.4], clay: [1.75, 1.35] };
      Object.keys(mk).forEach(id => {
        const o = mk[id]();
        o.add(api.proxy(0.26, 0.5, 0.18));
        api.shadows(o);
        o.position.copy(api.at(spots[id]));
        api.tool(o, id);
      });

      // Cruche d'eau (pour remplir la bouteille)
      const jug = KM.jug(); jug.add(api.proxy(0.3, 0.6, 0.3));
      jug.position.copy(api.at(pick(api, [0.65, 1.55], [-0.6, 1.95])));
      api.target(jug, 'jug', { radius: 0.45 });

      // Planche à modeler
      const board = KM.board(0.7, 0.5); board.add(api.proxy(0.4, 0.2, 0.05));
      const lab = api.labelSprite('عجين · Pâte'); lab.position.set(0, 0.3, 0); lab.scale.set(0.6, 0.19, 1); board.add(lab);
      board.position.copy(api.at(pick(api, [-0.65, 1.55], [0.5, 1.95])));
      api.target(board, 'board', { radius: 0.45 });

      api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Objet · الشيء', 'Résultat · النتيجة'], rows: [] });
    },

    hint(api) {
      const s = api.state;
      if (api.step === 0) { const id = ['cork', 'key', 'apple', 'stone', 'bottle', 'clay'].find(k => !s.tested[k]); return id ? api.item(id) : null; }
      if (api.step === 1) return s.bottleFull ? api.item('bottle') : api.item('bottle');
      if (api.step === 2) return api.item('clay');
      return null;
    },

    onDrop(tool, target, api) {
      const s = api.state, id = tool.userData.kit.id, tid = target.userData.kit.id;
      if (tid === 'jug') {
        if (id !== 'bottle' || api.step < 1) { api.wrong('جرب أولا كل الأشياء في الحوض', 'teste d\'abord tous les objets dans le bac'); return false; }
        api.busy(true);
        const jug = api.item('jug');
        api.tl({ onComplete: () => { api.busy(false); s.bottleFull = true; tool.userData.fill.visible = true; api.setHome(tool); api.returnHome(tool); api.say('القارورة مملوءة الآن. ضعها في الحوض!', 'La bouteille est pleine. Remets‑la dans le bac !'); } })
          .to(tool.position, { x: jug.position.x + 0.05, z: jug.position.z, y: api.TABLE_Y + 0.65, duration: 0.4 })
          .to(tool.position, { y: api.TABLE_Y + 0.08, duration: 0.6 })
          .add(() => { tool.userData.fill.visible = true; })
          .to(tool.position, { y: api.TABLE_Y + 0.7, duration: 0.4 });
        // la bouteille sort du bac : nouvelle « maison » sur la table
        tool.userData.home = api.at(pick(api, [1.05, 0.95], [-1.2, 1.55]));
        return true;
      }
      if (tid === 'board') {
        if (id !== 'clay' || api.step < 2) { api.wrong('هذه اللوحة لتشكيل العجين لاحقا', 'cette planche sert plus tard à modeler la pâte'); return false; }
        api.busy(true);
        tool.userData.home = target.position.clone().add(V3(0, 0.04, 0));
        api.tl({ onComplete: () => { api.busy(false); api.setHome(tool); s.boat = true; api.say('صنعت قاربا! ضعه في الحوض', 'Tu as fait une barque ! Pose‑la dans le bac'); } })
          .to(tool.position, { x: target.position.x, z: target.position.z, y: api.TABLE_Y + 0.06, duration: 0.4 })
          .to(tool.userData.ball.scale, { x: 1.6, y: 0.3, z: 1.6, duration: 0.5, ease: 'power2.in' })
          .add(() => { tool.userData.ball.visible = false; tool.userData.boat.visible = true; })
          .from(tool.userData.boat.scale, { x: 0.5, y: 0.1, z: 0.5, duration: 0.5, ease: 'back.out(2)' });
        return true;
      }
      if (tid !== 'tank') return false;
      // --- Dépôt dans le bac ---
      let floats = s.info[id][2], sub = s.info[id][3] || 0.3;
      if (id === 'bottle' && s.bottleFull) floats = false;
      if (id === 'clay' && s.boat) { floats = true; sub = 0.25; }
      api.busy(true);
      const n = s.slots++ % 8;
      const x = s.tank.position.x + (-s.W / 2 + 0.25 + (n % 4) * ((s.W - 0.5) / 3));
      const z = s.tank.position.z + (n < 4 ? -0.2 : 0.2);
      const objH = new THREE.Box3().setFromObject(tool).getSize(new THREE.Vector3()).y;
      const endY = floats ? s.waterY - objH * sub : s.floorY;
      tool.userData.floatY = floats ? endY : null;
      api.tl({
        onComplete: () => {
          api.busy(false);
          tool.userData.home = V3(x, endY, z);
          tool.userData.kit.lift = s.waterY - endY + 0.4;
          record(api, id, floats);
        }
      })
        .to(tool.position, { x, z, y: s.waterY + 0.35, duration: 0.35 })
        .to(tool.position, { y: floats ? endY - 0.08 : endY, duration: floats ? 0.45 : 1.1, ease: floats ? 'power2.in' : 'power1.in' })
        .to(tool.position, { y: endY, duration: floats ? 0.5 : 0.01, ease: 'elastic.out(1,0.4)' });
      splash(api, x, z);
      return true;
    },

    update(dt, t, api) {
      const s = api.state;
      api.root.children.forEach((o, i) => {
        if (o.userData.floatY != null && o.userData.kit && !o.userData.dragging && Math.abs(o.position.y - o.userData.floatY) < 0.05 && o.position.distanceTo(o.userData.home) < 0.05)
          o.position.y = o.userData.floatY + Math.sin(t * 2 + i) * 0.012;
      });
      if (s.drops) s.drops.step(dt, 6);
      if (s.surf) KM.ripple(s.surf, t);
    }
  };

  function splash(api, x, z) {
    const s = api.state;
    if (!s.drops) s.drops = api.particles(40, 0x93c5fd, 0.025);
    setTimeout(() => { if (!s.drops) return; for (let i = 0; i < 14; i++) s.drops.emit(V3(x, s.waterY + 0.02, z), V3(0, 1.2 + Math.random(), 0), 0.15, s.waterY, 1); }, 380);
  }

  function record(api, id, floats) {
    const s = api.state;
    const name = id === 'bottle' && s.bottleFull ? ['قارورة مملوءة', 'Bouteille pleine'] : id === 'clay' && s.boat ? ['قارب عجين', 'Barque en pâte'] : [s.info[id][0], s.info[id][1]];
    const res = floats ? '🟦 يطفو · flotte' : '⬇️ يغوص · coule';
    const rows = api.state.rows = api.state.rows || [];
    const key = name[1];
    const ex = rows.find(r => r[0].includes(key)); const cell = `${key} · <span dir="rtl">${name[0]}</span>`;
    if (ex) ex[1] = res; else rows.push([cell, res]);
    api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Objet · الشيء', 'Résultat · النتيجة'], rows });
    api.say(floats ? `${name[0]}: يطفو فوق الماء` : `${name[0]}: يغوص إلى القاع`, floats ? `${name[1]} : flotte !` : `${name[1]} : coule au fond !`);
    if (api.step === 0) {
      s.tested[id] = true;
      if (Object.keys(s.tested).length >= 6) {
        api.completeStep();
        api.say('جربت كل الأشياء! الآن املأ القارورة بماء الإبريق ثم ضعها في الحوض', 'Tous testés ! Maintenant remplis la bouteille avec la cruche puis remets‑la dans le bac');
      }
    } else if (api.step === 1 && id === 'bottle' && s.bottleFull) {
      api.completeStep();
      api.say('القارورة المملوءة تغوص! الآن ضع كرة العجين على اللوحة لتصنع قاربا', 'La bouteille pleine coule ! Pose la boule de pâte sur la planche pour faire une barque');
    } else if (api.step === 2 && id === 'clay' && s.boat) {
      api.done('رائع! 🎉 الشيء يطفو أو يغوص حسب مادته وشكله. نفس العجين: الكرة تغوص والقارب يطفو.', 'Bravo ! 🎉 Un objet flotte ou coule selon sa matière et sa forme. La même pâte : en boule elle coule, en barque elle flotte.');
      api.completeStep();
    }
  }

  /* ================================================================== */
  /* 3AP — Mélanges, décantation, filtration                            */
  /* ================================================================== */
  E.melanges = {
    steps: [
      { ar: 'أضع الملح في الكأس الأولى', fr: 'Je verse le sel dans le bécher 1' },
      { ar: 'أضع الرمل في الكأس الثانية', fr: 'Je verse le sable dans le bécher 2' },
      { ar: 'أحرك الخليط بالملعقة', fr: 'Je mélange avec la cuillère' },
      { ar: 'أترك الخليط يرتاح (الترسيب)', fr: 'Je laisse reposer (décantation)' },
      { ar: 'أضع ورق الترشيح في القمع', fr: 'Je place le papier filtre dans l\'entonnoir' },
      { ar: 'أصب الماء المتسخ في القمع', fr: 'Je verse l\'eau boueuse dans l\'entonnoir' }
    ],
    intro: ['اسحب علبة الملح إلى الكأس الأولى', 'Fais glisser le pot de sel jusqu\'au bécher 1'],
    camera: { landscape: { pos: [0, 3.3, 4.8], target: [0, -0.4, 0.1], fov: 42 }, portrait: { pos: [0, 6.0, 4.8], target: [0, -0.6, 0.2], fov: 52 } },

    build(api) {
      const { M, TABLE_Y } = api, s = api.state;
      const P = api.portrait;
      const A = api.beaker({ level: 0.6, color: 0x9fd5ff, opacity: 0.45 });
      A.position.copy(api.at(P ? [-0.9, -0.2] : [-1.5, -0.1])); api.target(A, 'A', { radius: 0.5 });
      const la = api.labelSprite('1'); la.scale.set(0.3, 0.1, 1); la.position.y = 0.8; A.add(la);
      const B = api.beaker({ level: 0.6, color: 0x9fd5ff, opacity: 0.45 });
      B.position.copy(api.at(P ? [0.15, -0.2] : [-0.3, -0.1])); api.target(B, 'B', { radius: 0.5, lift: 0.9 });
      const lb = api.labelSprite('2'); lb.scale.set(0.3, 0.1, 1); lb.position.y = 0.8; B.add(lb);
      // sédiment au fond de B
      const sed = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 32), M.std(0xffffff, { map: KM.T.sand(), roughness: 1 }));
      sed.geometry.translate(0, 0.5, 0); sed.position.y = 0.012; sed.scale.y = 0.001; sed.visible = false; B.add(sed);
      s.A = A; s.B = B; s.sed = sed;

      // Support + entonnoir + bécher de récupération
      const stand = KM.standFunnel();
      const paper = KM.filterCone();
      paper.rotation.x = Math.PI; paper.position.y = 0.55 + 0.4; paper.visible = false;
      const mud = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.12, 20), M.std(0xb08a55, { map: KM.T.sand(), roughness: 1 })); mud.rotation.x = Math.PI; mud.position.y = 0.55 + 0.3; mud.visible = false;
      const cup = api.beaker({ r: 0.24, h: 0.45, level: 0, color: 0xa5d8ff, opacity: 0.4 }); cup.position.y = 0.04;
      cup.children.filter(c => c.userData.isProxy).forEach(c => cup.remove(c));
      stand.add(paper, mud, cup, api.proxy(0.4, 1.4, 0.7));
      api.shadows(stand);
      stand.position.copy(api.at(P ? [1.3, -0.5] : [1.5, -0.4]));
      api.target(stand, 'funnel', { radius: 0.55 });
      s.paper = paper; s.mud = mud; s.cup = cup; s.stand = stand;

      // Outils
      const salt = api.productJar(0xffffff, 'ملح', 'SEL'); salt.position.copy(api.at(P ? [-1.3, 1.4] : [-2.2, 1.0])); api.tool(salt, 'salt');
      const sand = api.productJar(0xd6b46f, 'رمل', 'SABLE', true); sand.position.copy(api.at(P ? [-0.45, 1.5] : [-1.4, 1.45])); api.tool(sand, 'sand');
      const sp = api.spoon(); sp.position.copy(api.at(P ? [0.5, 1.5] : [-0.3, 1.5])); sp.rotation.y = -0.4; api.tool(sp, 'spoon');
      const fp = new THREE.Group();
      const disc = KM.filterDisc();
      const fl = api.labelSprite('ورق الترشيح · Filtre'); fl.scale.set(0.8, 0.25, 1); fl.position.y = 0.25;
      fp.add(disc, fl, api.proxy(0.3, 0.2, 0.05));
      fp.position.copy(api.at(P ? [1.35, 1.4] : [0.9, 1.45])); api.tool(fp, 'filter');
      s.grains = api.particles(80, 0xffffff, 0.018, 'box');
      s.sandG = api.particles(80, 0xd6b46f, 0.02);
      s.stream = api.particles(60, 0x8db7d8, 0.02);
      api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Mélange · الخليط', 'Ce que je vois · ما ألاحظ'], rows: [] });
      s.rows = [];
    },

    hint(api) {
      return [api.item('salt'), api.item('sand'), api.item('spoon'), null, api.item('filter'), api.item('B')][api.step] || null;
    },

    overlay(api) {
      if (api.step !== 3) return '';
      return `<div class="ov-row"><button class="ov-btn main" onclick="LabKit.action('wait')">⏳ <span>انتظر · Attendre 10 min</span></button></div>`;
    },

    actions: {
      wait(api) {
        const s = api.state; if (api.step !== 3 || s.waiting) return;
        s.waiting = true;
        const liq = s.B.userData.liquid.material;
        s.sed.visible = true;
        api.tl({ onComplete: () => {
          s.rows.push(['Sable + eau, après repos', 'Le sable tombe au fond · الرمل يترسب في القاع']);
          api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Mélange · الخليط', 'Ce que je vois · ما ألاحظ'], rows: s.rows });
          api.say('الرمل ترسب في القاع: هذا هو الترسيب. الآن ضع ورق الترشيح في القمع', 'Le sable est tombé au fond : c\'est la décantation. Place maintenant le papier filtre dans l\'entonnoir');
          api.completeStep();
        } })
          .to(s.sed.scale, { y: 0.06, duration: 2.2, ease: 'power1.out' })
          .to(liq.color, { r: 0.75, g: 0.72, b: 0.6, duration: 2.2 }, '<')
          .to(liq, { opacity: 0.5, duration: 2.2 }, '<');
      }
    },

    onDrop(tool, target, api) {
      const s = api.state, id = tool.userData.kit.id, tid = target.userData.kit.id;
      const st = api.step;
      const need = [['salt', 'A'], ['sand', 'B'], ['spoon', 'B'], [null, null], ['filter', 'funnel'], ['B', 'funnel']][st];
      if (!need || id !== need[0] || tid !== need[1]) {
        const m = [['ضع الملح في الكأس 1', 'mets le sel dans le bécher 1'], ['ضع الرمل في الكأس 2', 'mets le sable dans le bécher 2'], ['حرك الكأس 2 بالملعقة', 'remue le bécher 2 avec la cuillère'], ['اضغط على «انتظر»', 'appuie sur « Attendre »'], ['ضع ورق الترشيح في القمع', 'place le papier filtre dans l\'entonnoir'], ['اسحب الكأس 2 إلى القمع', 'fais glisser le bécher 2 vers l\'entonnoir']][st];
        api.wrong(m[0], m[1]); return false;
      }
      api.busy(true);
      const tp = target.position;
      if (st === 0 || st === 1) {
        const g = st === 0 ? s.grains : s.sandG;
        api.tl({ onComplete: () => { api.busy(false); api.returnHome(tool); afterPour(api, st); } })
          .to(tool.position, { x: tp.x - 0.25, z: tp.z, y: api.TABLE_Y + 0.85, duration: 0.4 })
          .to(tool.rotation, { z: -2.0, duration: 0.35 })
          .add(() => { s.pour = { g, x: tp.x - 0.08, z: tp.z, t: 1.2, floor: api.TABLE_Y + 0.05 + 0.6 * 0.6 * 0.95 }; })
          .to({}, { duration: 1.3 })
          .to(tool.rotation, { z: 0, duration: 0.3 });
        return true;
      }
      if (st === 2) {
        const liq = s.B.userData.liquid.material;
        api.tl({ onComplete: () => { api.busy(false); api.returnHome(tool);
          s.rows.push(['Sable + eau, remué', 'L\'eau est trouble · الماء عكر']);
          api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Mélange · الخليط', 'Ce que je vois · ما ألاحظ'], rows: s.rows });
          api.say('الماء أصبح عكرا. اضغط على «انتظر» لترى ما يحدث', 'L\'eau est devenue trouble. Appuie sur « Attendre » pour voir ce qui se passe');
          api.completeStep(); } })
          .to(tool.position, { x: tp.x - 0.15, z: tp.z, y: api.TABLE_Y + 0.75, duration: 0.35 })
          .to(tool.rotation, { z: -1.2, duration: 0.25 })
          .to(tool.rotation, { y: tool.rotation.y + Math.PI * 6, duration: 1.6, ease: 'none' })
          .to(liq.color, { r: 0.62, g: 0.5, b: 0.32, duration: 1.2 }, '<')
          .to(liq, { opacity: 0.85, duration: 1.2 }, '<')
          .to(tool.rotation, { z: 0, duration: 0.25 });
        return true;
      }
      if (st === 4) {
        api.tl({ onComplete: () => { api.busy(false); tool.visible = false; tool.userData.kit.disabled = true; s.paper.visible = true;
          api.say('ورق الترشيح في مكانه. الآن اسحب الكأس 2 وصب الماء في القمع', 'Le filtre est en place. Fais glisser le bécher 2 et verse l\'eau dans l\'entonnoir');
          s.B.userData.kit.draggable = true; s.B.userData.kit.target = false; api.setHome(s.B); api.completeStep(); } })
          .to(tool.position, { x: tp.x, z: tp.z, y: api.TABLE_Y + 1.4, duration: 0.45 })
          .to(tool.scale, { x: 0.3, y: 0.3, z: 0.3, duration: 0.3 });
        return true;
      }
      if (st === 5) {
        const B = s.B, lvl = { v: B.userData.level }, cup = { v: 0 };
        api.tl({ onComplete: () => { api.busy(false); api.returnHome(B);
          s.rows.push(['Après filtration', 'Eau claire en bas, sable sur le filtre · ماء صاف والرمل فوق الورق']);
          api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Mélange · الخليط', 'Ce que je vois · ما ألاحظ'], rows: s.rows });
          api.done('رائع! 🎉 الملح ذاب في الماء (خليط متجانس). الرمل لم يذب: ترسب في القاع، والورق حجزه وترك الماء الصافي يمر.', 'Bravo ! 🎉 Le sel s\'est dissous (mélange homogène). Le sable ne se dissout pas : il tombe au fond, et le filtre le retient en laissant passer l\'eau claire.');
          api.completeStep(); } })
          .to(B.position, { x: tp.x - 0.45, z: tp.z, y: api.TABLE_Y + 1.15, duration: 0.5 })
          .to(B.rotation, { z: -1.6, duration: 0.5 })
          .add(() => { s.mud.visible = true; s.mud.scale.setScalar(0.1); s.streamOn = 2.2; })
          .to(lvl, { v: 0.05, duration: 2.2, onUpdate: () => api.setLevel(B, lvl.v) })
          .to(s.mud.scale, { x: 1, y: 1, z: 1, duration: 2.2 }, '<')
          .to(cup, { v: 0.55, duration: 2.4, onUpdate: () => api.setLevel(s.cup, cup.v) }, '<0.3')
          .to(B.rotation, { z: 0, duration: 0.4 });
        return true;
      }
      return false;
    },

    update(dt, t, api) {
      const s = api.state;
      if (s.pour && s.pour.t > 0) {
        s.pour.t -= dt;
        for (let i = 0; i < 3; i++) s.pour.g.emit(V3(s.pour.x, api.TABLE_Y + 0.75, s.pour.z), V3(0.1, -0.5, 0), 0.08, s.pour.floor, 2);
      }
      s.grains && s.grains.step(dt, 6); s.sandG && s.sandG.step(dt, 6);
      if (s.streamOn > 0) {
        s.streamOn -= dt;
        const p = s.stand.position;
        s.stream.emit(V3(p.x, api.TABLE_Y + 1.12, p.z), V3(0, -0.3, 0), 0.05, api.TABLE_Y + 1.0, 1);
        s.stream.emit(V3(p.x, api.TABLE_Y + 0.55, p.z), V3(0, -0.5, 0), 0.01, api.TABLE_Y + 0.1, 1);
      }
      s.stream && s.stream.step(dt, 6);
    }
  };

  function afterPour(api, st) {
    const s = api.state;
    if (st === 0) {
      // le sel disparaît : l'eau reste claire
      s.rows.push(['Sel + eau', 'Le sel disparaît, l\'eau reste claire · الملح يذوب']);
      api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Mélange · الخليط', 'Ce que je vois · ما ألاحظ'], rows: s.rows });
      api.say('أين ذهب الملح؟ لقد ذاب في الماء! الآن ضع الرمل في الكأس 2', 'Où est passé le sel ? Il s\'est dissous dans l\'eau ! Mets maintenant le sable dans le bécher 2');
    } else {
      const liq = s.B.userData.liquid.material;
      api.tween(liq.color, { r: 0.7, g: 0.62, b: 0.45, duration: 0.8 });
      api.tween(liq, { opacity: 0.75, duration: 0.8 });
      s.sed.visible = true; s.sed.scale.y = 0.02;
      s.rows.push(['Sable + eau', 'Le sable ne disparaît pas · الرمل لا يذوب']);
      api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Mélange · الخليط', 'Ce que je vois · ما ألاحظ'], rows: s.rows });
      api.say('الرمل لم يختف! حرك الكأس 2 بالملعقة', 'Le sable n\'a pas disparu ! Remue le bécher 2 avec la cuillère');
    }
    api.completeStep();
  }

  /* ================================================================== */
  /* 4AP — Conducteur ou isolant ?                                       */
  /* ================================================================== */
  E.conducteur = {
    steps: [
      { ar: 'أتحقق أن الدارة تعمل', fr: 'Je vérifie que le circuit marche' },
      { ar: 'أختبر الأشياء الستة بين الملقطين', fr: 'Je teste les 6 objets entre les pinces' }
    ],
    intro: ['المس الملقطين ليتلامسا. هل يضيء المصباح؟', 'Touche les pinces pour les faire se toucher. La lampe s\'allume‑t‑elle ?'],
    camera: { landscape: { pos: [0, 3.0, 4.4], target: [0, -0.5, 0.2], fov: 42 }, portrait: { pos: [0, 5.6, 4.4], target: [0, -0.7, 0.3], fov: 52 } },

    build(api) {
      const { M, TABLE_Y } = api, s = api.state;
      const P = api.portrait;
      const board = new THREE.Group();
      const wood = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.2), M.std(0xffffff, { map: KM.T.plywood(), roughness: 0.8 })); wood.position.y = 0.04; board.add(wood);
      // Piles
      const bat = KM.batteryHolder(); bat.position.set(-0.6, 0.08, -0.25); board.add(bat);
      // Ampoule sur sa douille
      const bulbG = KM.bulb(); bulbG.position.set(0.6, 0.08, -0.25); board.add(bulbG);
      s.bulbMat = bulbG.userData.glassMat; s.fil = bulbG.userData.fil; s.light = bulbG.userData.light;
      // Fils
      const wire = (pts, color) => {
        const curve = new THREE.CatmullRomCurve3(pts.map(p => V3(...p)));
        return new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.018, 8), M.std(color, { roughness: 0.4 }));
      };
      board.add(wire([[-0.31, 0.24, -0.37], [-0.1, 0.14, -0.3], [0.3, 0.1, -0.2], [0.5, 0.12, -0.19]], 0xdc2626));
      board.add(wire([[-0.89, 0.24, -0.13], [-0.98, 0.1, 0.2], [-0.5, 0.1, 0.36], [-0.32, 0.13, 0.32]], 0x111827));
      board.add(wire([[0.7, 0.12, -0.19], [0.92, 0.1, 0.1], [0.55, 0.1, 0.36], [0.32, 0.13, 0.32]], 0x111827));
      // Pinces crocodile
      const clip = (side) => { const g = KM.clip(side < 0 ? 0xdc2626 : 0x111827, -side); g.position.set(side * 0.24, 0.13, 0.32); return g; };
      s.clipL = clip(-1); s.clipR = clip(1); board.add(s.clipL, s.clipR);
      board.add(api.proxy(0.4, 0.3, 0.15));
      const gap = new THREE.Group(); gap.add(api.proxy(0.35, 0.3, 0.15)); gap.position.set(0, 0, 0.32); board.add(gap);
      api.shadows(board);
      board.position.copy(api.at([0, P ? -0.3 : -0.2]));
      api.root.add(board);
      api.target(gap, 'gap', { radius: 0.55 });
      s.board = board;

      const mk = { key: () => KM.key(0.85), pencil: KM.pencil, eraser: KM.eraser, ruler: KM.ruler, coin: KM.coin, wood: KM.stick };
      s.info = { key: ['مفتاح', 'Clé en métal', true], pencil: ['قلم رصاص (الرأس)', 'Mine de crayon', true], eraser: ['ممحاة', 'Gomme', false], ruler: ['مسطرة بلاستيكية', 'Règle en plastique', false], coin: ['قطعة نقدية', 'Pièce de monnaie', true], wood: ['عود خشبي', 'Bâton en bois', false] };
      const spots = P ? { key: [-1.3, 1.0], pencil: [-0.45, 1.15], eraser: [0.45, 1.15], ruler: [1.3, 1.0], coin: [-0.8, 1.75], wood: [0.8, 1.75] }
        : { key: [-1.6, 0.0], pencil: [-1.7, 0.8], eraser: [-1.0, 1.35], ruler: [1.6, 0.0], coin: [1.7, 0.8], wood: [1.0, 1.35] };
      Object.keys(mk).forEach(id => { const o = mk[id](); o.add(api.proxy(0.28, 0.25, 0.08)); api.shadows(o); o.position.copy(api.at(spots[id])); api.tool(o, id); });
      s.tested = {}; s.rows = [];
      api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Objet · الشيء', 'Lampe · المصباح', 'Donc · إذن'], rows: [] });
    },

    hint(api) {
      if (api.step === 0) return api.state.board;
      const id = ['key', 'pencil', 'eraser', 'ruler', 'coin', 'wood'].find(k => !api.state.tested[k]);
      return id ? api.item(id) : null;
    },

    onTap(item, api) {
      const s = api.state;
      if (api.step !== 0 || !item || item.userData.kit.id !== 'gap') return;
      api.busy(true);
      api.tl({ onComplete: () => { api.busy(false); api.completeStep();
        api.say('المصباح يضيء: الدارة تعمل! الآن ضع كل شيء بين الملقطين', 'La lampe s\'allume : le circuit marche ! Pose maintenant chaque objet entre les pinces'); } })
        .to(s.clipL.position, { x: -0.11, duration: 0.3 })
        .to(s.clipR.position, { x: 0.11, duration: 0.3 }, '<')
        .add(() => lamp(api, true))
        .to({}, { duration: 1.1 })
        .add(() => lamp(api, false))
        .to(s.clipL.position, { x: -0.24, duration: 0.3 })
        .to(s.clipR.position, { x: 0.24, duration: 0.3 }, '<');
    },

    onDrop(tool, target, api) {
      const s = api.state;
      if (target.userData.kit.id !== 'gap') return false;
      if (api.step === 0) { api.wrong('المس الملقطين أولا لتتأكد أن الدارة تعمل', 'touche d\'abord les pinces pour vérifier le circuit'); return false; }
      const id = tool.userData.kit.id, inf = s.info[id];
      const gp = target.getWorldPosition(new THREE.Vector3());
      api.busy(true);
      api.tl({ onComplete: () => {
        api.busy(false); lamp(api, false); api.returnHome(tool);
        s.tested[id] = true;
        const ex = s.rows.find(r => r[0].startsWith(inf[1]));
        const row = [`${inf[1]} · <span dir="rtl">${inf[0]}</span>`, inf[2] ? '💡 Allumée' : '⚫ Éteinte', inf[2] ? 'Conducteur · موصل' : 'Isolant · عازل'];
        if (!ex) s.rows.push(row);
        api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Objet · الشيء', 'Lampe · المصباح', 'Donc · إذن'], rows: s.rows });
        if (Object.keys(s.tested).length >= 6 && api.step === 1) {
          api.done('رائع! 🎉 المعادن ورأس قلم الرصاص موصلة للكهرباء. البلاستيك والخشب والمطاط عازلة، لهذا تغطى الأسلاك بالبلاستيك لحمايتنا.', 'Bravo ! 🎉 Les métaux et la mine du crayon sont conducteurs. Le plastique, le bois et le caoutchouc sont isolants : c\'est pour ça que les fils sont entourés de plastique pour nous protéger.');
          api.completeStep();
        }
      } })
        .to(tool.position, { x: gp.x, z: gp.z, y: api.TABLE_Y + 0.15, duration: 0.4 })
        .to(tool.rotation, { x: 0, y: 0, z: 0, duration: 0.2 }, '<')
        .add(() => {
          lamp(api, inf[2]);
          api.say(inf[2] ? `${inf[0]}: المصباح يضيء ✨ إنه موصل` : `${inf[0]}: المصباح لا يضيء. إنه عازل`, inf[2] ? `${inf[1]} : la lampe s'allume, c'est un conducteur` : `${inf[1]} : la lampe reste éteinte, c'est un isolant`);
        })
        .to({}, { duration: 1.4 });
      return true;
    }
  };

  function lamp(api, on) {
    const s = api.state;
    api.tween(s.light, { intensity: on ? 2.2 : 0, duration: 0.25 });
    s.bulbMat.emissive.setHex(on ? 0xffd166 : 0x000000);
    s.bulbMat.emissiveIntensity = on ? 1.4 : 0;
    s.bulbMat.opacity = on ? 0.9 : 0.45;
    s.fil.material.emissive.setHex(on ? 0xffaa00 : 0x000000);
  }

  /* ================================================================== */
  /* 5AP — La dissolution                                                */
  /* ================================================================== */
  E.dissolution = {
    steps: [
      { ar: 'أضع قطعة سكر في كل كأس', fr: 'Je mets un sucre dans chaque verre' },
      { ar: 'أضع قطعة في الماء البارد وأحركها', fr: 'Je mets un sucre dans l\'eau froide et je remue' },
      { ar: 'أضع السكر المسحوق في الماء البارد', fr: 'Je verse du sucre en poudre dans l\'eau froide' }
    ],
    intro: ['اسحب قطعة سكر إلى كل كأس، وراقب الوقت', 'Fais glisser un morceau de sucre dans chaque verre et regarde le temps'],
    camera: { landscape: { pos: [0, 3.1, 4.6], target: [0, -0.3, 0.1], fov: 42 }, portrait: { pos: [0, 5.8, 4.6], target: [0, -0.6, 0.2], fov: 52 } },

    build(api) {
      const { M } = api, s = api.state;
      const P = api.portrait;
      const temps = [['cold', 'باردة 10°', 'Froide 10 °C', 0x7dd3fc, 60], ['warm', 'فاترة 40°', 'Tiède 40 °C', 0xa5f3fc, 30], ['hot', 'ساخنة 70°', 'Chaude 70 °C', 0xfecaca, 12]];
      const xs = P ? [-1.05, 0, 1.05] : [-1.4, 0, 1.4];
      s.glasses = {};
      temps.forEach((tp, i) => {
        const b = KM.tumbler({ r: 0.3, h: 0.66, color: tp[3], opacity: 0.4 });
        b.add(api.proxy(0.42, 0.75, 0.35)); api.setLevel(b, 0.72);
        const th = KM.thermometer([0.15, 0.55, 0.95][i], [0x2563eb, 0x0d9488, 0xdc2626][i]); th.position.set(0.18, 0.08, -0.08); b.add(th);
        b.position.copy(api.at([xs[i], -0.2]));
        const lab = api.labelSprite(`${tp[1]} · ${tp[2]}`, i === 0 ? 'rgba(2,132,199,.9)' : i === 1 ? 'rgba(13,148,136,.9)' : 'rgba(220,38,38,.9)');
        lab.position.y = i === 1 ? 1.2 : 0.95; lab.scale.set(0.95, 0.22, 1); b.add(lab);
        api.target(b, tp[0], { radius: 0.48 });
        s.glasses[tp[0]] = { b, time: tp[4], name: [tp[1], tp[2]] };
      });
      // boîte de sucres
      const box = KM.sugarBox(); box.add(api.proxy(0.32, 0.35, 0.15));
      const bl = api.labelSprite('قطع السكر · Sucres'); bl.scale.set(0.8, 0.16, 1); bl.position.y = 0.42; box.add(bl);
      api.shadows(box); box.position.copy(api.at(P ? [-1.1, 1.35] : [-1.9, 1.0])); api.tool(box, 'cube');
      const powder = api.productJar(0xffffff, 'سكر مسحوق', 'POUDRE'); powder.position.copy(api.at(P ? [0, 1.5] : [-0.8, 1.45])); api.tool(powder, 'powder');
      const sp = api.spoon(); sp.position.copy(api.at(P ? [1.1, 1.4] : [1.9, 1.0])); sp.rotation.y = -0.5; api.tool(sp, 'spoon');
      s.cubeGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
      s.cubeMat = M.std(0xffffff, { roughness: 0.9 });
      s.active = []; s.rows = []; s.done = {};
      s.steam = api.particles(30, 0xffffff, 0.03);
      s.steam.mat.transparent = true; s.steam.mat.opacity = 0.35;
      s.powderG = api.particles(60, 0xffffff, 0.014, 'box');
      api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Essai · التجربة', 'Temps · الوقت'], rows: [] });
    },

    overlay(api) {
      const s = api.state;
      if (!s.active || !s.active.length) return '';
      return `<div class="day-card"><div class="day-num">⏱️ ${s.active.map(a => `${a.label}: ${Math.floor(a.el || 0)} s`).join(' · ')}</div></div>`;
    },

    hint(api) {
      const s = api.state;
      if (api.step === 0) return api.item('cube');
      if (api.step === 1) return s.stirWait ? api.item('spoon') : api.item('cube');
      if (api.step === 2) return api.item('powder');
      return null;
    },

    onDrop(tool, target, api) {
      const s = api.state, id = tool.userData.kit.id, tid = target.userData.kit.id;
      const g = s.glasses[tid]; if (!g) return false;
      if (api.step === 0) {
        if (id !== 'cube') { api.wrong('ضع قطعة سكر في كل كأس', 'mets un morceau de sucre dans chaque verre'); return false; }
        if (s.done[tid] || s.active.some(a => a.glass === tid)) { api.wrong('هذه الكأس فيها سكر، اختر كأسا أخرى', 'ce verre a déjà son sucre, choisis un autre verre'); return false; }
        dropCube(api, tool, g, tid, g.time, `${g.name[1]}`);
        return true;
      }
      if (api.step === 1) {
        if (tid !== 'cold') { api.wrong('استعمل الماء البارد', 'utilise l\'eau froide'); return false; }
        if (id === 'cube' && !s.stirWait) { dropCube(api, tool, g, tid, 60, 'Froide (2)', true); s.stirWait = true; api.say('الآن حرك بالملعقة!', 'Maintenant remue avec la cuillère !'); return true; }
        if (id === 'spoon' && s.stirWait) {
          const a = s.active.find(x => x.stir); if (!a) return false;
          api.busy(true);
          const tp = g.b.position;
          api.tl({ onComplete: () => { api.busy(false); api.returnHome(tool); } })
            .to(tool.position, { x: tp.x - 0.12, z: tp.z, y: api.TABLE_Y + 0.8, duration: 0.3 })
            .to(tool.rotation, { z: -1.2, duration: 0.2 })
            .add(() => { a.rate = 3.5; a.stirred = true; a.label = 'Froide + cuillère'; })
            .to(tool.rotation, { y: tool.rotation.y + Math.PI * 8, duration: 2.0, ease: 'none' })
            .to(tool.rotation, { z: 0, duration: 0.2 });
          return true;
        }
        api.wrong('ضع قطعة سكر في الماء البارد ثم حرك', 'mets un sucre dans l\'eau froide puis remue'); return false;
      }
      if (api.step === 2) {
        if (id !== 'powder' || tid !== 'cold') { api.wrong('صب السكر المسحوق في الماء البارد', 'verse le sucre en poudre dans l\'eau froide'); return false; }
        api.busy(true);
        const tp = g.b.position;
        api.tl({ onComplete: () => { api.busy(false); api.returnHome(tool); } })
          .to(tool.position, { x: tp.x - 0.25, z: tp.z, y: api.TABLE_Y + 0.95, duration: 0.4 })
          .to(tool.rotation, { z: -2.0, duration: 0.3 })
          .add(() => {
            s.pourP = { x: tp.x - 0.05, z: tp.z, t: 1 };
            s.active.push({ glass: 'cold', label: 'Poudre', sim: 0, total: 15, rate: 1, powder: true, mesh: null });
          })
          .to({}, { duration: 1.1 })
          .to(tool.rotation, { z: 0, duration: 0.3 });
        return true;
      }
      return false;
    },

    update(dt, t, api) {
      const s = api.state;
      const SPEED = 10; // 1 s réelle = 10 s simulées
      let changed = false;
      s.active.slice().forEach(a => {
        a.sim += dt * SPEED * (a.rate || 1);
        a.el = (a.el || 0) + dt * SPEED;
        const k = Math.max(0, 1 - a.sim / a.total);
        if (a.mesh) a.mesh.scale.setScalar(Math.max(0.001, k));
        if (Math.floor(a.el) !== Math.floor(a.el - dt * SPEED)) changed = true;
        if (a.sim >= a.total) finishCube(api, a);
      });
      if (changed) api.refreshUI();
      // vapeur au‑dessus de l'eau chaude
      const hot = s.glasses.hot.b.position;
      if (Math.random() < 0.3) s.steam.emit(V3(hot.x, api.TABLE_Y + 0.5, hot.z), V3(0, 0.25, 0), 0.25, -99, 2.2);
      s.steam.step(dt, -0.05);
      if (s.pourP && s.pourP.t > 0) { s.pourP.t -= dt; for (let i = 0; i < 3; i++) s.powderG.emit(V3(s.pourP.x, api.TABLE_Y + 0.85, s.pourP.z), V3(0, -0.5, 0), 0.06, api.TABLE_Y + 0.45, 2); }
      s.powderG.step(dt, 6);
    }
  };

  function dropCube(api, tool, g, tid, total, label, stir) {
    const s = api.state;
    const tp = g.b.position;
    const cube = KM.sugarCube(0.11);
    cube.position.set(tp.x, api.TABLE_Y + 0.95, tp.z); cube.visible = false; api.root.add(cube);
    api.busy(true);
    api.tl({ onComplete: () => { api.busy(false); api.returnHome(tool); s.active.push({ glass: tid, label, sim: 0, total, rate: 1, mesh: cube, stir }); api.refreshUI(); } })
      .to(tool.position, { x: tp.x, z: tp.z, y: api.TABLE_Y + 1.0, duration: 0.35 })
      .add(() => { cube.visible = true; })
      .to(cube.position, { y: api.TABLE_Y + 0.13, duration: 0.7, ease: 'power2.in' })
      .to(cube.rotation, { y: 0.6, z: 0.2, duration: 0.7 }, '<');
  }

  function finishCube(api, a) {
    const s = api.state;
    s.active.splice(s.active.indexOf(a), 1);
    if (a.mesh) a.mesh.visible = false;
    s.rows.push([a.label, `${Math.round(a.el)} s`]);
    api.setTable({ titleAr: 'ملاحظاتي', titleFr: 'Mes observations', cols: ['Essai · التجربة', 'Temps · الوقت'], rows: s.rows });
    if (api.step === 0) {
      s.done[a.glass] = true;
      api.say(`ذاب السكر في الماء ${s.glasses[a.glass].name[0]} 👀`, `Le sucre a fondu dans l'eau ${s.glasses[a.glass].name[1].toLowerCase()}`);
      if (Object.keys(s.done).length >= 3 && !s.active.length) {
        api.completeStep();
        api.say('في الماء الساخن ذاب السكر أسرع! الآن ضع قطعة في الماء البارد وحركها بالملعقة', 'Dans l\'eau chaude le sucre fond plus vite ! Maintenant mets un sucre dans l\'eau froide et remue avec la cuillère');
      }
    } else if (api.step === 1 && a.stir && !a.stirred) {
      s.stirWait = false;
      api.say('بدون تحريك استغرق 60 ثانية. أعد المحاولة وحرك بالملعقة!', 'Sans remuer, il a fallu 60 s. Recommence et remue avec la cuillère !');
    } else if (api.step === 1 && a.stir) {
      api.completeStep();
      api.say('التحريك يسرع الذوبان! جرب الآن السكر المسحوق في الماء البارد', 'Remuer accélère la dissolution ! Essaie maintenant le sucre en poudre dans l\'eau froide');
    } else if (api.step === 2 && a.powder) {
      api.done('رائع! 🎉 يذوب السكر أسرع في الماء الساخن، وعندما نحرك، وعندما يكون مسحوقا. الماء يفرق السكر إلى حبات صغيرة جدا لا نراها.', 'Bravo ! 🎉 Le sucre se dissout plus vite dans l\'eau chaude, quand on remue et quand il est en poudre. L\'eau sépare le sucre en grains si petits qu\'on ne les voit plus.');
      api.completeStep();
    }
  }

  /* ================================================================== */
  /* 6AP — La composition de l'air (bougie sous un bocal)                */
  /* ================================================================== */
  E.bougie = {
    steps: [
      { ar: 'أشعل الشمعة', fr: 'J\'allume la bougie' },
      { ar: 'أغطي الشمعة بالناقوس', fr: 'Je couvre la bougie avec le bocal' },
      { ar: 'أقيس كم ارتفع الماء', fr: 'Je mesure de combien l\'eau est montée' }
    ],
    intro: ['اسحب الولاعة إلى الشمعة لإشعالها', 'Fais glisser le briquet jusqu\'à la bougie pour l\'allumer'],
    camera: { landscape: { pos: [0, 3.0, 4.3], target: [0, -0.3, 0.1], fov: 42 }, portrait: { pos: [0, 5.4, 4.3], target: [0, -0.5, 0.2], fov: 52 } },

    build(api) {
      const { M, TABLE_Y } = api, s = api.state;
      const P = api.portrait;
      // Cuvette d'eau colorée
      const basin = new THREE.Group();
      const bw = KM.dish(0.85);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.76, 0.12, 48), M.liquid(0x3b82f6, 0.5)); water.position.y = 0.1;
      const holder = KM.lathe([[0.0001, 0.04], [0.14, 0.04], [0.15, 0.06], [0.16, 0.12], [0.13, 0.12], [0.12, 0.17], [0.075, 0.17], [0.075, 0.18], [0.0001, 0.18]], 32, M.metal(0xd6d3d1));
      const candle = KM.candle(); candle.position.y = 0.18;
      const wick = new THREE.Group();
      const flame = KM.flame(); flame.position.set(0.006, 0.18 + 0.36, 0); flame.visible = false;
      const fl = new THREE.PointLight(0xffa64d, 0, 3); fl.position.y = 0.68;
      basin.add(bw, water, holder, candle, wick, flame, fl, api.proxy(0.85, 0.8, 0.35));
      api.shadows(basin);
      basin.position.copy(api.at([0, P ? 0.1 : 0]));
      api.target(basin, 'candle', { radius: 0.85 });
      s.flame = flame; s.flameLight = fl; s.basin = basin;

      // Bocal gradué (retourné)
      const JH = 0.95, JR = 0.32;
      const jar = KM.jar(JR, JH);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(JR - 0.025, JR - 0.025, 1, 40), M.liquid(0x3b82f6, 0.55)); inner.geometry.translate(0, 0.5, 0); inner.scale.y = 0.001; inner.visible = false;
      jar.add(inner);
      jar.add(api.proxy(JR + 0.1, JH, JH / 2));
      jar.position.copy(api.at(P ? [1.15, 1.35] : [1.5, 0.7]));
      api.tool(jar, 'jar', { lift: 0.95, scale: 1 });
      s.jar = jar; s.inner = inner; s.JH = JH;

      // Briquet long
      const lighter = KM.lighter(); lighter.add(api.proxy(0.25, 0.2, 0.06, 2));
      api.shadows(lighter);
      lighter.position.copy(api.at(P ? [-1.15, 1.4] : [-1.4, 0.8]));
      api.tool(lighter, 'lighter');
      s.smoke = api.particles(40, 0xd1d5db, 0.016);
      s.smoke.mat.transparent = true; s.smoke.mat.opacity = 0.22; s.smoke.mat.depthWrite = false;
      s.waterLevelY = 0.1 + 0.06; // surface de l'eau dans la cuvette (relatif)
    },

    overlay(api) {
      if (api.step !== 2) return '';
      return `<div class="day-card"><div class="day-num"><span dir="rtl">كم ارتفع الماء في الناقوس؟</span><br>De combien l'eau est‑elle montée dans le bocal ?</div></div>
        <div class="ov-row">${['1/5', '1/2', '1'].map(v => `<button class="ov-btn ghost" onclick="LabKit.action('answer','${v}')">${v === '1' ? 'Tout · كله' : v}</button>`).join('')}</div>`;
    },

    actions: {
      answer(api, v) {
        if (api.step !== 2) return;
        if (v === '1/5') {
          api.done('رائع! 🎉 الشمعة استهلكت جزءا من الهواء (غاز الأكسجين) يعادل تقريبا الخمس، فصعد الماء ليأخذ مكانه. الهواء خليط من غازات.', 'Bravo ! 🎉 La bougie a utilisé environ un cinquième de l\'air (le dioxygène) et l\'eau est montée pour prendre sa place. L\'air est un mélange de gaz.');
          api.completeStep();
        } else {
          api.say('انظر إلى العلامات الحمراء على الناقوس وعد مرة أخرى', 'Regarde les traits rouges sur le bocal et compte encore');
        }
      }
    },

    hint(api) {
      if (api.step === 0) return api.item('lighter');
      if (api.step === 1) return api.item('jar');
      return null;
    },

    onDrop(tool, target, api) {
      const s = api.state, id = tool.userData.kit.id;
      if (target.userData.kit.id !== 'candle') return false;
      const bp = s.basin.position;
      if (api.step === 0) {
        if (id !== 'lighter') { api.wrong('أشعل الشمعة أولا', 'allume d\'abord la bougie'); return false; }
        api.busy(true);
        api.tl({ onComplete: () => { api.busy(false); api.returnHome(tool); api.completeStep();
          api.say('الشمعة مشتعلة. الآن غطها بالناقوس', 'La bougie brûle. Couvre‑la maintenant avec le bocal'); } })
          .to(tool.position, { x: bp.x - 0.35, z: bp.z, y: api.TABLE_Y + 0.6, duration: 0.45 })
          .add(() => { s.flame.visible = true; s.lit = true; s.flameLight.intensity = 1.2; })
          .to({}, { duration: 0.4 });
        return true;
      }
      if (api.step === 1) {
        if (id !== 'jar') { api.wrong('غط الشمعة بالناقوس', 'couvre la bougie avec le bocal'); return false; }
        api.busy(true);
        tool.userData.kit.disabled = true;
        const lvl = { h: 0 };
        api.tl({ onComplete: () => { api.busy(false); api.completeStep();
          api.say('انطفأت الشمعة وارتفع الماء داخل الناقوس! انظر إلى العلامات الحمراء', 'La bougie s\'est éteinte et l\'eau est montée dans le bocal ! Regarde les traits rouges'); } })
          .to(tool.position, { x: bp.x, z: bp.z, y: api.TABLE_Y + 1.25, duration: 0.5 })
          .to(tool.position, { y: api.TABLE_Y + 0.06, duration: 0.7, ease: 'power2.inOut' })
          .add(() => { s.inner.visible = true; s.dying = true; })
          .to(s.flame.scale, { x: 0.3, y: 0.3, z: 0.3, duration: 3.0, ease: 'power1.in' })
          .to(s.flameLight, { intensity: 0.1, duration: 3.0 }, '<')
          .to(lvl, { h: s.JH / 5 + 0.1, duration: 3.6, ease: 'power1.inOut', onUpdate: () => { s.inner.scale.y = Math.max(0.001, lvl.h); } }, '<')
          .add(() => { s.flame.visible = false; s.flameLight.intensity = 0; s.lit = false; s.smokeT = 1.5; }, '-=0.6');
        return true;
      }
      return false;
    },

    update(dt, t, api) {
      const s = api.state;
      if (s.lit) {
        const k = 1 + Math.sin(t * 23) * 0.06 + Math.sin(t * 13) * 0.05;
        s.flame.children[0].scale.set(1, k, 1); s.flame.children[1].scale.set(1, 1 + (k - 1) * 0.5, 1);
        s.flameLight.intensity = (s.dying ? s.flameLight.intensity : 1.2 * k);
      }
      if (s.smokeT > 0) {
        s.smokeT -= dt;
        const p = s.basin.position;
        s.smoke.emit(V3(p.x, api.TABLE_Y + 0.6, p.z), V3(0, 0.15, 0), 0.03, -99, 1.2);
      }
      s.smoke.step(dt, -0.1);
      // limite la fumée sous le haut du bocal
      s.smoke.list.forEach(q => { if (q.m.visible && q.m.position.y > api.TABLE_Y + 0.95) q.m.position.y = api.TABLE_Y + 0.95; });
    }
  };
})();
