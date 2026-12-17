/*
 * Lab3D — LabKit : moteur commun des expériences interactives 3D.
 *
 * Une expérience est décrite par un objet « def » :
 *   {
 *     steps: [{ ar, fr }],              // étapes affichées dans le panneau
 *     intro: [ar, fr],                  // première consigne
 *     build(api),                       // crée les objets 3D (api.tool / api.target)
 *     onDrop(tool, target, api),        // un outil a été déposé sur une cible
 *     onTap(item, api),                 // un objet a été touché (sans glisser)
 *     hint(api) -> objet3D | null,      // objet à montrer avec la flèche jaune
 *     update(dt, t, api),               // animation à chaque image (optionnel)
 *     camera: { landscape:{pos,target,fov}, portrait:{...} }
 *   }
 * L'élève fait glisser les outils (souris ou doigt) et les dépose sur une
 * cible, ou touche l'outil puis la cible.
 */
(function () {
  const TABLE_Y = window.LabDecor ? window.LabDecor.TABLE_Y : -0.7;
  let K = null; // expérience en cours

  /* ------------------------------------------------------------------ */
  /* Matériaux et modèles communs                                        */
  /* ------------------------------------------------------------------ */
  const M = {
    std: (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6 }, o || {})),
    glass: (o) => new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.05, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }, o || {})),
    liquid: (color, opacity) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity: opacity == null ? 0.7 : opacity, roughness: 0.15, depthWrite: false }),
    metal: (color) => new THREE.MeshStandardMaterial({ map: window.Tex ? Tex.metal().map : null, color: color || 0xe2e6ea, metalness: 0.35, roughness: 0.32 })
  };

  function shadows(o) { o.traverse(c => { if (c.isMesh && !c.material.transparent) { c.castShadow = true; c.receiveShadow = true; } }); return o; }

  function proxy(r, h, y, sx) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    m.position.y = y; if (sx) m.scale.x = sx;
    m.userData.isProxy = true;
    return m;
  }

  // Bécher gradué avec liquide réglable (level 0..1)
  function beaker(opts) {
    opts = opts || {};
    const r = opts.r || 0.32, h = opts.h || 0.6;
    if (window.KitModels) {
      const g = window.KitModels.beakerShell(r, h);
      const liqGeo = new THREE.CylinderGeometry(r - 0.008, r * 0.95, 1, 40); liqGeo.translate(0, 0.5, 0);
      const liquid = new THREE.Mesh(liqGeo, M.liquid(opts.color || 0x7cc7ff, opts.opacity));
      liquid.position.y = 0.015; liquid.renderOrder = 1;
      g.add(liquid);
      g.add(proxy(r + 0.12, h + 0.1, h / 2));
      g.userData.liquid = liquid; g.userData.h = h; g.userData.r = r;
      setLevel(g, opts.level == null ? 0.6 : opts.level);
      return g;
    }
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.97, h, 36, 1, true), M.glass());
    wall.position.y = h / 2;
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(r * 0.97, 36), M.glass({ opacity: 0.4 }));
    bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.005;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 36), M.glass({ opacity: 0.5 }));
    lip.rotation.x = Math.PI / 2; lip.position.y = h;
    // graduations
    const marks = new THREE.Group();
    for (let i = 1; i <= 4; i++) {
      const mk = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.008, 0.008), M.std(0x334155));
      mk.position.set(0, h * i / 5, r + 0.003); marks.add(mk);
    }
    const liqGeo = new THREE.CylinderGeometry(r * 0.95, r * 0.93, 1, 36); liqGeo.translate(0, 0.5, 0);
    const liquid = new THREE.Mesh(liqGeo, M.liquid(opts.color || 0x7cc7ff, opts.opacity));
    liquid.position.y = 0.01;
    liquid.renderOrder = 1;
    g.add(liquid, wall, bottom, lip, marks);
    g.add(proxy(r + 0.12, h + 0.1, h / 2));
    g.userData.liquid = liquid;
    g.userData.h = h; g.userData.r = r;
    setLevel(g, opts.level == null ? 0.6 : opts.level);
    return g;
  }
  function setLevel(b, level) {
    b.userData.level = level;
    const l = b.userData.liquid;
    l.visible = level > 0.005;
    l.scale.y = Math.max(0.001, level * b.userData.h * 0.95);
  }

  // Pot / bocal de produit (sel, sable, sucre…)
  function productJar(color, labelAr, labelFr, grain) {
    if (window.KitModels) {
      const kind = grain ? 'sand' : /SEL/.test(labelFr) ? 'salt' : 'sugar';
      const j = window.KitModels.jarProduct(kind, labelAr, labelFr, kind === 'sand' ? 0x16a34a : kind === 'salt' ? 0x2563eb : 0xdc2626);
      j.add(proxy(0.28, 0.55, 0.25));
      return j;
    }
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 28, 1, true), M.glass({ opacity: 0.25 }));
    body.position.y = 0.21;
    const content = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.28, 28), M.std(color, { roughness: grain ? 1 : 0.5 }));
    content.position.y = 0.15;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 28), M.std(0xef4444));
    lid.position.y = 0.45;
    const tex = window.LabDecor.canvasTexture(256, 96, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#0f172a'; c.textAlign = 'center';
      c.font = 'bold 40px Cairo, Arial'; c.fillText(labelAr, w / 2, 42);
      c.font = 'bold 26px Outfit, Arial'; c.fillText(labelFr, w / 2, 82);
    });
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.203, 0.203, 0.14, 28, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    label.position.y = 0.24; label.rotation.y = Math.PI;
    g.add(content, body, lid, label);
    shadows(g);
    g.add(proxy(0.28, 0.55, 0.25));
    return g;
  }

  function spoon() {
    if (window.KitModels) {
      const w = new THREE.Group(); w.add(window.KitModels.teaspoon());
      w.add(proxy(0.22, 0.25, 0.1, 2.2));
      return w;
    }
    const g = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.6, 10), M.metal());
    handle.rotation.z = Math.PI / 2; handle.position.x = -0.25;
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.metal());
    bowl.scale.set(1.5, 0.6, 1); bowl.position.x = 0.1;
    g.add(handle, bowl);
    g.position.y = 0.04;
    const w = new THREE.Group(); w.add(shadows(g));
    w.add(proxy(0.22, 0.25, 0.1, 2.2));
    return w;
  }

  function labelSprite(text, color) {
    const meas = document.createElement('canvas').getContext('2d');
    meas.font = 'bold 34px Cairo, Outfit, Arial';
    const W = Math.ceil(meas.measureText(text).width + 48);
    const tex = window.LabDecor.canvasTexture(W, 80, (c, w, h) => {
      c.fillStyle = color || 'rgba(15,23,42,0.85)';
      const r = 24; c.beginPath(); c.moveTo(r, 0); c.arcTo(w, 0, w, h, r); c.arcTo(w, h, 0, h, r); c.arcTo(0, h, 0, 0, r); c.arcTo(0, 0, w, 0, r); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 34px Cairo, Outfit, Arial';
      c.fillText(text, w / 2, 52);
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
    const aspect = W / 80;
    // la largeur suit toujours la longueur du texte : seule la hauteur demandée compte
    s.scale.set = function (x, y, z) { return THREE.Vector3.prototype.set.call(this, y * aspect, y, z); };
    s.scale.set(0, 0.2, 1);
    s.renderOrder = 10;
    return s;
  }

  /* ------------------------------------------------------------------ */
  /* Particules                                                          */
  /* ------------------------------------------------------------------ */
  function particles(n, color, size, shape) {
    const geo = shape === 'box' ? new THREE.BoxGeometry(size, size, size) : new THREE.SphereGeometry(size, 6, 5);
    const mat = M.std(color, { roughness: 0.8 });
    const list = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat); m.visible = false; K.root.add(m);
      list.push({ m, v: new THREE.Vector3(), life: 0, floor: -99 });
    }
    return {
      list, mat,
      emit(pos, vel, spread, floorY, life) {
        const p = list.find(q => q.life <= 0); if (!p) return;
        p.m.visible = true; p.m.position.copy(pos).add(new THREE.Vector3((Math.random() - .5) * spread, 0, (Math.random() - .5) * spread));
        p.v.copy(vel).add(new THREE.Vector3((Math.random() - .5) * 0.3, 0, (Math.random() - .5) * 0.3));
        p.floor = floorY; p.life = life || 1.5;
      },
      step(dt, g) {
        list.forEach(p => {
          if (p.life <= 0) return;
          p.life -= dt; p.v.y -= (g == null ? 9.8 : g) * dt; p.m.position.addScaledVector(p.v, dt);
          if (p.m.position.y < p.floor || p.life <= 0) { p.life = 0; p.m.visible = false; }
        });
      }
    };
  }

  /* ------------------------------------------------------------------ */
  /* Interface                                                           */
  /* ------------------------------------------------------------------ */
  function say(ar, fr) {
    document.getElementById('guide-text').innerHTML =
      `<div class="msg-ar" dir="rtl" lang="ar">${ar}</div><div class="msg-fr">${fr}</div>` +
      `<button class="speak-btn" type="button" onclick="LabKit.speak()">🔊 استمع / Écouter</button>`;
  }
  function renderSteps() {
    const c = document.getElementById('steps-container');
    c.innerHTML = K.def.steps.map((st, i) =>
      `<div class="step-item ${i < K.step ? 'completed' : ''} ${i === K.step ? 'current' : ''}" id="step-${i}">
        <div class="step-checkbox">${i < K.step ? '✓' : i + 1}</div>
        <div><div dir="rtl" lang="ar" class="step-ar">${st.ar}</div><div class="step-fr">${st.fr}</div></div>
      </div>`).join('') + (K.table ? renderTable() : '');
  }
  function renderTable() {
    const t = K.table;
    return `<div class="obs-table"><div class="obs-title"><span dir="rtl">${t.titleAr}</span> · ${t.titleFr}</div>
      <table><thead><tr>${t.cols.map(c => `<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${t.rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function renderOverlay() {
    const o = document.getElementById('lab-overlay'); if (!o) return;
    const extra = K.def.overlay ? K.def.overlay(api()) : '';
    const canRedo = !window.canRestartLab || window.canRestartLab();
    o.innerHTML = (extra || '') + (canRedo ? `<div class="ov-row"><button class="ov-btn ghost" onclick="LabKit.restart()">↺ <span>أعد / Recommencer</span></button></div>` : '');
  }

  /* ------------------------------------------------------------------ */
  /* API passée aux expériences                                          */
  /* ------------------------------------------------------------------ */
  function api() {
    return K.api || (K.api = {
      TABLE_Y, M, beaker, setLevel, productJar, spoon, labelSprite, particles, shadows, proxy,
      get root() { return K.root; },
      get scene() { return K.ctx.scene; },
      get camera() { return K.ctx.camera; },
      get decor() { return K.ctx.decor; },
      get step() { return K.step; },
      get portrait() { return K.portrait; },
      state: {},
      at(xz, y) { return new THREE.Vector3(xz[0], TABLE_Y + (y || 0), xz[1]); },
      // Un outil que l'élève peut prendre
      tool(obj, id, opts) {
        obj.userData.kit = Object.assign({ id, draggable: true, lift: 0.45 }, opts || {});
        // objets à manipuler plus grands, comme dans la plantation
        const sc = obj.userData.kit.scale != null ? obj.userData.kit.scale : (K.def.toolScale != null ? K.def.toolScale : 1.45);
        if (sc !== 1) obj.scale.multiplyScalar(sc);
        obj.userData.baseScale = obj.scale.x;
        if (sc !== 1) obj.traverse(c => { if (c.userData.isProxy) c.scale.multiplyScalar(1.12 / sc); });
        obj.userData.home = obj.position.clone();
        obj.userData.homeRot = obj.rotation.clone();
        K.items.push(obj); K.root.add(obj); return obj;
      },
      // Un endroit où l'on dépose (bécher, bac, pince…)
      target(obj, id, opts) {
        obj.userData.kit = Object.assign({ id, target: true, radius: 0.6 }, opts || {});
        if (!obj.parent) K.root.add(obj);
        if (!K.items.includes(obj)) K.items.push(obj);
        return obj;
      },
      item(id) { return K.items.find(o => o.userData.kit.id === id); },
      setHome(obj) { obj.userData.home = obj.position.clone(); obj.userData.homeRot = obj.rotation.clone(); },
      returnHome,
      say: (ar, fr) => { K.lastSay = [ar, fr]; say(ar, fr); },
      completeStep() {
        K.step++;
        renderSteps(); renderOverlay();
        const el = document.getElementById('step-' + (K.step - 1));
        if (el) gsap.fromTo(el, { scale: 1.06 }, { scale: 1, duration: 0.4 });
        if (K.step >= K.def.steps.length) finish();
      },
      setTable(t) { K.table = t; renderSteps(); },
      refreshUI() { renderSteps(); renderOverlay(); },
      tl(opts) { const t = gsap.timeline(opts); K.tweens.push(t); return t; },
      tween(target, vars) { const t = gsap.to(target, vars); K.tweens.push(t); return t; },
      busy(b) { K.busy = b; },
      wrong(ar, fr) { api().say('ليس بعد! ' + ar, 'Pas encore ! ' + fr); },
      done(ar, fr) { K.doneMsg = [ar, fr]; }
    });
  }

  function finish() {
    const msg = K.doneMsg || ['أحسنت! 🎉', 'Bravo ! 🎉'];
    say(msg[0], msg[1]);
    // confettis
    const conf = [];
    const colors = [0xf43f5e, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7];
    for (let i = 0; i < 70; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.1), new THREE.MeshBasicMaterial({ color: colors[i % 5], side: THREE.DoubleSide }));
      m.position.set(0, TABLE_Y + 1.6, 0.3); K.root.add(m);
      conf.push({ m, v: new THREE.Vector3((Math.random() - .5) * 3.5, 2 + Math.random() * 2.5, (Math.random() - .5) * 3), life: 3 });
    }
    K.confetti = conf;
    try { if (window.markExperimentDone) window.markExperimentDone(K.expId); } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /* Interactions                                                        */
  /* ------------------------------------------------------------------ */
  function setPointer(e) {
    const r = K.ctx.renderer.domElement.getBoundingClientRect();
    K.ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    K.ray.setFromCamera(K.ptr, K.ctx.camera);
  }
  function pick(e) {
    setPointer(e);
    const proxies = [];
    K.items.forEach(o => { if (!o.visible || o.userData.kit.disabled) return; o.traverse(c => { if (c.userData.isProxy) { c.userData.owner = o; proxies.push(c); } }); });
    const hits = K.ray.intersectObjects(proxies, false);
    // on préfère un outil à une cible quand les deux se superposent
    // parmi les outils touchés, on garde celui dont le centre à l'écran est le plus proche du doigt
    let tool = null, best = Infinity;
    const v = new THREE.Vector3(), bb = new THREE.Box3();
    hits.forEach(h => {
      const o = h.object.userData.owner;
      if (!o.userData.kit.draggable) return;
      bb.setFromObject(o); bb.getCenter(v); v.project(K.ctx.camera);
      const d = Math.hypot(v.x - K.ptr.x, v.y - K.ptr.y);
      if (d < best) { best = d; tool = h; }
    });
    const h = tool || hits[0];
    return h ? h.object.userData.owner : null;
  }
  function onDown(e) {
    if (!K || K.busy) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const o = pick(e);
    if (!o) return;
    K.ctx.controls.enabled = false;
    e.preventDefault();
    K.down = { x: e.clientX, y: e.clientY, obj: o, moved: false };
    if (o.userData.kit.draggable) {
      K.drag = o;
      gsap.to(o.position, { y: o.userData.home.y + o.userData.kit.lift, duration: 0.2 });
    }
  }
  function onMove(e) {
    if (!K || !K.down) return;
    if (Math.hypot(e.clientX - K.down.x, e.clientY - K.down.y) > 8) K.down.moved = true;
    if (!K.drag || !K.down.moved) return;
    setPointer(e);
    K.plane.constant = -(TABLE_Y + K.drag.userData.kit.lift);
    if (!K.ray.ray.intersectPlane(K.plane, K.tmp)) return;
    const p = K.drag.parent.worldToLocal(K.tmp.clone());
    K.drag.position.x = THREE.MathUtils.clamp(p.x, -3.8, 3.8);
    K.drag.position.z = THREE.MathUtils.clamp(p.z, -2.0, 2.1);
    K.hover = nearestTarget(K.drag);
  }
  function targetUnderPointer(tool) {
    const proxies = [];
    K.items.forEach(o => {
      const k = o.userData.kit;
      if (!k.target || o === tool || !o.visible || k.disabled) return;
      o.traverse(c => { if (c.userData.isProxy) { c.userData.owner = o; proxies.push(c); } });
    });
    const hits = K.ray.intersectObjects(proxies, false);
    if (!hits.length) return null;
    if (hits.length === 1) return hits[0].object.userData.owner;
    // plusieurs cibles sous le doigt : on garde celle qui est le plus près du point visé sur la table
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TABLE_Y + 0.1));
    const pt = K.ray.ray.intersectPlane(pl, new THREE.Vector3());
    if (!pt) return hits[0].object.userData.owner;
    let best = null, bd = 1e9;
    hits.forEach(h => { const o = h.object.userData.owner, p = o.getWorldPosition(new THREE.Vector3()); const d = Math.hypot(p.x - pt.x, p.z - pt.z); if (d < bd) { bd = d; best = o; } });
    return best;
  }
  function nearestTarget(tool) {
    const under = targetUnderPointer(tool);
    if (under) return under;
    const wp = tool.getWorldPosition(new THREE.Vector3());
    let best = null, bd = 1e9;
    K.items.forEach(o => {
      const k = o.userData.kit;
      if (!k.target || o === tool || !o.visible || k.disabled) return;
      const tp = o.getWorldPosition(new THREE.Vector3());
      const d = Math.hypot(wp.x - tp.x, wp.z - tp.z);
      if (d < k.radius && d < bd) { bd = d; best = o; }
    });
    return best;
  }
  function onUp(e) {
    if (!K || !K.down) return;
    const d = K.down; K.down = null;
    K.ctx.controls.enabled = true;
    const drag = K.drag; K.drag = null; K.hover = null;
    if (!d.moved) {
      if (drag) returnHome(drag);
      if (K.selected && d.obj !== K.selected && d.obj.userData.kit.target) {
        const s = K.selected; K.selected = null; drop(s, d.obj); return;
      }
      if (drag) { K.selected = drag; bounce(drag); return; }
      K.selected = null;
      if (K.def.onTap) K.def.onTap(d.obj, api());
      return;
    }
    if (!drag) return;
    setPointer(e);
    const t = nearestTarget(drag);
    if (t) drop(drag, t); else returnHome(drag);
  }
  function drop(tool, target) {
    const ok = K.def.onDrop ? K.def.onDrop(tool, target, api()) : false;
    if (ok === false) { returnHome(tool); wobble(target); }
  }
  function returnHome(o) {
    const h = o.userData.home, r = o.userData.homeRot;
    gsap.to(o.position, { x: h.x, y: h.y, z: h.z, duration: 0.45, ease: 'power2.out' });
    if (r) gsap.to(o.rotation, { x: r.x, y: r.y, z: r.z, duration: 0.45 });
  }
  function bounce(o) { const b = o.userData.baseScale || (o.userData.baseScale = o.scale.x); gsap.fromTo(o.scale, { x: b * 1.15, y: b * 1.15, z: b * 1.15 }, { x: b, y: b, z: b, duration: 0.5, ease: 'elastic.out(1,0.4)' }); }
  function wobble(o) { gsap.fromTo(o.rotation, { z: o.rotation.z + 0.12 }, { z: o.rotation.z, duration: 0.6, ease: 'elastic.out(1,0.3)' }); }

  /* ------------------------------------------------------------------ */
  /* Boucle                                                              */
  /* ------------------------------------------------------------------ */
  function update(dt, t) {
    if (!K) return;
    // flèche d'aide
    let h = K.selected ? null : (K.def.hint ? K.def.hint(api()) : null);
    const show = h && !K.drag && !K.busy && K.step < K.def.steps.length;
    K.arrow.visible = !!show;
    if (show) {
      const box = new THREE.Box3().setFromObject(h);
      const c = h.getWorldPosition(new THREE.Vector3());
      K.arrow.position.set(c.x, Math.max(box.max.y, TABLE_Y + 0.3) + 0.3 + Math.sin(t * 4) * 0.07, c.z);
      K.arrow.rotation.y = t;
    }
    // anneau de dépôt
    const ringOn = K.hover || (K.selected ? null : null);
    K.ring.visible = !!K.hover;
    if (K.hover) {
      const p = K.hover.getWorldPosition(new THREE.Vector3());
      K.ring.position.set(p.x, TABLE_Y + 0.02, p.z);
      const s = K.hover.userData.kit.radius * (1 + Math.sin(t * 6) * 0.05);
      K.ring.scale.set(s, s, s);
    }
    if (K.selected) {
      // l'objet choisi flotte légèrement
      K.selected.position.y = K.selected.userData.home.y + 0.12 + Math.sin(t * 5) * 0.04;
    }
    if (K.def.update) K.def.update(dt, t, api());
    if (K.confetti) {
      K.confetti.forEach(p => {
        if (p.life <= 0) return; p.life -= dt; p.v.y -= 4 * dt; p.v.multiplyScalar(0.99);
        p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += 5 * dt; p.m.rotation.y += 3 * dt;
        if (p.m.position.y < TABLE_Y + 0.01) { p.m.position.y = TABLE_Y + 0.01; p.v.set(0, 0, 0); }
        if (p.life <= 0) p.m.visible = false;
      });
    }
  }

  // Rapproche les objets les uns des autres (scène plus dense, caméra plus proche)
  function compact(f) {
    if (f === 1) return;
    K.items.forEach(o => {
      if (o.parent !== K.root) return;
      o.position.x *= f; o.position.z = 0.2 + (o.position.z - 0.2) * f;
      if (o.userData.home) { o.userData.home.x = o.position.x; o.userData.home.z = o.position.z; }
    });
  }

  function fitCamera() {
    const { camera, controls, container } = K.ctx;
    const aspect = (container.clientWidth || 1) / (container.clientHeight || 1);
    const cam = K.def.camera || {};
    if (aspect < 0.95) {
      const c = cam.portrait || { pos: [0, 6.0, 5.0], target: [0, -0.7, 0.2], fov: 50 };
      camera.fov = c.fov; camera.position.set(c.pos[0] * 0.8, c.pos[1] * 0.8, c.pos[2] * 0.8); controls.target.set(...c.target);
    } else {
      const c = cam.landscape || { pos: [0, 3.3, 5.0], target: [0, -0.6, 0.2], fov: 42 };
      camera.fov = c.fov; camera.position.set(c.pos[0] * 0.7, c.pos[1] * 0.7, c.pos[2] * 0.7); controls.target.set(...c.target);
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    controls.update();
    // Recule la caméra jusqu'à ce que tous les objets soient visibles
    const box = new THREE.Box3();
    K.items.forEach(o => { if (o.visible) box.expandByObject(o); });
    if (box.isEmpty()) return;
    const corners = [];
    [box.min.x, box.max.x].forEach(x => [box.min.y, box.max.y].forEach(y => [box.min.z, box.max.z].forEach(z => corners.push(new THREE.Vector3(x, y, z)))));
    // vise le centre des objets et part de très près, puis recule juste assez
    const ctr = box.getCenter(new THREE.Vector3());
    const dir = camera.position.clone().sub(controls.target).normalize();
    controls.target.set(ctr.x, TABLE_Y + 0.25, ctr.z);
    let d = 2;
    for (let i = 0; i < 60; i++) {
      camera.position.copy(controls.target).addScaledVector(dir, d);
      camera.lookAt(controls.target); camera.updateMatrixWorld();
      const ok = corners.every(c => { const v = c.clone().project(camera); return Math.abs(v.x) < 0.94 && v.y < 0.78 && v.y > -0.8; });
      if (ok) break;
      d *= 1.04;
    }
    controls.update();
  }

  /* ------------------------------------------------------------------ */
  /* Démarrage / arrêt                                                   */
  /* ------------------------------------------------------------------ */
  function start(ctx, expId) {
    stop();
    const def = (window.LabExperiments || {})[expId];
    if (!def) return false;
    const c = ctx.container;
    K = {
      ctx, def, expId, step: 0, items: [], tweens: [], busy: false, table: null,
      portrait: (c.clientWidth || 1) / (c.clientHeight || 1) < 1.3,
      ray: new THREE.Raycaster(), ptr: new THREE.Vector2(), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp: new THREE.Vector3()
    };
    K.root = new THREE.Group(); K.root.name = 'kit-' + expId; ctx.scene.add(K.root);

    const arrow = new THREE.Group();
    const amat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.4 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 20), amat); cone.rotation.x = Math.PI;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 12), amat); shaft.position.y = 0.2;
    arrow.add(cone, shaft); K.arrow = arrow; K.root.add(arrow);
    K.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 10, 48), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 }));
    K.ring.rotation.x = Math.PI / 2; K.ring.visible = false; K.root.add(K.ring);

    def.build(api());
    compact(def.compact != null ? def.compact : 0.8);
    fitCamera();
    const ctl = ctx.controls;
    ctl.enablePan = false; ctl.minDistance = 3; ctl.maxDistance = 14;
    ctl.maxPolarAngle = Math.PI * 0.47; ctl.minPolarAngle = Math.PI * 0.1;

    K.onDown = onDown; K.onMove = onMove; K.onUp = onUp;
    c.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    ctx.onFrame(update);

    renderSteps();
    const intro = def.intro || ['', ''];
    api().say(intro[0], intro[1]);
    renderOverlay();
    return true;
  }

  function stop() {
    if (!K) return;
    K.ctx.container.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    K.tweens.forEach(t => t.kill());
    K.items.forEach(o => gsap.killTweensOf([o.position, o.rotation, o.scale]));
    if (K.root.parent) K.root.parent.remove(K.root);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    const o = document.getElementById('lab-overlay'); if (o) o.innerHTML = '';
    K = null;
  }

  function speak() {
    if (!window.speechSynthesis) return;
    const ar = document.querySelector('#guide-text .msg-ar'), fr = document.querySelector('#guide-text .msg-fr');
    window.speechSynthesis.cancel();
    const v = window.speechSynthesis.getVoices().find(x => /^ar/i.test(x.lang));
    const clean = s => s.replace(/[^\p{L}\p{N}\s!؟?.,،'’]/gu, '');
    let u;
    if (v && ar) { u = new SpeechSynthesisUtterance(clean(ar.textContent)); u.voice = v; u.lang = v.lang; u.rate = 0.9; }
    else if (fr) { u = new SpeechSynthesisUtterance(clean(fr.textContent)); u.lang = 'fr-FR'; u.rate = 0.95; }
    if (u) window.speechSynthesis.speak(u);
  }

  function restart() {
    if (!K) return;
    if (window.LabQuiz) LabQuiz.hide();
    const ctx = K.ctx, id = K.expId;
    stop(); start(ctx, id);
  }

  window.LabKit = {
    start, stop, restart, speak,
    has: id => !!(window.LabExperiments || {})[id],
    onResize: () => { if (K) fitCamera(); },
    action: (name, ...args) => { if (K && K.def.actions && K.def.actions[name]) K.def.actions[name](api(), ...args); },
    // pour les tests automatiques
    _k: () => K,
    _drop: (toolId, targetId) => { if (K) drop(api().item(toolId), api().item(targetId)); },
    _tap: id => { if (K && K.def.onTap) K.def.onTap(api().item(id), api()); }
  };
  window.LabExperiments = window.LabExperiments || {};
})();
