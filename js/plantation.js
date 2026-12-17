/*
 * Lab3D — Expérience 1AP : زرع النبتة / Plantation d'une plante
 *
 * Tous les objets sont de vrais modèles 3D construits avec Three.js :
 * pot en terre cuite, sac de terre, pelle, graine de haricot dans une
 * coupelle, arrosoir et plante qui pousse (racine, tige, cotylédons,
 * feuilles, fleur).
 *
 * L'élève fait glisser les objets avec la souris ou le doigt et les dépose
 * sur le pot. Un simple toucher sur l'objet puis sur le pot marche aussi
 * (plus facile pour les petits doigts sur téléphone).
 */
(function () {
  const TABLE_Y = window.LabDecor ? window.LabDecor.TABLE_Y : -0.7;
  const LAST_DAY = 14;
  const DRY_DAY = 7;

  const STEPS = [
    { key: 'pot', ar: 'أختار الأصيص', fr: 'Je choisis le pot' },
    { key: 'soil', ar: 'أضع التراب بالمجرفة', fr: 'Je mets la terre avec la pelle' },
    { key: 'seed', ar: 'أضع البذرة في التراب', fr: 'Je place la graine dans la terre' },
    { key: 'water', ar: 'أسقي البذرة بالماء', fr: "J'arrose la graine" },
    { key: 'observe', ar: 'ألاحظ نمو النبتة', fr: 'J\'observe la plante grandir' }
  ];

  const MSG = {
    pot: ['المس الأصيص لتختاره 🪴', 'Touche le pot pour le choisir 🪴'],
    soil: ['اسحب المجرفة إلى الأصيص لتضع التراب', 'Fais glisser la pelle jusqu\'au pot pour mettre la terre'],
    soil2: ['أحسنت! مرة أخرى، الأصيص يحتاج إلى المزيد من التراب', 'Bravo ! Encore une fois, le pot a besoin de plus de terre'],
    seed: ['اسحب البذرة وضعها في التراب 🫘', 'Fais glisser la graine et pose‑la dans la terre 🫘'],
    water: ['اسحب المرشة واسق البذرة 💧', 'Fais glisser l\'arrosoir et arrose la graine 💧'],
    observe: ['اضغط على «اليوم الموالي» وراقب ما يحدث. يمكنك أيضا رؤية ما تحت التراب 👁️', 'Appuie sur « Jour suivant » et observe. Tu peux aussi regarder sous la terre 👁️'],
    dry: ['التراب جف! النبتة عطشى، اسقها بالمرشة 💧', 'La terre est sèche ! La plante a soif, arrose‑la 💧'],
    notYet: ['ليس بعد! ', 'Pas encore ! '],
    done: ['رائع! 🎉 نبتت البذرة وأصبحت نبتة. النبتة تحتاج إلى التراب والماء والضوء لكي تنمو.', 'Bravo ! 🎉 La graine a germé et elle est devenue une plante. Une plante a besoin de terre, d\'eau et de lumière pour grandir.']
  };

  const DAY_NOTES = [
    [0, 'البذرة نائمة في التراب', 'La graine dort dans la terre'],
    [1, 'البذرة تشرب الماء وتنتفخ', 'La graine boit l\'eau et gonfle'],
    [2, 'ظهر الجذير! إنه يتجه نحو الأسفل', 'Une petite racine sort ! Elle pousse vers le bas'],
    [4, 'الساق تخرج من التراب', 'La tige sort de la terre'],
    [5, 'ظهرت الفلقتان', 'Les deux cotylédons apparaissent'],
    [7, 'ظهرت أولى الأوراق الخضراء', 'Les premières feuilles vertes apparaissent'],
    [10, 'النبتة تكبر وتظهر أوراق جديدة', 'La plante grandit, de nouvelles feuilles poussent'],
    [13, 'ظهرت زهرة!', 'Une fleur apparaît !']
  ];

  let S = null; // état de l'expérience en cours

  /* ------------------------------------------------------------------ */
  /* Modèles 3D                                                          */
  /* ------------------------------------------------------------------ */

  function std(color, opts) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7 }, opts || {})); }

  function shadowAll(obj) { obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }

  function pickProxy(radius, height, y) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 12),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    m.position.y = y;
    m.userData.isProxy = true;
    return m;
  }

  function makePot() {
    const g = new THREE.Group();
    const H = 0.78;
    const outer = [
      [0.0, 0.0], [0.33, 0.0], [0.36, 0.02], [0.46, H - 0.12], [0.5, H - 0.12], [0.52, H - 0.1],
      [0.52, H], [0.49, H], [0.47, H - 0.04], [0.44, H - 0.06], [0.33, 0.1], [0.0, 0.1]
    ].map(p => new THREE.Vector2(p[0], p[1]));
    const tc = Tex.terracotta();
    const potMat = new THREE.MeshStandardMaterial({ map: tc.map, bumpMap: tc.bump, bumpScale: 0.01, roughness: 0.92 });
    const body = new THREE.Mesh(new THREE.LatheGeometry(outer, 48), potMat);
    body.material.side = THREE.DoubleSide;
    g.add(body);

    // Soucoupe
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.06, 40), new THREE.MeshStandardMaterial({ map: tc.map, bumpMap: tc.bump, bumpScale: 0.01, roughness: 0.92, color: 0xe6d0c4 }));
    saucer.position.y = 0.03;
    g.add(saucer);
    body.position.y = 0.05;

    // Terre à l'intérieur : la hauteur suit S.soilLevel
    const st = Tex.soil();
    const soilMat = new THREE.MeshStandardMaterial({ map: st.map, bumpMap: st.bump, bumpScale: 0.025, roughness: 1 });
    const soilGeo = new THREE.CylinderGeometry(1, 1, 1, 48, 1);
    soilGeo.translate(0, 0.5, 0);
    // Petites bosses sur le dessus
    const pos = soilGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0.99 && (Math.abs(pos.getX(i)) + Math.abs(pos.getZ(i))) < 0.95) pos.setY(i, 1 + (Math.random() - 0.5) * 0.06);
    }
    soilGeo.computeVertexNormals();
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = 0.15;
    soil.scale.set(0.34, 0.001, 0.34);
    soil.visible = false;
    g.add(soil);

    const proxy = pickProxy(0.55, 0.9, 0.45);
    g.add(proxy);
    shadowAll(g);
    proxy.castShadow = false;
    g.userData = { body, soil, soilMat, potMat, proxy };
    return g;
  }

  // Rayon intérieur du pot à une hauteur donnée (pour que la terre épouse le pot)
  function potInnerRadius(h) {
    const y0 = 0.15, y1 = 0.78 - 0.06 + 0.05;
    const t = Math.min(1, Math.max(0, (h - y0) / (y1 - y0)));
    return 0.35 + t * (0.44 - 0.35) - 0.015;
  }

  function makeSack() {
    const g = new THREE.Group();
    const geo = new THREE.CylinderGeometry(0.42, 0.46, 0.7, 24, 6, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const n = 1 + Math.sin(y * 14 + x * 9) * 0.03 + Math.cos(z * 11) * 0.02;
      pos.setXYZ(i, x * n * (z > 0 ? 0.8 : 1), y, z * n);
    }
    geo.computeVertexNormals();
    const jute = Tex.burlap('تراب', 'TERRE');
    const bag = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: jute.map, bumpMap: jute.bump, bumpScale: 0.015, roughness: 1, side: THREE.DoubleSide }));
    bag.position.y = 0.35;
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), std(0xb69468));
    bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.005;
    const st = Tex.soil();
    const moundGeo = new THREE.SphereGeometry(0.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const mp = moundGeo.attributes.position;
    for (let i = 0; i < mp.count; i++) { const f = 1 + (Math.random() - 0.5) * 0.08; mp.setXYZ(i, mp.getX(i) * f, mp.getY(i) * f, mp.getZ(i) * f); }
    moundGeo.computeVertexNormals();
    const mound = new THREE.Mesh(moundGeo, new THREE.MeshStandardMaterial({ map: st.map, bumpMap: st.bump, bumpScale: 0.03, roughness: 1 }));
    mound.scale.set(0.95, 0.35, 0.85); mound.position.y = 0.6;
    // Rebord roulé du sac
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 8, 32), new THREE.MeshStandardMaterial({ map: jute.map, bumpMap: jute.bump, bumpScale: 0.01, roughness: 1, color: 0xe8dcc8 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.7; rim.scale.set(1, 0.88, 1);
    g.add(bag, bottom, mound, rim);
    shadowAll(g);
    g.add(pickProxy(0.5, 0.8, 0.4));
    return g;
  }

  function makeShovel() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ map: Tex.wood().map, roughness: 0.55 });
    const metal = new THREE.MeshStandardMaterial({ map: Tex.metal().map, color: 0xdfe4ea, metalness: 0.35, roughness: 0.35 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.55, 16), wood);
    handle.rotation.z = Math.PI / 2; handle.position.x = -0.42;
    const grip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), wood);
    grip.position.x = -0.7;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 12), metal);
    neck.rotation.z = Math.PI / 2; neck.position.x = -0.1;
    // Lame creuse (portion de sphère)
    const blade = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, Math.PI, 0, Math.PI / 2), metal);
    blade.material = metal.clone(); blade.material.side = THREE.DoubleSide;
    blade.rotation.set(Math.PI, 0, -Math.PI / 2);
    blade.scale.set(1, 1.5, 0.55);
    blade.position.x = 0.12;
    const load = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), new THREE.MeshStandardMaterial({ map: Tex.soil().map, roughness: 1 }));
    load.scale.set(1.5, 0.45, 0.9); load.position.set(0.17, 0.02, 0);
    load.visible = false;
    g.add(handle, grip, neck, blade, load);
    shadowAll(g);
    g.position.y = 0.08;
    g.scale.setScalar(1.3);
    const wrap = new THREE.Group();
    wrap.add(g);
    const proxy = pickProxy(0.35, 0.35, 0.15); proxy.scale.set(2.6, 1, 1); proxy.position.x = -0.2;
    wrap.add(proxy);
    wrap.userData = { inner: g, load };
    return wrap;
  }

  function makeBeanGeometry() {
    const geo = new THREE.SphereGeometry(0.1, 24, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      // forme de haricot (rein)
      x *= 1.45; y *= 0.75; z *= 0.95;
      x += -Math.pow(z / 0.1, 2) * 0.0 + (z > 0 ? 0 : 0);
      z -= Math.cos(x * 12) * 0.025 - 0.02;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function makeSeedDish() {
    const g = new THREE.Group();
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.07, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, clearcoat: 1 }));
    dish.position.y = 0.035;
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), std(0x9bd3ea, { roughness: 0.2 }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.072;
    g.add(dish, inner);
    shadowAll(g);
    const seed = new THREE.Mesh(makeBeanGeometry(), new THREE.MeshStandardMaterial({ map: Tex.bean().map, roughness: 0.35 }));
    // Petit hile foncé
    const hilum = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), std(0x7c2d12));
    hilum.scale.set(1.6, 0.6, 0.6); hilum.position.set(0, 0.02, -0.075);
    seed.add(hilum);
    seed.castShadow = true;
    const seedHolder = new THREE.Group();
    seedHolder.add(seed);
    seedHolder.position.y = 0.13;
    seed.scale.setScalar(1.6);
    seedHolder.userData.home = seedHolder.position.clone();
    g.add(seedHolder);
    g.add(pickProxy(0.38, 0.35, 0.15));
    g.userData = { seed: seedHolder };
    return g;
  }

  function makeWateringCan() {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ map: Tex.metal('#3f9e6b').map, roughness: 0.4, metalness: 0.25 });
    const dark = new THREE.MeshStandardMaterial({ map: Tex.metal('#9aa3ad').map, roughness: 0.35, metalness: 0.35 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.5, 32), paint);
    body.position.y = 0.25;
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), paint);
    top.scale.y = 0.35; top.position.y = 0.5;
    const opening = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 20), dark);
    opening.position.set(-0.08, 0.58, 0);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 16), paint);
    spout.position.set(0.42, 0.42, 0); spout.rotation.z = -Math.PI / 3.2;
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.035, 0.08, 20), dark);
    rose.position.set(0.67, 0.6, 0); rose.rotation.z = -Math.PI / 3.2;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 10, 24, Math.PI), paint);
    handle.position.set(-0.12, 0.55, 0); handle.rotation.z = Math.PI / 6;
    const tip = new THREE.Object3D(); tip.position.set(0.7, 0.62, 0);
    g.add(body, top, opening, spout, rose, handle, tip);
    shadowAll(g);
    const proxy = pickProxy(0.4, 0.75, 0.35); proxy.scale.x = 1.5; proxy.position.x = 0.12;
    g.add(proxy);
    g.userData = { tip };
    return g;
  }

  // Feuille texturée et courbée (base à l'origine, pousse vers +y)
  function leafMesh(mat, len, wid, curl, droop) {
    const geo = new THREE.PlaneGeometry(wid, len, 8, 10);
    geo.translate(0, len / 2, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, Math.pow(x / (wid / 2), 2) * wid * curl - Math.pow(y / len, 2) * len * droop);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -0.35; // la feuille s'ouvre vers l'extérieur
    m.castShadow = true;
    return m;
  }

  function leafMat(kind) {
    const t = Tex.leaf(kind);
    return new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 0.004, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55 });
  }

  function makePlant() {
    const g = new THREE.Group();
    const heartMat = leafMat('heart');
    const triMat = leafMat('tri');
    const stemMat = new THREE.MeshStandardMaterial({ map: Tex.stem().map, roughness: 0.6 });
    const rootMat = std(0xf2e3c6, { roughness: 0.8 });

    // Graine (sous la terre)
    const seed = new THREE.Mesh(makeBeanGeometry(), new THREE.MeshStandardMaterial({ map: Tex.bean().map, roughness: 0.35 }));
    seed.position.y = -0.1;
    seed.rotation.z = 0.3;

    // Racine principale (légèrement sinueuse) + radicelles
    const rootCurve = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.015, -0.3, 0.01), V(-0.01, -0.65, -0.01), V(0.01, -1, 0)]);
    const root = new THREE.Mesh(new THREE.TubeGeometry(rootCurve, 24, 0.016, 8), rootMat);
    root.position.y = -0.12;
    const laterals = [];
    for (let i = 0; i < 7; i++) {
      const lg = new THREE.CylinderGeometry(0.004, 0.008, 1, 6); lg.translate(0, -0.5, 0);
      const l = new THREE.Mesh(lg, rootMat);
      const a = i * 2.4;
      l.rotation.set(Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1);
      l.userData.at = 0.2 + i * 0.11;
      laterals.push(l);
    }

    // Tige courbe (base à y=-0.1, sous la terre)
    const stemCurve = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.02, 0.3, 0.01), V(-0.015, 0.65, -0.01), V(0, 1, 0)]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 32, 0.024, 10), stemMat);
    stem.position.y = -0.1;

    // Cotylédons charnus (les deux moitiés de la graine, verdies)
    const cotMat = new THREE.MeshStandardMaterial({ map: Tex.bean().map, color: 0xc9dd8a, roughness: 0.45 });
    const cots = [1, -1].map(side => {
      const c = new THREE.Mesh(makeBeanGeometry(), cotMat);
      c.scale.set(0.85, 0.6, 0.85);
      c.userData.side = side;
      return c;
    });

    // Première paire : deux feuilles simples en cœur ; ensuite feuilles composées de 3 folioles
    const petiole = (len) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, len, 6), stemMat); m.geometry.translate(0, len / 2, 0); return m; };
    const leafPairs = [];
    const pair0 = new THREE.Group();
    [1, -1].forEach(side => {
      const piv = new THREE.Group();
      const pet = petiole(0.09);
      const leaf = leafMesh(heartMat, 0.36, 0.3, 0.18, 0.25); leaf.position.y = 0.08;
      piv.add(pet, leaf); piv.userData.side = side;
      pair0.add(piv);
    });
    pair0.userData.at = 0.5;
    leafPairs.push(pair0);
    [0.78, 1.0].forEach((at, i) => {
      const grp = new THREE.Group();
      const side = i === 0 ? 1 : -1;
      const piv = new THREE.Group();
      const pet = petiole(0.2);
      piv.add(pet);
      // 3 folioles : une au bout, deux sur les côtés
      [[0, 0.2, 0], [0.04, 0.16, 1.1], [-0.04, 0.16, -1.1]].forEach(f => {
        const lf = leafMesh(triMat, 0.3, 0.2, 0.15, 0.3);
        const h = new THREE.Group(); h.position.set(f[0], f[1], 0); h.rotation.z = -f[2]; h.add(lf);
        piv.add(h);
      });
      piv.userData.side = side;
      grp.add(piv);
      grp.rotation.y = i === 0 ? Math.PI / 2 : -Math.PI / 2;
      grp.userData.at = at;
      leafPairs.push(grp);
    });

    // Fleur de haricot (pétales blancs teintés de mauve)
    const flower = new THREE.Group();
    const petalMat = new THREE.MeshPhysicalMaterial({ color: 0xf8f0ff, roughness: 0.5, side: THREE.DoubleSide });
    const banner = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10, 0, Math.PI), petalMat); banner.scale.set(1.1, 1.2, 0.35); banner.position.set(0, 0.04, -0.01);
    const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), new THREE.MeshStandardMaterial({ color: 0xe9d5ff, roughness: 0.5 })); wingL.scale.set(0.6, 1, 0.5); wingL.position.set(0.03, 0.0, 0.02);
    const wingR = wingL.clone(); wingR.position.x = -0.03;
    const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.05, 10), std(0x6aa84f)); calyx.rotation.x = Math.PI; calyx.position.y = -0.03;
    const fstem = petiole(0.06); fstem.position.y = -0.08;
    flower.add(banner, wingL, wingR, calyx, fstem);
    // Deuxième fleur, plus petite
    const f2 = flower.clone(); f2.scale.setScalar(0.7); f2.position.set(0.06, -0.06, 0.03); f2.rotation.z = -0.5; flower.add(f2);

    g.add(seed, root, ...laterals, stem, ...cots, ...leafPairs, flower);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.userData = { seed, root, laterals, stem, cots, leafPairs, flower, greens: [heartMat, triMat] };
    return g;
  }
  function V(x, y, z) { return new THREE.Vector3(x, y, z); }

  /* ------------------------------------------------------------------ */
  /* Croissance                                                          */
  /* ------------------------------------------------------------------ */

  const clamp01 = v => Math.max(0, Math.min(1, v));
  const ease = t => t * t * (3 - 2 * t);
  const span = (d, a, b) => ease(clamp01((d - a) / (b - a)));

  function setGrowth(plant, d, droop) {
    const u = plant.userData;
    // Graine : gonfle (jour 1) puis disparaît quand les cotylédons sortent
    const swell = 1 + span(d, 0.5, 1.5) * 0.25;
    const seedGone = span(d, 3.5, 4.8);
    u.seed.scale.setScalar(Math.max(0.0001, swell * (1 - seedGone)));

    // Racine
    const rootLen = span(d, 1.5, 4) * 0.2 + span(d, 4, 14) * 0.1;
    u.root.scale.set(1, Math.max(0.0001, rootLen), 1);
    u.root.visible = rootLen > 0.001;
    u.laterals.forEach(l => {
      const k = span(d, 3 + l.userData.at * 4, 6 + l.userData.at * 6) * 0.12;
      l.scale.set(1, Math.max(0.0001, k), 1);
      l.position.y = -0.12 - l.userData.at * rootLen;
      l.visible = k > 0.001 && rootLen > 0.05;
    });

    // Tige
    const stemH = span(d, 3, 12.5) * 0.95 + span(d, 3, 4.5) * 0.12;
    u.stem.scale.set(1, Math.max(0.0001, stemH), 1);
    u.stem.visible = stemH > 0.001;
    const topY = -0.1 + stemH;
    u.stem.rotation.z = droop * 0.35;

    // Cotylédons au sommet (puis restent en bas quand la tige s'allonge)
    const cotS = span(d, 3.8, 5.5) * (1 - span(d, 11, 14) * 0.5);
    u.cots.forEach(c => {
      c.scale.setScalar(Math.max(0.0001, cotS * 0.8));
      const y = -0.1 + Math.min(stemH, 0.12 + span(d, 4, 6) * 0.06);
      c.position.set(c.userData.side * 0.07 * cotS + Math.sin(droop * 0.35) * -(y + 0.1), y, 0);
      c.rotation.set(0, 0, c.userData.side * (0.3 + span(d, 4.5, 6) * 0.9));
    });

    // Feuilles
    const leafStart = [6, 8.5, 11];
    u.leafPairs.forEach((p, i) => {
      const s = span(d, leafStart[i], leafStart[i] + 2.5);
      p.scale.setScalar(Math.max(0.0001, s));
      p.visible = s > 0.001;
      const y = -0.1 + stemH * p.userData.at;
      p.position.set(-Math.sin(droop * 0.35) * (y + 0.1), y, 0);
      p.children.forEach(piv => { piv.rotation.z = -piv.userData.side * ((i === 0 ? 0.95 : 0.7) + droop * 0.7); });
    });
    u.greens.forEach(m => m.color.setHex(droop > 0.3 ? 0xd8d27a : 0xffffff));

    // Fleur
    const f = span(d, 12.5, 14);
    u.flower.scale.setScalar(Math.max(0.0001, f));
    u.flower.visible = f > 0.001;
    u.flower.position.set(-Math.sin(droop * 0.35) * (topY + 0.1), topY + 0.02, 0);
  }

  /* ------------------------------------------------------------------ */
  /* Particules (eau, confettis)                                         */
  /* ------------------------------------------------------------------ */

  function makeDrops(scene) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.85, roughness: 0.1 });
    const geo = new THREE.SphereGeometry(0.022, 8, 6);
    const drops = [];
    for (let i = 0; i < 60; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      m.scale.y = 1.8;
      scene.add(m);
      drops.push({ m, v: new THREE.Vector3(), life: 0 });
    }
    return drops;
  }

  function makeConfetti(scene) {
    const colors = [0xf43f5e, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7, 0xf97316];
    const geo = new THREE.PlaneGeometry(0.06, 0.1);
    const list = [];
    for (let i = 0; i < 90; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }));
      m.visible = false;
      scene.add(m);
      list.push({ m, v: new THREE.Vector3(), life: 0, spin: new THREE.Vector3() });
    }
    return list;
  }

  /* ------------------------------------------------------------------ */
  /* Interface (panneau guide + overlay)                                 */
  /* ------------------------------------------------------------------ */

  function say(key, extra) {
    const m = Array.isArray(key) ? key : MSG[key];
    const ar = (extra ? extra[0] : '') + m[0];
    const fr = (extra ? extra[1] : '') + m[1];
    S.lastSpeech = ar;
    document.getElementById('guide-text').innerHTML =
      `<div class="msg-ar" dir="rtl" lang="ar">${ar}</div><div class="msg-fr">${fr}</div>` +
      `<button class="speak-btn" type="button" onclick="PlantationLab.speak()" aria-label="Écouter">🔊 استمع / Écouter</button>`;
  }

  function renderSteps() {
    const c = document.getElementById('steps-container');
    c.innerHTML = STEPS.map((st, i) =>
      `<div class="step-item ${i < S.step ? 'completed' : ''} ${i === S.step ? 'current' : ''}" id="step-${i}">
        <div class="step-checkbox">${i < S.step ? '✓' : i + 1}</div>
        <div><div dir="rtl" lang="ar" class="step-ar">${st.ar}</div><div class="step-fr">${st.fr}</div></div>
      </div>`).join('');
  }

  function renderOverlay() {
    const o = document.getElementById('lab-overlay');
    if (!o) return;
    if (S.step < 4) {
      o.innerHTML = `<button class="ov-btn ghost" onclick="PlantationLab.restart()">↺ <span>أعد / Recommencer</span></button>`;
      return;
    }
    const note = DAY_NOTES.filter(n => n[0] <= S.day).pop();
    o.innerHTML = `
      <div class="day-card">
        <div class="day-num"><span dir="rtl">اليوم ${S.day}</span> · Jour ${S.day}</div>
        <div class="day-note"><span dir="rtl">${note[1]}</span><br><small>${note[2]}</small></div>
      </div>
      <div class="ov-row">
        <button class="ov-btn ghost" onclick="PlantationLab.toggleXray()">${S.xray ? '🪴 <span>الأصيص / Pot</span>' : '👁️ <span>تحت التراب / Sous la terre</span>'}</button>
        <button class="ov-btn main" id="next-day-btn" onclick="PlantationLab.nextDay()" ${S.needsWater || S.day >= LAST_DAY || S.busy ? 'disabled' : ''}>☀️ <span>اليوم الموالي / Jour suivant</span></button>
        ${!window.canRestartLab || window.canRestartLab() ? '<button class="ov-btn ghost" onclick="PlantationLab.restart()">↺</button>' : ''}
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* Mise en place                                                       */
  /* ------------------------------------------------------------------ */

  function layout(aspect) {
    if (aspect < 0.95) {
      return {
        pot: [0, -1.45], center: [0, 0.35], sack: [-1.3, -0.55], shovel: [-0.95, 1.5],
        seed: [0.95, 1.5], can: [1.3, -0.55]
      };
    }
    return {
      pot: [-2.75, -0.9], center: [0, 0.35], sack: [-2.35, 0.95], shovel: [-1.15, 1.55],
      seed: [1.3, 1.45], can: [2.55, 0.35]
    };
  }

  function place(obj, xz, y) { obj.position.set(xz[0], TABLE_Y + (y || 0), xz[1]); }

  function start(ctx) {
    if (S) stop();
    const { scene, camera, renderer, controls, container } = ctx;
    const aspect = (container.clientWidth || 1) / (container.clientHeight || 1);
    const L = layout(aspect);

    S = {
      ctx, L, step: 0, day: 0, soilLevel: 0, scoops: 0, xray: false, needsWater: false, watered: false,
      busy: false, drag: null, selected: null, lastSpeech: '', dropsT: 0, confettiT: 0, droop: 0, tweens: []
    };

    const root = new THREE.Group();
    root.name = 'plantation';
    scene.add(root);
    S.root = root;

    S.pot = makePot(); place(S.pot, L.pot); root.add(S.pot);
    S.sack = makeSack(); place(S.sack, L.sack); S.sack.rotation.y = 0.4; root.add(S.sack);
    S.shovel = makeShovel(); place(S.shovel, L.shovel); S.shovel.rotation.y = aspect < 0.95 ? -0.9 : -0.35; root.add(S.shovel);
    S.dish = makeSeedDish(); place(S.dish, L.seed); root.add(S.dish);
    S.can = makeWateringCan(); place(S.can, L.can); S.can.rotation.y = aspect < 0.95 ? 2.6 : Math.PI; root.add(S.can);
    S.plant = makePlant(); S.plant.scale.setScalar(1.35); S.plant.visible = false; root.add(S.plant);
    setGrowth(S.plant, 0, 0);

    [S.pot, S.shovel, S.dish, S.can].forEach(o => { o.userData.home = o.position.clone(); o.userData.homeRot = o.rotation.clone(); });

    // Anneau qui montre où déposer
    S.ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.035, 12, 48), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.8 }));
    S.ring.rotation.x = Math.PI / 2; S.ring.visible = false; root.add(S.ring);

    // Flèche d'aide au‑dessus de l'objet à utiliser
    const arrow = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.25, 20), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.4 }));
    cone.rotation.x = Math.PI;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 12), cone.material);
    shaft.position.y = 0.22;
    arrow.add(cone, shaft);
    S.arrow = arrow; root.add(arrow);

    S.drops = makeDrops(root);
    S.confetti = makeConfetti(root);

    S.raycaster = new THREE.Raycaster();
    S.ptr = new THREE.Vector2();
    S.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TABLE_Y + 0.45));
    S.tmp = new THREE.Vector3();

    fitCamera(ctx);
    controls.minDistance = 3.5;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.enablePan = false;

    // Événements : capture sur le conteneur pour passer avant OrbitControls
    S.onDown = e => onPointerDown(e);
    S.onMove = e => onPointerMove(e);
    S.onUp = e => onPointerUp(e);
    container.addEventListener('pointerdown', S.onDown, true);
    window.addEventListener('pointermove', S.onMove);
    window.addEventListener('pointerup', S.onUp);
    window.addEventListener('pointercancel', S.onUp);

    ctx.onFrame(update);
    renderSteps();
    say('pot');
    renderOverlay();
  }

  function fitCamera(ctx) {
    const { camera, controls, container } = ctx;
    const aspect = (container.clientWidth || 1) / (container.clientHeight || 1);
    if (aspect < 0.95) {
      camera.fov = 50;
      camera.position.set(0, 6.2, 5.0);
      controls.target.set(0, -0.75, 0.2);
    } else {
      camera.fov = 42;
      camera.position.set(0, 2.9, 4.1);
      controls.target.set(0, -0.7, 0.2);
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    controls.update();
    // Recule la caméra jusqu'à ce que tous les objets soient visibles
    if (!S || !S.pot) return;
    const box = new THREE.Box3();
    [S.pot, S.sack, S.shovel, S.dish, S.can].forEach(o => box.expandByObject(o));
    const corners = [];
    [box.min.x, box.max.x].forEach(x => [box.min.y, box.max.y + 0.6].forEach(y => [box.min.z, box.max.z].forEach(z => corners.push(new THREE.Vector3(x, y, z)))));
    const dir = camera.position.clone().sub(controls.target);
    for (let i = 0; i < 20; i++) {
      camera.updateMatrixWorld();
      if (corners.every(c => { const v = c.clone().project(camera); return Math.abs(v.x) < 0.92 && v.y < 0.85 && v.y > -0.8; })) break;
      dir.multiplyScalar(1.06);
      camera.position.copy(controls.target).add(dir);
    }
    controls.update();
  }

  function stop() {
    if (!S) return;
    const c = S.ctx.container;
    c.removeEventListener('pointerdown', S.onDown, true);
    window.removeEventListener('pointermove', S.onMove);
    window.removeEventListener('pointerup', S.onUp);
    window.removeEventListener('pointercancel', S.onUp);
    if (S.root && S.root.parent) S.root.parent.remove(S.root);
    (S.tweens || []).forEach(t => t.kill());
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    const o = document.getElementById('lab-overlay'); if (o) o.innerHTML = '';
    S = null;
  }

  /* ------------------------------------------------------------------ */
  /* Interactions                                                        */
  /* ------------------------------------------------------------------ */

  function setPointer(e) {
    const r = S.ctx.renderer.domElement.getBoundingClientRect();
    S.ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    S.ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    S.raycaster.setFromCamera(S.ptr, S.ctx.camera);
  }

  function pickAt(e) {
    setPointer(e);
    const cands = [S.pot, S.shovel, S.dish, S.can, S.sack];
    const proxies = [];
    cands.forEach(o => o.traverse(c => { if (c.userData.isProxy) { c.userData.owner = o; proxies.push(c); } }));
    const hit = S.raycaster.intersectObjects(proxies, false)[0];
    return hit ? hit.object.userData.owner : null;
  }

  function expectedTool() {
    return [S.pot, S.shovel, S.dish, S.can, null][S.step];
  }

  function isDraggable(o) { return o === S.shovel || o === S.dish || o === S.can; }

  function onPointerDown(e) {
    if (!S || S.busy) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    const o = pickAt(e);
    if (!o) return;
    // On bloque la rotation de caméra pendant qu'on manipule un objet
    S.ctx.controls.enabled = false;
    e.preventDefault();
    S.downAt = { x: e.clientX, y: e.clientY, obj: o, moved: false };
    if (isDraggable(o)) {
      S.drag = o;
      S.dragObj = o === S.dish ? S.dish.userData.seed : o;
      lift(S.dragObj, true);
    }
  }

  function lift(obj, up) {
    if (obj === S.dish.userData.seed) {
      gsap.to(obj.position, { y: up ? 0.5 : 0.13, duration: 0.2 });
    } else {
      gsap.to(obj.position, { y: TABLE_Y + (up ? 0.45 : 0), duration: 0.2 });
    }
  }

  function onPointerMove(e) {
    if (!S || !S.downAt) return;
    if (Math.hypot(e.clientX - S.downAt.x, e.clientY - S.downAt.y) > 8) S.downAt.moved = true;
    if (!S.drag || !S.downAt.moved) return;
    setPointer(e);
    if (!S.raycaster.ray.intersectPlane(S.plane, S.tmp)) return;
    const x = THREE.MathUtils.clamp(S.tmp.x, -3.7, 3.7), z = THREE.MathUtils.clamp(S.tmp.z, -2.0, 2.0);
    if (S.dragObj === S.dish.userData.seed) {
      // la graine est enfant de la coupelle : on convertit en coordonnées locales
      S.dragObj.position.x = x - S.dish.position.x;
      S.dragObj.position.z = z - S.dish.position.z;
    } else {
      S.dragObj.position.x = x;
      S.dragObj.position.z = z;
    }
    const near = overPot(x, z);
    S.ring.material.color.setHex(near ? 0xfacc15 : 0x22c55e);
  }

  function overPot(x, z) {
    return S.step > 0 && Math.hypot(x - S.pot.position.x, z - S.pot.position.z) < 0.85;
  }

  function onPointerUp(e) {
    if (!S || !S.downAt) return;
    const d = S.downAt;
    S.downAt = null;
    S.ctx.controls.enabled = true;

    if (!d.moved) {
      // Toucher simple
      if (d.obj === S.pot) {
        if (S.selected && S.step > 0) { const sel = S.selected; S.selected = null; if (S.drag) { returnHome(S.dragObj); S.drag = null; } useOnPot(sel); return; }
        if (S.step === 0) { choosePot(); return; }
      }
      if (S.drag) {
        // sélection de l'outil, puis toucher le pot
        returnHome(S.dragObj);
        S.drag = null;
        if (S.step === 0) { say('pot', MSG.notYet); return; }
        S.selected = d.obj;
        highlight(d.obj);
        return;
      }
      if (d.obj === S.sack && S.step === 1) { say('soil'); }
      return;
    }

    if (d.obj === S.pot && S.step === 0) { choosePot(); return; }
    if (!S.drag) return;
    const obj = S.drag, dobj = S.dragObj;
    S.drag = null;
    const wp = dobj.getWorldPosition(new THREE.Vector3());
    if (overPot(wp.x, wp.z)) useOnPot(obj);
    else returnHome(dobj);
  }

  function highlight(o) {
    gsap.fromTo(o.scale, { x: 1.12, y: 1.12, z: 1.12 }, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' });
  }

  function returnHome(obj) {
    if (!obj || !obj.userData.home) return;
    const h = obj.userData.home;
    gsap.to(obj.position, { x: h.x, y: h.y, z: h.z, duration: 0.45, ease: 'power2.out' });
    if (obj.userData.homeRot) gsap.to(obj.rotation, { x: obj.userData.homeRot.x, y: obj.userData.homeRot.y, z: obj.userData.homeRot.z, duration: 0.45 });
  }

  function useOnPot(tool) {
    const toolObj = tool === S.dish ? S.dish.userData.seed : tool;
    const needsWaterNow = S.step === 4 && S.needsWater;
    if (needsWaterNow && tool === S.can) { waterPlant(true); return; }
    if (tool !== expectedTool()) {
      returnHome(toolObj);
      const cur = STEPS[S.step] ? STEPS[S.step].key : 'observe';
      say(needsWaterNow ? 'dry' : cur, MSG.notYet);
      wobble(expectedTool() || S.can);
      return;
    }
    if (tool === S.shovel) addSoil();
    else if (tool === S.dish) plantSeed();
    else if (tool === S.can) waterPlant(false);
  }

  function wobble(o) {
    if (!o) return;
    gsap.fromTo(o.rotation, { z: o.rotation.z + 0.15 }, { z: o.rotation.z, duration: 0.6, ease: 'elastic.out(1,0.3)' });
  }

  function completeStep() {
    S.step++;
    renderSteps();
    const el = document.getElementById('step-' + (S.step - 1));
    if (el) gsap.fromTo(el, { scale: 1.06 }, { scale: 1, duration: 0.4 });
    if (S.step < 4) say(STEPS[S.step].key);
    else { say('observe'); }
    renderOverlay();
  }

  function tl(opts) { const t = gsap.timeline(opts); S.tweens.push(t); return t; }
  function track(t) { S.tweens.push(t); return t; }

  /* --- Étape 1 : choisir le pot ------------------------------------- */
  function choosePot() {
    S.busy = true;
    const c = S.L.center;
    tl({ onComplete: () => { S.busy = false; completeStep(); } })
      .to(S.pot.position, { y: TABLE_Y + 0.5, duration: 0.3, ease: 'power2.out' })
      .to(S.pot.position, { x: c[0], z: c[1], duration: 0.6, ease: 'power2.inOut' })
      .to(S.pot.position, { y: TABLE_Y, duration: 0.3, ease: 'bounce.out' });
  }

  /* --- Étape 2 : mettre la terre ------------------------------------ */
  function soilTopY() { return 0.15 + 0.5 * S.soilLevel; }

  function setSoil(level) {
    S.soilLevel = level;
    const soil = S.pot.userData.soil;
    soil.visible = level > 0.001;
    const h = Math.max(0.002, 0.5 * level);
    // cône tronqué qui épouse l'intérieur du pot
    const geo = new THREE.CylinderGeometry(potInnerRadius(0.15 + h), potInnerRadius(0.15), h, 48, 1);
    geo.translate(0, h / 2, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > h - 0.0001 && Math.hypot(pos.getX(i), pos.getZ(i)) > 0.01 && Math.hypot(pos.getX(i), pos.getZ(i)) < potInnerRadius(0.15 + h) - 0.02) pos.setY(i, h + (Math.random() - 0.5) * 0.02);
    }
    geo.computeVertexNormals();
    soil.geometry.dispose();
    soil.geometry = geo;
    soil.scale.set(1, 1, 1);
  }

  function addSoil() {
    S.busy = true;
    const sh = S.shovel, load = sh.userData.load;
    const sack = S.sack.position, pot = S.pot.position;
    const target = Math.min(1, S.soilLevel + 0.5);
    const proxy = { v: S.soilLevel };
    tl({
      onComplete: () => {
        S.busy = false;
        S.scoops++;
        returnHome(sh);
        if (S.scoops >= 2) completeStep(); else { say('soil2'); renderOverlay(); }
      }
    })
      .to(sh.rotation, { x: 0, y: 0, z: 0, duration: 0.2 })
      .to(sh.position, { x: sack.x - 0.2, z: sack.z, y: TABLE_Y + 1.0, duration: 0.45, ease: 'power2.inOut' }, '<')
      .to(sh.rotation, { z: -0.5, duration: 0.25 })
      .to(sh.position, { y: TABLE_Y + 0.5, duration: 0.3 }, '<')
      .add(() => { load.visible = true; })
      .to(sh.rotation, { z: 0.15, duration: 0.25 })
      .to(sh.position, { y: TABLE_Y + 1.25, duration: 0.25 })
      .to(sh.position, { x: pot.x - 0.22, z: pot.z, duration: 0.5, ease: 'power2.inOut' })
      .to(sh.position, { y: TABLE_Y + 1.0, duration: 0.2 })
      .to(sh.rotation, { x: -1.2, duration: 0.35 })
      .add(() => { load.visible = false; })
      .to(proxy, { v: target, duration: 0.5, onUpdate: () => setSoil(proxy.v) }, '<')
      .to(sh.rotation, { x: 0, z: 0, duration: 0.25 });
  }

  /* --- Étape 3 : planter la graine ---------------------------------- */
  function plantSeed() {
    S.busy = true;
    const seed = S.dish.userData.seed;
    const pot = S.pot.position;
    const local = new THREE.Vector3(pot.x - S.dish.position.x, 0, pot.z - S.dish.position.z);
    const surf = TABLE_Y + soilTopY() - S.dish.position.y;
    tl({
      onComplete: () => {
        seed.visible = false;
        S.plant.visible = true;
        S.plant.position.set(pot.x, TABLE_Y + soilTopY(), pot.z);
        setGrowth(S.plant, 0, 0);
        S.busy = false;
        completeStep();
      }
    })
      .to(seed.position, { x: local.x, z: local.z, y: surf + 0.35, duration: 0.4, ease: 'power2.inOut' })
      .to(seed.position, { y: surf + 0.06, duration: 0.35, ease: 'power2.in' })
      .to(seed.position, { y: surf - 0.1, duration: 0.6, ease: 'power1.inOut', delay: 0.2 })
      .add(() => soilBump(), '<');
  }

  function soilBump() {
    const s = S.pot.userData.soil;
    gsap.fromTo(s.scale, { y: s.scale.y * 1.08 }, { y: s.scale.y, duration: 0.5 });
  }

  /* --- Étape 4 : arroser -------------------------------------------- */
  function waterPlant(again) {
    S.busy = true;
    const can = S.can, pot = S.pot.position;
    const side = pot.x > 0 ? 1 : -1;
    // on place l'arrosoir pour que le bec soit au‑dessus du pot
    const yaw = side > 0 ? 0 : Math.PI;
    tl({
      onComplete: () => {
        returnHome(can);
        S.busy = false;
        if (again) {
          S.needsWater = false;
          track(gsap.to(S, { droop: 0, duration: 1, onUpdate: () => setGrowth(S.plant, S.day, S.droop) }));
          say(['النبتة شربت الماء واستعادت نشاطها! تابع الملاحظة ☀️', 'La plante a bu et elle va mieux ! Continue d\'observer ☀️']);
          renderOverlay();
        } else {
          completeStep();
        }
      }
    })
      .to(can.rotation, { x: 0, y: yaw, z: 0, duration: 0.3 })
      .to(can.position, { x: pot.x - side * 0.85, z: pot.z, y: TABLE_Y + 0.75, duration: 0.5, ease: 'power2.inOut' })
      .to(can.rotation, { z: -0.55, duration: 0.4 })
      .add(() => { S.dropsT = 1.8; })
      .to({}, { duration: 1.8 })
      .add(() => darkenSoil(true), '-=1.2')
      .to(can.rotation, { z: 0, duration: 0.3 });
  }

  function darkenSoil(wet) {
    const m = S.pot.userData.soilMat;
    const c = new THREE.Color(wet ? 0x6a5a52 : 0xffffff);
    gsap.to(m.color, { r: c.r, g: c.g, b: c.b, duration: 1.0 });
  }

  /* --- Étape 5 : observer ------------------------------------------- */
  function nextDay() {
    if (!S || S.busy || S.needsWater || S.day >= LAST_DAY) return;
    S.busy = true;
    renderOverlay();
    const from = S.day, to = S.day + 1;
    const proxy = { d: from };
    const bg = S.ctx.scene.background;
    const day = new THREE.Color(0xdbeafe), night = new THREE.Color(0x1e293b);
    const lights = S.ctx.decor;
    tl({
      onComplete: () => {
        S.day = to;
        S.busy = false;
        if (S.day === DRY_DAY && !S.secondWater) {
          S.needsWater = true;
          S.secondWater = true;
          darkenSoil(false);
          track(gsap.to(S, { droop: 1, duration: 1, onUpdate: () => setGrowth(S.plant, S.day, S.droop) }));
          say('dry');
        } else if (S.day >= LAST_DAY) {
          finish();
        } else {
          const note = DAY_NOTES.filter(n => n[0] <= S.day).pop();
          say([note[1], note[2]]);
        }
        renderOverlay();
      }
    })
      .to(bg, { r: night.r, g: night.g, b: night.b, duration: 0.35 })
      .to(lights.sun, { intensity: 0.15, duration: 0.35 }, '<')
      .to(lights.hemi, { intensity: 0.25, duration: 0.35 }, '<')
      .to(proxy, { d: to, duration: 0.9, ease: 'power1.inOut', onUpdate: () => setGrowth(S.plant, proxy.d, S.droop || 0) })
      .to(bg, { r: day.r, g: day.g, b: day.b, duration: 0.45 }, '-=0.5')
      .to(lights.sun, { intensity: lights.sun.userData.base, duration: 0.45 }, '<')
      .to(lights.hemi, { intensity: lights.hemi.userData.base, duration: 0.45 }, '<');
  }

  function finish() {
    renderSteps();
    const last = document.getElementById('step-4');
    if (last) { last.classList.add('completed'); last.querySelector('.step-checkbox').textContent = '✓'; }
    say('done');
    S.confettiT = 0.01;
    S.confetti.forEach((p, i) => {
      p.m.visible = true;
      p.m.position.set(S.pot.position.x, TABLE_Y + 1.4, S.pot.position.z);
      p.v.set((Math.random() - 0.5) * 3, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 3);
      p.spin.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      p.life = 2.5 + Math.random();
    });
    try { if (window.markExperimentDone) window.markExperimentDone('plantation'); } catch (e) {}
  }

  function toggleXray() {
    if (!S) return;
    S.xray = !S.xray;
    const u = S.pot.userData;
    [u.potMat, u.soilMat].forEach(m => {
      m.transparent = S.xray;
      m.opacity = S.xray ? (m === u.potMat ? 0.18 : 0.35) : 1;
      m.depthWrite = !S.xray;
      m.needsUpdate = true;
    });
    renderOverlay();
  }

  /* ------------------------------------------------------------------ */
  /* Boucle                                                              */
  /* ------------------------------------------------------------------ */

  function update(dt, t) {
    if (!S) return;
    // Flèche d'aide
    let target = expectedTool();
    if (S.step === 4) target = S.needsWater ? S.can : null;
    if (S.selected) target = S.pot;
    const showArrow = target && !S.drag && !S.busy;
    S.arrow.visible = !!showArrow;
    if (showArrow) {
      const p = target.getWorldPosition(S.tmp);
      const h = target === S.pot ? 1.15 : target === S.can ? 1.0 : 0.7;
      S.arrow.position.set(p.x, TABLE_Y + h + Math.sin(t * 4) * 0.08, p.z);
      S.arrow.rotation.y = t;
    }

    // Anneau de dépôt
    const showRing = S.step > 0 && (S.drag || S.selected) && (S.downAt ? S.downAt.moved || S.selected : true);
    S.ring.visible = !!showRing;
    if (showRing) {
      S.ring.position.set(S.pot.position.x, TABLE_Y + 0.02, S.pot.position.z);
      const k = 1 + Math.sin(t * 6) * 0.06;
      S.ring.scale.set(k, k, k);
    }

    // Gouttes d'eau
    if (S.dropsT > 0) {
      S.dropsT -= dt;
      const tip = S.can.userData.tip.getWorldPosition(new THREE.Vector3());
      for (let n = 0; n < 3; n++) {
        const d = S.drops.find(p => p.life <= 0);
        if (!d) break;
        d.life = 1.2;
        d.m.visible = true;
        d.m.position.copy(tip).add(new THREE.Vector3((Math.random() - 0.5) * 0.08, 0, (Math.random() - 0.5) * 0.08));
        const dir = S.pot.position.x > S.can.position.x ? 1 : -1;
        d.v.set(dir * (0.5 + Math.random() * 0.3), 0.2, (Math.random() - 0.5) * 0.3);
      }
    }
    const floorY = TABLE_Y + soilTopY();
    S.drops.forEach(d => {
      if (d.life <= 0) return;
      d.life -= dt;
      d.v.y -= 9.8 * dt;
      d.m.position.addScaledVector(d.v, dt);
      if (d.m.position.y < floorY || d.life <= 0) { d.life = 0; d.m.visible = false; }
    });

    // Confettis
    if (S.confettiT > 0) {
      let alive = 0;
      S.confetti.forEach(p => {
        if (p.life <= 0) return;
        alive++;
        p.life -= dt;
        p.v.y -= 4 * dt;
        p.v.multiplyScalar(0.99);
        p.m.position.addScaledVector(p.v, dt);
        p.m.rotation.x += p.spin.x * dt; p.m.rotation.y += p.spin.y * dt;
        if (p.m.position.y < TABLE_Y + 0.01) { p.m.position.y = TABLE_Y + 0.01; p.v.set(0, 0, 0); p.spin.set(0, 0, 0); }
        if (p.life <= 0) p.m.visible = false;
      });
      if (!alive) S.confettiT = 0;
    }

    // Légère respiration de la plante
    if (S.plant.visible && S.day > 4) S.plant.rotation.z = Math.sin(t * 1.3) * 0.02;
  }

  /* ------------------------------------------------------------------ */
  /* API publique                                                        */
  /* ------------------------------------------------------------------ */

  function speak() {
    if (!S || !window.speechSynthesis) return;
    const txt = document.querySelector('#guide-text .msg-ar');
    const fr = document.querySelector('#guide-text .msg-fr');
    window.speechSynthesis.cancel();
    const voices = window.speechSynthesis.getVoices();
    const ar = voices.find(v => /^ar/i.test(v.lang));
    if (ar && txt) {
      const u = new SpeechSynthesisUtterance(txt.textContent.replace(/[^\p{L}\p{N}\s!؟?.,،]/gu, ''));
      u.voice = ar; u.lang = ar.lang; u.rate = 0.9;
      window.speechSynthesis.speak(u);
    } else if (fr) {
      const u = new SpeechSynthesisUtterance(fr.textContent.replace(/[^\p{L}\p{N}\s!?.,'’]/gu, ''));
      u.lang = 'fr-FR'; u.rate = 0.95;
      window.speechSynthesis.speak(u);
    }
  }

  function restart() {
    if (!S) return;
    if (window.LabQuiz) LabQuiz.hide();
    const ctx = S.ctx;
    stop();
    start(ctx);
  }

  window.PlantationLab = {
    start, stop, restart, nextDay, toggleXray, speak,
    onResize: () => { if (S) fitCamera(S.ctx); },
    // pour les tests automatiques
    _state: () => S,
    _use: name => { if (S) useOnPot({ pot: S.pot, shovel: S.shovel, seed: S.dish, can: S.can }[name]); },
    _choosePot: () => { if (S && S.step === 0) choosePot(); }
  };
})();
