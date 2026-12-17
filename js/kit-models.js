/*
 * Lab3D — modèles 3D réalistes des objets des expériences 2AP → 6AP.
 * Même principe que la plantation : formes tournées (Lathe), découpées (Extrude)
 * et textures dessinées (couleur + relief) au lieu de cubes et de sphères.
 * Chaque fonction renvoie un THREE.Group dont l'origine est posée sur la table.
 */
(function () {
  const cache = {};
  const V2 = (x, y) => new THREE.Vector2(x, y);

  /* ---------------- outils ---------------- */
  function rnd(seed) { let s = seed || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function tex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  function speckle(g, w, h, n, colors, rMin, rMax, alpha, r) {
    for (let i = 0; i < n; i++) {
      g.fillStyle = colors[Math.floor(r() * colors.length)]; g.globalAlpha = alpha * (0.4 + r() * 0.6);
      const rr = rMin + r() * (rMax - rMin);
      g.beginPath(); g.ellipse(r() * w, r() * h, rr, rr * (0.5 + r() * 0.8), r() * 3, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  }
  function noiseBump(seed, n, rMin, rMax, w, h) {
    const r = rnd(seed);
    return tex(w || 256, h || 256, (g, W, H) => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); speckle(g, W, H, n, ['#fff', '#000', '#aaa', '#444'], rMin, rMax, 0.35, r); });
  }
  function once(key, fn) { return cache[key] || (cache[key] = fn()); }
  function lathe(pts, segs, mat) { return new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => V2(p[0], p[1])), segs || 40), mat); }
  function shadows(o) { o.traverse(c => { if (c.isMesh && !(c.material && c.material.transparent)) { c.castShadow = true; c.receiveShadow = true; } }); return o; }
  function std(color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6 }, o || {})); }
  function glass(o) { return new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.04, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }, o || {})); }
  function metal(color, rough) { return new THREE.MeshStandardMaterial({ map: window.Tex ? Tex.metal().map : null, color: color || 0xdfe3e8, metalness: 0.4, roughness: rough == null ? 0.3 : rough }); }
  function brass() { return metal(0xd9a93a, 0.28); }
  // Petite déformation « organique » d'une géométrie (cailloux, pâte, pomme)
  function wobble(geo, amp, freq, seed) {
    const r = rnd(seed || 3), dirs = [];
    for (let i = 0; i < 6; i++) dirs.push(new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(freq * (0.6 + r())));
    const ph = dirs.map(() => r() * 6.28);
    const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      let d = 0; dirs.forEach((k, j) => { d += Math.sin(v.dot(k) + ph[j]); });
      const n = v.clone().normalize();
      v.addScaledVector(n, d * amp / 6);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }
  function textSprite(lines, opts) {
    opts = opts || {};
    return tex(opts.w || 512, opts.h || 256, (g, w, h) => {
      g.fillStyle = opts.bg || '#fff'; g.fillRect(0, 0, w, h);
      if (opts.draw) opts.draw(g, w, h);
      g.textAlign = 'center'; g.fillStyle = opts.color || '#0f172a';
      lines.forEach(l => { g.font = l[1]; g.fillText(l[0], w / 2, l[2]); });
    });
  }

  /* ---------------- textures ---------------- */
  const T = {
    cork: () => once('cork', () => {
      const r = rnd(21);
      return {
        map: tex(256, 256, (g, w, h) => { g.fillStyle = '#c99a62'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1800, ['#a8763f', '#deb27a', '#8a5a2b', '#e8c48f', '#6e4520'], 1, 4, 0.7, r); }),
        bump: noiseBump(22, 2500, 1, 3)
      };
    }),
    stone: () => once('stone', () => {
      const r = rnd(31);
      return {
        map: tex(256, 256, (g, w, h) => { g.fillStyle = '#8b857c'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#6b665f', '#a39d93', '#57534e', '#b8b2a7', '#7a6f63'], 1, 6, 0.6, r); speckle(g, w, h, 60, ['#e7e5e4', '#3f3b37'], 1, 2, 0.8, r); }),
        bump: noiseBump(32, 3000, 1, 5)
      };
    }),
    apple: () => once('apple', () => {
      const r = rnd(41);
      return tex(512, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7a1010'); gr.addColorStop(0.25, '#c81e1e'); gr.addColorStop(0.75, '#d6311f'); gr.addColorStop(1, '#e0a030');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) { const x = r() * w; g.strokeStyle = r() > .5 ? 'rgba(250,190,90,.12)' : 'rgba(120,10,10,.14)'; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, h * .3, x - 10, h * .6, x + r() * 10, h); g.stroke(); }
        speckle(g, w, h, 300, ['#f8d27a', '#fff1c1'], 0.6, 1.6, 0.6, r); // lenticelles
        g.globalAlpha = 0.25; const s = g.createRadialGradient(w * .3, h * .45, 5, w * .3, h * .45, 90); s.addColorStop(0, '#fff'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
      });
    }),
    clay: (hex) => once('clay' + hex, () => {
      const r = rnd(51);
      return {
        map: tex(256, 256, (g, w, h) => { g.fillStyle = hex; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ['rgba(255,255,255,.5)', 'rgba(0,0,0,.4)'], 2, 8, 0.12, r); }),
        bump: tex(256, 256, (g, w, h) => {
          g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
          // empreintes de doigts
          for (let k = 0; k < 4; k++) { const cx = r() * w, cy = r() * h; for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, 6 + i * 4, 4 + i * 3, r(), 0, Math.PI * 2); g.stroke(); } }
          speckle(g, w, h, 600, ['#fff', '#000'], 1, 3, 0.25, r);
        })
      };
    }),
    waterLabel: () => once('wlabel', () => tex(512, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0ea5e9'); gr.addColorStop(1, '#1d4ed8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(40 + i * 64, 100, 26, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 54px Cairo, Arial'; g.fillText('ماء', w * 0.3, 72); g.font = 'bold 44px Outfit, Arial'; g.fillText('EAU', w * 0.72, 70);
      g.font = '22px Outfit, Arial'; g.fillText('0,5 L', w * 0.72, 104);
    })),
    battery: () => once('bat', () => tex(512, 256, (g, w, h) => {
      g.fillStyle = '#111827'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f59e0b'; g.fillRect(w * 0.62, 0, w * 0.38, h);
      g.fillStyle = '#fbbf24'; g.fillRect(w * 0.62, 0, 6, h);
      g.save(); g.translate(w * 0.32, h / 2); g.fillStyle = '#fff'; g.textAlign = 'center';
      g.font = 'bold 64px Outfit, Arial'; g.fillText('1,5 V', 0, 10); g.font = 'bold 28px Outfit, Arial'; g.fillText('AA  ·  LR6', 0, 56); g.restore();
      g.fillStyle = '#111827'; g.font = 'bold 80px Outfit, Arial'; g.textAlign = 'center'; g.fillText('+', w * 0.81, h / 2 + 26);
    })),
    ruler: () => once('ruler', () => tex(1024, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(125,211,252,0.85)'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#0c4a6e'; g.font = 'bold 22px Outfit, Arial'; g.textAlign = 'center';
      for (let i = 0; i <= 150; i++) { const x = 40 + i * 6.3; const L = i % 10 === 0 ? 46 : i % 5 === 0 ? 32 : 20; g.fillRect(x, 0, 2, L); if (i % 10 === 0) g.fillText(String(i / 10), x, 74); }
      g.font = 'bold 20px Outfit, Arial'; g.fillText('15 cm', w - 80, 114);
    })),
    eraser: () => once('eraser', () => tex(512, 256, (g, w, h) => {
      g.fillStyle = '#fbcfe8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1d4ed8'; g.fillRect(w * 0.3, 0, w * 0.7, h);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 58px Outfit, Arial'; g.fillText('GOMME', w * 0.65, h / 2 + 8); g.font = 'bold 40px Cairo, Arial'; g.fillText('ممحاة', w * 0.65, h / 2 + 62);
    })),
    coin: () => once('coin', () => {
      const draw = (g, w, h, relief) => {
        g.fillStyle = relief ? '#808080' : '#c9ccd1'; g.fillRect(0, 0, w, h);
        g.strokeStyle = relief ? '#fff' : '#8c9096'; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, h / 2, w * 0.43, 0, Math.PI * 2); g.stroke();
        g.fillStyle = relief ? '#fff' : '#8c9096'; g.textAlign = 'center'; g.font = 'bold 120px Outfit, Arial'; g.fillText('1', w / 2, h / 2 + 30);
        g.font = 'bold 34px Cairo, Arial'; g.fillText('درهم', w / 2, h / 2 + 84);
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(w / 2 + Math.cos(a) * w * 0.34, h / 2 + Math.sin(a) * h * 0.34, 7, 0, Math.PI * 2); g.fill(); }
      };
      return { map: tex(256, 256, (g, w, h) => draw(g, w, h, false)), bump: tex(256, 256, (g, w, h) => draw(g, w, h, true)) };
    }),
    sugarBox: () => once('sbox', () => tex(512, 256, (g, w, h) => {
      g.fillStyle = '#1e40af'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.fillRect(0, h * 0.68, w, h * 0.32);
      g.fillStyle = '#facc15'; g.beginPath(); g.arc(w * 0.18, h * 0.36, 52, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.fillRect(w * 0.12, h * 0.26, 52, 52); g.strokeStyle = '#cbd5e1'; g.lineWidth = 3; g.strokeRect(w * 0.12, h * 0.26, 52, 52);
      g.textAlign = 'center'; g.font = 'bold 66px Cairo, Arial'; g.fillText('سكر', w * 0.6, h * 0.34);
      g.font = 'bold 40px Outfit, Arial'; g.fillText('SUCRE EN MORCEAUX', w * 0.6, h * 0.56);
      g.fillStyle = '#1e40af'; g.font = 'bold 34px Outfit, Arial'; g.fillText('1 kg', w * 0.5, h * 0.9);
    })),
    sugar: () => once('sugar', () => {
      const r = rnd(61);
      return {
        map: tex(128, 128, (g, w, h) => { g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ['#ffffff', '#e8e6e0', '#f3f1ea', '#d9d6cc'], 0.6, 1.8, 0.8, r); }),
        bump: noiseBump(62, 1400, 0.6, 2, 128, 128)
      };
    }),
    cardboard: () => once('card', () => {
      const r = rnd(71);
      return tex(256, 256, (g, w, h) => { g.fillStyle = '#c9a46c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(120,85,40,${r() * 0.12})`; g.fillRect(0, y, w, 1); } speckle(g, w, h, 300, ['#a7814b', '#dcc08f'], 1, 3, 0.4, r); });
    }),
    ceramic: () => once('ceram', () => {
      const r = rnd(81);
      return tex(512, 64, (g, w, h) => { g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h); g.fillStyle = '#2563eb'; g.fillRect(0, h * 0.72, w, 5); g.fillRect(0, h * 0.84, w, 2); speckle(g, w, h, 80, ['#e2e8f0'], 2, 6, 0.4, r); });
    }),
    label: (ar, fr, bg, fg) => once('lab' + ar + fr, () => tex(512, 192, (g, w, h) => {
      g.fillStyle = bg || '#fff'; g.fillRect(0, 0, w, h);
      g.strokeStyle = fg || '#0f172a'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
      g.fillStyle = fg || '#0f172a'; g.textAlign = 'center';
      g.font = 'bold 72px Cairo, Arial'; g.fillText(ar, w / 2, 92); g.font = 'bold 44px Outfit, Arial'; g.fillText(fr, w / 2, 152);
    })),
    salt: () => once('salt', () => { const r = rnd(91); return tex(256, 256, (g, w, h) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1600, ['#ffffff', '#d9dde3', '#e9ecef', '#bfc5cc'], 0.8, 2.4, 0.9, r); }); }),
    sand: () => once('sand', () => { const r = rnd(92); return tex(256, 256, (g, w, h) => { g.fillStyle = '#d2b07a'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, ['#b38b52', '#e8cf9f', '#9c7845', '#f2dfb8', '#7b5d36'], 0.8, 2.6, 0.9, r); }); }),
    filter: () => once('filt', () => { const r = rnd(93); return tex(256, 256, (g, w, h) => { g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ['#ecebe6', '#f6f5f0'], 1, 3, 0.6, r); g.strokeStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * w, h / 2 + Math.sin(a) * h); g.stroke(); } }); }),
    plywood: () => once('ply', () => { const r = rnd(94); return tex(512, 256, (g, w, h) => { g.fillStyle = '#d8b07a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(140,95,45,${0.08 + r() * 0.2})`; g.lineWidth = 1 + r() * 3; const y = r() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 20) g.lineTo(x, y + Math.sin(x / 50 + i) * 5); g.stroke(); } speckle(g, w, h, 30, ['#8a5a2b'], 3, 8, 0.5, r); }); })
  };

  /* ---------------- objets ---------------- */
  const KM = {
    T, wobble, lathe, shadows,

    // Bouchon de liège
    cork() {
      const g = new THREE.Group(); const t = T.cork();
      const m = lathe([[0, 0], [0.075, 0], [0.08, 0.008], [0.088, 0.19], [0.092, 0.198], [0.085, 0.205], [0, 0.205]], 32, std(0xffffff, { map: t.map, bumpMap: t.bump, bumpScale: 0.012, roughness: 1 }));
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.086, 32), std(0xffffff, { map: t.map, bumpMap: t.bump, bumpScale: 0.012, roughness: 1 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.205;
      g.add(m, top); return shadows(g);
    },

    // Clé en laiton (forme découpée et biseautée)
    key(scale) {
      const s = new THREE.Shape();
      // anneau (tête) : cercle de rayon 0.075 centré en -0.15
      s.absarc(-0.15, 0, 0.078, 0.35, Math.PI * 2 - 0.35, false);
      s.lineTo(0.02, -0.022); s.lineTo(0.2, -0.022);
      // dents
      s.lineTo(0.2, -0.06); s.lineTo(0.17, -0.06); s.lineTo(0.16, -0.045); s.lineTo(0.14, -0.065); s.lineTo(0.12, -0.065); s.lineTo(0.11, -0.045); s.lineTo(0.08, -0.05); s.lineTo(0.07, -0.022);
      s.lineTo(0.03, -0.022); s.lineTo(0.03, 0.022); s.lineTo(0.22, 0.022); s.lineTo(0.235, 0); s.lineTo(0.22, -0.022);
      const hole = new THREE.Path(); hole.absarc(-0.17, 0, 0.028, 0, Math.PI * 2, true); s.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 24 });
      const m = new THREE.Mesh(geo, brass()); m.rotation.x = -Math.PI / 2; m.position.y = 0.006;
      const g = new THREE.Group(); g.add(m); if (scale) g.scale.setScalar(scale); return shadows(g);
    },

    // Pomme (profil tourné, creux du pédoncule, peau striée)
    apple() {
      const g = new THREE.Group();
      const pts = []; const N = 26;
      for (let i = 0; i <= N; i++) {
        const t = i / N, a = -Math.PI / 2 + t * Math.PI;
        let r = Math.cos(a) * 0.135 * (1 + 0.12 * Math.sin(a + 0.4)), y = 0.12 + Math.sin(a) * 0.118;
        if (t > 0.88) { const k = (t - 0.88) / 0.12; r *= 1; y -= k * k * 0.03; }
        if (t < 0.1) { const k = (0.1 - t) / 0.1; y += k * k * 0.012; }
        pts.push([Math.max(0.0001, r), y]);
      }
      pts[0][0] = 0.0001; pts[N][0] = 0.0001;
      const body = lathe(pts, 40, std(0xffffff, { map: T.apple(), roughness: 0.32 }));
      const stemC = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(0.006, 0.24, 0), new THREE.Vector3(0.02, 0.275, 0)]);
      const stem = new THREE.Mesh(new THREE.TubeGeometry(stemC, 8, 0.0065, 6), std(0x5b3a1a, { roughness: 0.9 }));
      const ls = new THREE.Shape(); ls.moveTo(0, 0); ls.quadraticCurveTo(0.03, 0.025, 0.08, 0); ls.quadraticCurveTo(0.03, -0.025, 0, 0);
      const leaf = new THREE.Mesh(new THREE.ShapeGeometry(ls, 10), std(0x3f8f2a, { side: THREE.DoubleSide, roughness: 0.5 }));
      leaf.position.set(0.012, 0.262, 0); leaf.rotation.set(-1.1, 0.4, 0.35);
      g.add(body, stem, leaf); return shadows(g);
    },

    // Caillou (icosaèdre déformé)
    stone() {
      const t = T.stone();
      const geo = wobble(new THREE.IcosahedronGeometry(0.11, 3), 0.035, 18, 7);
      const m = new THREE.Mesh(geo, std(0xffffff, { map: t.map, bumpMap: t.bump, bumpScale: 0.02, roughness: 0.95 }));
      m.scale.set(1.25, 0.72, 1); m.position.y = 0.075;
      const g = new THREE.Group(); g.add(m); return shadows(g);
    },

    // Bouteille d'eau en plastique (côtes, étiquette, bouchon strié). userData.fill = eau intérieure
    bottle() {
      const g = new THREE.Group();
      const prof = [];
      for (let i = 0; i <= 40; i++) {
        const y = i / 40 * 0.42; let r;
        if (y < 0.015) r = 0.085 + y * 0.8;
        else if (y < 0.29) r = 0.097 - (Math.sin(y * 70) > 0.6 ? 0.004 : 0);
        else if (y < 0.39) r = 0.097 - (y - 0.29) / 0.1 * 0.06;
        else r = 0.035;
        prof.push([r, y]);
      }
      prof.unshift([0.0001, 0]); prof.push([0.033, 0.425], [0.0001, 0.425]);
      const b = lathe(prof, 36, glass({ color: 0xdff2ff, opacity: 0.32, roughness: 0.1 }));
      const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0985, 0.0985, 0.1, 36, 1, true), std(0xffffff, { map: T.waterLabel(), roughness: 0.4 })); label.position.y = 0.16; label.rotation.y = Math.PI / 2;
      const capG = new THREE.CylinderGeometry(0.04, 0.04, 0.045, 24);
      const capP = capG.attributes.position;
      for (let i = 0; i < capP.count; i++) { const x = capP.getX(i), z = capP.getZ(i), a = Math.atan2(z, x), k = 1 + (Math.sin(a * 24) > 0 ? 0.04 : 0); if (Math.abs(Math.hypot(x, z) - 0.04) < 0.001) capP.setXYZ(i, x * k, capP.getY(i), z * k); }
      capG.computeVertexNormals();
      const cap = new THREE.Mesh(capG, std(0x1d4ed8, { roughness: 0.4 })); cap.position.y = 0.447;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 6, 24), std(0x1d4ed8)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.42;
      const fill = lathe([[0.0001, 0.008], [0.09, 0.008], [0.09, 0.3], [0.05, 0.36], [0.0001, 0.36]], 32, new THREE.MeshStandardMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false }));
      fill.visible = false;
      g.add(fill, label, b, cap, ring); g.userData.fill = fill;
      return shadows(g);
    },

    // Pâte à modeler : boule pétrie + barque. userData.ball / userData.boat
    clay(color) {
      const g = new THREE.Group(); const t = T.clay(color || '#8b5cf6');
      const mat = std(0xffffff, { map: t.map, bumpMap: t.bump, bumpScale: 0.004, roughness: 0.8 });
      const ball = new THREE.Mesh(wobble(new THREE.SphereGeometry(0.11, 32, 22), 0.012, 20, 9), mat); ball.position.y = 0.105;
      // barque : coque ovale avec un bord épais
      const hull = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; hull.push([Math.sin(a) * 0.2, 0.1 - Math.cos(a) * 0.1]); }
      hull.push([0.215, 0.1], [0.215, 0.112], [0.19, 0.112], [0.185, 0.1]);
      for (let i = 14; i >= 0; i--) { const a = i / 14 * Math.PI / 2; hull.push([Math.max(0.0001, Math.sin(a) * 0.185), 0.1 - Math.cos(a) * 0.085]); }
      const boat = lathe(hull, 40, std(0xffffff, { map: t.map, bumpMap: t.bump, bumpScale: 0.01, roughness: 0.75, side: THREE.DoubleSide }));
      boat.scale.set(1.35, 0.9, 0.8); boat.visible = false;
      g.add(ball, boat); g.userData.ball = ball; g.userData.boat = boat;
      return shadows(g);
    },

    // Aquarium : vitres épaisses, cadre noir, eau avec surface
    tank(W, D, H, waterH) {
      const g = new THREE.Group();
      const gl = glass({ color: 0xe0f2fe, opacity: 0.18 });
      [[W, H, 0.02, 0, D / 2], [W, H, 0.02, 0, -D / 2], [0.02, H, D, W / 2, 0], [0.02, H, D, -W / 2, 0]].forEach(w => { const m = new THREE.Mesh(new THREE.BoxGeometry(w[0], w[1], w[2]), gl); m.position.set(w[3], H / 2, w[4]); g.add(m); });
      const frame = std(0x1f2937, { roughness: 0.5 });
      const rim = (y, h) => { [[W + 0.04, h, 0.04, 0, D / 2], [W + 0.04, h, 0.04, 0, -D / 2], [0.04, h, D + 0.04, W / 2, 0], [0.04, h, D + 0.04, -W / 2, 0]].forEach(w => { const m = new THREE.Mesh(new THREE.BoxGeometry(w[0], w[1], w[2]), frame); m.position.set(w[3], y, w[4]); g.add(m); }); };
      rim(0.03, 0.06); rim(H - 0.015, 0.03);
      [[W / 2, D / 2], [-W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]].forEach(c => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.025, H, 0.025), std(0x9ca3af, { transparent: true, opacity: 0.5 })); m.position.set(c[0], H / 2, c[1]); g.add(m); });
      const sandT = T.sand();
      const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, 0.03, D - 0.03), std(0xffffff, { map: sandT, roughness: 1 })); floor.position.y = 0.045; g.add(floor);
      const water = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, waterH - 0.06, D - 0.03), new THREE.MeshStandardMaterial({ color: 0x5aa9e6, transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false }));
      water.position.y = 0.06 + (waterH - 0.06) / 2; water.renderOrder = 1; g.add(water);
      const sg = new THREE.PlaneGeometry(W - 0.03, D - 0.03, 24, 12);
      const surf = new THREE.Mesh(sg, new THREE.MeshPhysicalMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1, depthWrite: false }));
      surf.rotation.x = -Math.PI / 2; surf.position.y = waterH; surf.renderOrder = 2; g.add(surf);
      g.userData.surf = surf;
      return shadows(g);
    },
    // vaguelettes de la surface
    ripple(surf, t) {
      const p = surf.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 6 + t * 2) * 0.006 + Math.cos(y * 7 + t * 1.6) * 0.005); }
      p.needsUpdate = true; surf.geometry.computeVertexNormals();
    },

    // Carafe en verre avec bec et anse
    jug() {
      const g = new THREE.Group();
      const prof = [[0.0001, 0], [0.18, 0], [0.2, 0.02], [0.21, 0.18], [0.18, 0.36], [0.17, 0.46], [0.19, 0.52], [0.185, 0.525], [0.165, 0.46], [0.175, 0.36], [0.2, 0.18], [0.19, 0.03], [0.0001, 0.03]];
      const body = lathe(prof, 40, glass({ opacity: 0.25, color: 0xf0f9ff }));
      const water = lathe([[0.0001, 0.032], [0.185, 0.032], [0.195, 0.18], [0.172, 0.34], [0.0001, 0.34]], 32, new THREE.MeshStandardMaterial({ color: 0x5aa9e6, transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false }));
      const spout = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 12, 1, true, 0, Math.PI), glass({ opacity: 0.3 })); spout.rotation.set(0, 0, -Math.PI / 2 - 0.4); spout.position.set(0.2, 0.51, 0);
      const hc = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.17, 0.44, 0), new THREE.Vector3(-0.29, 0.42, 0), new THREE.Vector3(-0.3, 0.26, 0), new THREE.Vector3(-0.2, 0.14, 0)]);
      const handle = new THREE.Mesh(new THREE.TubeGeometry(hc, 20, 0.02, 10), glass({ opacity: 0.4 }));
      g.add(water, body, spout, handle);
      return g;
    },

    // Planche à modeler en contreplaqué
    board(w, d) {
      const g = new THREE.Group();
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, d), std(0xffffff, { map: T.plywood(), roughness: 0.75 })); m.position.y = 0.0175; g.add(m);
      return shadows(g);
    },

    /* ---------- électricité ---------- */
    // Pile AA couchée selon X (+ vers +x), centrée
    battery() {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.46, 32, 1, true), std(0xffffff, { map: T.battery(), roughness: 0.35, metalness: 0.15 }));
      body.rotation.z = -Math.PI / 2;
      const capM = metal(0xd1d5db, 0.25);
      const neg = lathe([[0.0001, 0], [0.098, 0], [0.1, 0.008], [0.0001, 0.008]], 32, capM); neg.rotation.z = Math.PI / 2; neg.position.x = -0.23;
      const pos = lathe([[0.0001, 0], [0.098, 0], [0.098, 0.006], [0.035, 0.008], [0.035, 0.03], [0.03, 0.035], [0.0001, 0.035]], 32, capM); pos.rotation.z = -Math.PI / 2; pos.position.x = 0.23;
      g.add(body, neg, pos);
      return shadows(g);
    },
    // Support de 2 piles
    batteryHolder() {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.48), std(0x111827, { roughness: 0.5 })); base.position.y = 0.03; g.add(base);
      [-0.24, 0.24].forEach(z => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.02), std(0x111827, { roughness: 0.5 })); w.position.set(0, 0.08, z); g.add(w); });
      [-0.29, 0.29].forEach(x => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.48), std(0x111827, { roughness: 0.5 })); w.position.set(x, 0.1, 0); g.add(w);
        const spring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 16), metal()); spring.position.set(x * 0.93, 0.17, -0.12); spring.rotation.y = Math.PI / 2; g.add(spring); });
      [-0.12, 0.12].forEach((z, i) => { const b = KM.battery(); b.position.set(0, 0.16, z); if (i) b.rotation.y = Math.PI; g.add(b); });
      return shadows(g);
    },
    // Ampoule sur douille. userData.glassMat, userData.fil, userData.light
    bulb() {
      const g = new THREE.Group();
      const socket = lathe([[0.0001, 0], [0.13, 0], [0.13, 0.03], [0.1, 0.05], [0.095, 0.16], [0.08, 0.17], [0.0001, 0.17]], 32, std(0xf1f5f9, { roughness: 0.35 }));
      g.add(socket);
      [-1, 1].forEach(s => { const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12), brass()); sc.position.set(s * 0.1, 0.04, 0.06); g.add(sc); });
      // culot à vis
      const thread = []; for (let i = 0; i <= 30; i++) { const y = 0.16 + i / 30 * 0.12; thread.push([0.062 + Math.sin(i / 30 * Math.PI * 8) * 0.006, y]); }
      g.add(lathe(thread, 32, metal(0xd6d3d1, 0.25)));
      const ins = lathe([[0.0001, 0.14], [0.03, 0.14], [0.03, 0.16], [0.0001, 0.16]], 16, std(0x111827)); g.add(ins);
      // verre en poire
      const pp = [[0.058, 0.28], [0.062, 0.32]];
      for (let i = 0; i <= 20; i++) { const a = -0.9 + i / 20 * (Math.PI / 2 + 0.9); pp.push([Math.max(0.0001, Math.cos(a) * 0.13), 0.47 + Math.sin(a) * 0.13]); }
      const gm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.03, clearcoat: 1, emissive: 0x000000, depthWrite: false, side: THREE.DoubleSide });
      const glassB = lathe(pp, 36, gm); glassB.renderOrder = 3; g.add(glassB);
      // filament : deux supports + spirale
      const sup = std(0x9ca3af, { metalness: 0.3 });
      [-0.03, 0.03].forEach(x => { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x * 0.4, 0.29, 0), new THREE.Vector3(x, 0.38, 0), new THREE.Vector3(x * 1.2, 0.44, 0)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.003, 5), sup)); });
      const coil = []; for (let i = 0; i <= 60; i++) { const t = i / 60; coil.push(new THREE.Vector3(-0.036 + t * 0.072, 0.445 + Math.sin(t * Math.PI * 12) * 0.008, Math.cos(t * Math.PI * 12) * 0.008)); }
      const fil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 120, 0.0025, 5), std(0x57534e, { emissive: 0x000000 }));
      g.add(fil);
      const light = new THREE.PointLight(0xffd166, 0, 3); light.position.y = 0.45; g.add(light);
      g.userData.glassMat = gm; g.userData.fil = fil; g.userData.light = light;
      return shadows(g);
    },
    // Pince crocodile : manchon plastique + mâchoires dentées. Orientée vers +x (side = 1) ou -x (side = -1)
    clip(color, side) {
      const g = new THREE.Group();
      const sleeve = lathe([[0.0001, 0], [0.03, 0], [0.042, 0.04], [0.04, 0.12], [0.025, 0.16], [0.0001, 0.16]], 20, std(color, { roughness: 0.45 }));
      sleeve.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2; sleeve.position.x = -side * 0.08;
      g.add(sleeve);
      const jawS = new THREE.Shape(); jawS.moveTo(0, 0); jawS.lineTo(0.11, 0.004);
      for (let i = 0; i < 6; i++) { jawS.lineTo(0.11 - i * 0.017 - 0.008, -0.01); jawS.lineTo(0.11 - (i + 1) * 0.017, 0.002); }
      jawS.lineTo(0, 0.02);
      const jg = new THREE.ExtrudeGeometry(jawS, { depth: 0.04, bevelEnabled: false });
      const jm = metal(0xcbd5e1, 0.3);
      const up = new THREE.Mesh(jg, jm); up.position.set(side > 0 ? 0.075 : -0.075, 0.012, -0.02); if (side < 0) up.rotation.y = Math.PI, up.position.z = 0.02;
      const dn = up.clone(); dn.scale.y = -1; dn.position.y = -0.012;
      g.add(up, dn);
      return shadows(g);
    },
    // Crayon à papier hexagonal taillé (mine qui dépasse), couché selon X
    pencil() {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 6), std(0xfacc15, { roughness: 0.4 })); body.rotation.z = Math.PI / 2;
      const woodTip = lathe([[0.03, 0], [0.008, 0.075], [0.0001, 0.075]], 6, std(0xe8c39a, { map: Tex.wood().map, roughness: 0.8 })); woodTip.rotation.z = -Math.PI / 2; woodTip.position.x = 0.18;
      const lead = lathe([[0.0085, 0], [0.0001, 0.03]], 12, std(0x374151, { metalness: 0.5, roughness: 0.3 })); lead.rotation.z = -Math.PI / 2; lead.position.x = 0.255;
      const fer = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.045, 16), metal(0xd4d4d8)); fer.rotation.z = Math.PI / 2; fer.position.x = -0.2;
      const er = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 16), std(0xf472b6, { roughness: 0.9 })); er.rotation.z = Math.PI / 2; er.position.x = -0.24;
      g.add(body, woodTip, lead, fer, er); g.position.y = 0.03;
      const w = new THREE.Group(); w.add(g); return shadows(w);
    },
    // Gomme (bords arrondis) avec étui carton
    eraser() {
      const g = new THREE.Group();
      const s = new THREE.Shape(); const L = 0.2, Wd = 0.1, r = 0.015;
      s.moveTo(-L / 2 + r, -Wd / 2); s.lineTo(L / 2 - r, -Wd / 2); s.quadraticCurveTo(L / 2, -Wd / 2, L / 2, -Wd / 2 + r); s.lineTo(L / 2, Wd / 2 - r); s.quadraticCurveTo(L / 2, Wd / 2, L / 2 - r, Wd / 2); s.lineTo(-L / 2 + r, Wd / 2); s.quadraticCurveTo(-L / 2, Wd / 2, -L / 2, Wd / 2 - r); s.lineTo(-L / 2, -Wd / 2 + r); s.quadraticCurveTo(-L / 2, -Wd / 2, -L / 2 + r, -Wd / 2);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3 });
      const m = new THREE.Mesh(geo, std(0xfbcfe8, { roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.008;
      const sl = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.062, 0.122), std(0xffffff, { map: T.eraser(), roughness: 0.7 })); sl.position.set(0.04, 0.028, 0);
      g.add(m, sl); return shadows(g);
    },
    // Règle transparente graduée
    ruler() {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ map: T.ruler(), transparent: true, roughness: 0.2, depthWrite: false });
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.012, 0.09), [std(0x38bdf8, { transparent: true, opacity: 0.8 }), std(0x38bdf8, { transparent: true, opacity: 0.8 }), mat, mat, std(0x38bdf8, { transparent: true, opacity: 0.8 }), std(0x38bdf8, { transparent: true, opacity: 0.8 })]);
      top.position.y = 0.006; g.add(top); return g;
    },
    // Pièce de monnaie (tranche striée, relief)
    coin() {
      const g = new THREE.Group(); const t = T.coin();
      const edge = new THREE.CylinderGeometry(0.07, 0.07, 0.014, 48, 1, true);
      const ep = edge.attributes.position; for (let i = 0; i < ep.count; i++) { const x = ep.getX(i), z = ep.getZ(i), a = Math.atan2(z, x), k = 1 + (Math.sin(a * 48) > 0 ? 0.012 : 0); ep.setXYZ(i, x * k, ep.getY(i), z * k); } edge.computeVertexNormals();
      const mm = metal(0xc8ccd2, 0.25);
      const e = new THREE.Mesh(edge, mm); e.position.y = 0.007;
      const face = new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 0.004, color: 0xffffff, metalness: 0.45, roughness: 0.3 });
      const topF = new THREE.Mesh(new THREE.CircleGeometry(0.07, 48), face); topF.rotation.x = -Math.PI / 2; topF.position.y = 0.014;
      g.add(e, topF); return shadows(g);
    },
    // Bâtonnet en bois (bouts arrondis)
    stick() {
      const s = new THREE.Shape(); const L = 0.2, r = 0.022;
      s.moveTo(-L, -r); s.lineTo(L, -r); s.absarc(L, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-L, r); s.absarc(-L, 0, r, Math.PI / 2, Math.PI * 1.5, false);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 12 });
      const t = Tex.wood().map.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
      const m = new THREE.Mesh(geo, std(0xf0d2a8, { map: t, roughness: 0.75 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.003;
      const g = new THREE.Group(); g.add(m); return shadows(g);
    },

    /* ---------- cuisine / chimie ---------- */
    // Morceau de sucre (cube aux arêtes adoucies, grain)
    sugarCube(size) {
      size = size || 0.1; const t = T.sugar();
      const s = new THREE.Shape(); const h = size / 2 - 0.006;
      s.moveTo(-h, -h); s.lineTo(h, -h); s.lineTo(h, h); s.lineTo(-h, h); s.lineTo(-h, -h);
      const geo = new THREE.ExtrudeGeometry(s, { depth: size - 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
      geo.translate(0, 0, -(size - 0.012) / 2);
      return new THREE.Mesh(geo, std(0xffffff, { map: t.map, bumpMap: t.bump, bumpScale: 0.006, roughness: 0.95 }));
    },
    // Boîte de sucres en carton, ouverte, avec morceaux
    sugarBox() {
      const g = new THREE.Group();
      const side = std(0xffffff, { map: T.sugarBox(), roughness: 0.7 });
      const card = std(0xffffff, { map: T.cardboard(), roughness: 0.9 });
      const W = 0.5, H = 0.2, D = 0.34, th = 0.008;
      const box = (w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
      box(W, th, D, 0, th / 2, 0, card);
      box(W, H, th, 0, H / 2, D / 2, side); box(W, H, th, 0, H / 2, -D / 2, card);
      box(th, H, D, W / 2, H / 2, 0, card); box(th, H, D, -W / 2, H / 2, 0, card);
      const lid = box(W, th, D, 0, 0, 0, card); lid.geometry.translate(0, 0, -D / 2); lid.position.set(0, H, -D / 2); lid.rotation.x = -1.9;
      for (let i = 0; i < 12; i++) { const c = KM.sugarCube(0.095); c.position.set(-0.18 + (i % 4) * 0.12, 0.06 + (i >= 8 ? 0.1 : 0), -0.08 + (Math.floor(i / 4) % 2) * 0.15); c.rotation.y = (i * 0.37) % 0.2; g.add(c); }
      return shadows(g);
    },
    // Verre à boire (épais fond). Compatible avec LabKit.setLevel (userData.liquid, h, r)
    tumbler(opts) {
      opts = opts || {};
      const r = opts.r || 0.28, h = opts.h || 0.6;
      const g = new THREE.Group();
      const prof = [[0.0001, 0], [r * 0.86, 0], [r * 0.9, 0.012], [r, h], [r - 0.012, h], [r * 0.9 - 0.012, 0.07], [0.0001, 0.07]];
      const wall = lathe(prof, 40, glass({ opacity: 0.22, color: 0xf8fafc }));
      const liqGeo = new THREE.LatheGeometry([V2(0.0001, 0), V2(r * 0.89 - 0.014, 0), V2(r - 0.016, 1), V2(0.0001, 1)], 36);
      const liquid = new THREE.Mesh(liqGeo, new THREE.MeshStandardMaterial({ color: opts.color || 0x9fd5ff, transparent: true, opacity: opts.opacity == null ? 0.45 : opts.opacity, roughness: 0.1, depthWrite: false }));
      liquid.position.y = 0.07; liquid.renderOrder = 1;
      g.add(liquid, wall);
      g.userData.liquid = liquid; g.userData.h = h - 0.07; g.userData.r = r;
      return g;
    },
    // Thermomètre de cuisine planté dans un verre
    thermometer(tempFrac, color) {
      const g = new THREE.Group();
      const tube = lathe([[0.0001, 0], [0.012, 0.005], [0.012, 0.6], [0.0001, 0.61]], 12, glass({ opacity: 0.5 }));
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), std(color || 0xdc2626)); bulb.position.y = 0.01;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 8), std(color || 0xdc2626)); col.geometry.translate(0, 0.5, 0); col.scale.y = 0.05 + tempFrac * 0.5; col.position.y = 0.02;
      g.add(bulb, col, tube); g.rotation.z = 0.25;
      return g;
    },

    /* ---------- bougie ---------- */
    // Bougie avec coulures, mèche courbée
    candle() {
      const g = new THREE.Group();
      const H = 0.34, R = 0.07;
      const prof = [[0.0001, 0], [R, 0], [R, H - 0.02], [R - 0.006, H], [R - 0.02, H - 0.012], [0.0001, H - 0.016]];
      const wax = new THREE.MeshPhysicalMaterial({ map: Tex.wax().map, color: 0xfffbeb, roughness: 0.45, clearcoat: 0.3 });
      g.add(lathe(prof, 32, wax));
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2 + 0.3, L = 0.05 + (i % 3) * 0.035;
        const c = new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a) * (R - 0.004), H - 0.005, Math.sin(a) * (R - 0.004)), new THREE.Vector3(Math.cos(a) * (R + 0.004), H - L * 0.5, Math.sin(a) * (R + 0.004)), new THREE.Vector3(Math.cos(a) * (R + 0.003), H - L, Math.sin(a) * (R + 0.003))]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.008, 6), wax));
      }
      const wc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, H - 0.02, 0), new THREE.Vector3(0.002, H + 0.02, 0), new THREE.Vector3(0.008, H + 0.045, 0)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(wc, 8, 0.0045, 6), std(0x1c1917, { roughness: 1 })));
      g.userData.top = H + 0.05;
      return shadows(g);
    },
    // Flamme : goutte orange + cœur jaune + base bleue (matériaux additifs)
    flame() {
      const g = new THREE.Group();
      const drop = (r, h) => { const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16; p.push([Math.max(0.0001, Math.sin(Math.min(1, t * 1.25) * Math.PI) * r * (1 - t * 0.5)), t * h]); } p[16][0] = 0.0001; return p; };
      const add = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
      const outer = lathe(drop(0.035, 0.15), 20, add(0xff9a2e, 0.8)); outer.renderOrder = 5;
      const inner = lathe(drop(0.02, 0.09), 16, add(0xfff6c2, 1)); inner.renderOrder = 6;
      const blue = lathe(drop(0.022, 0.03), 16, add(0x60a5fa, 0.7)); blue.renderOrder = 7;
      g.add(outer, inner, blue); g.userData.outer = outer;
      return g;
    },
    // Assiette creuse en faïence
    dish(R) {
      R = R || 0.85;
      const prof = [[0.0001, 0], [R * 0.82, 0], [R * 0.9, 0.012], [R * 0.95, 0.2], [R, 0.24], [R + 0.03, 0.245], [R + 0.02, 0.255], [R * 0.95 - 0.02, 0.21], [R * 0.88, 0.04], [0.0001, 0.04]];
      const m = lathe(prof, 64, std(0xffffff, { map: T.ceramic(), roughness: 0.18, metalness: 0.02 }));
      const g = new THREE.Group(); g.add(m); return shadows(g);
    },
    // Bocal en verre retourné (ouverture en bas), filetage + ruban gradué
    jar(JR, JH) {
      const g = new THREE.Group();
      const prof = [[JR - 0.03, 0], [JR - 0.02, 0], [JR - 0.02, 0.07], [JR, 0.11], [JR, JH - 0.06], [JR - 0.04, JH], [0.0001, JH + 0.005]];
      const body = lathe(prof, 48, glass({ opacity: 0.2, color: 0xf0fdf4 }));
      g.add(body);
      for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(JR - 0.015, 0.006, 6, 40), glass({ opacity: 0.35 })); t.rotation.x = Math.PI / 2; t.position.y = 0.015 + i * 0.02; g.add(t); }
      // ruban adhésif gradué (5 parts)
      const tape = tex(64, 512, (c, w, h) => { c.fillStyle = '#fef3c7'; c.fillRect(0, 0, w, h); c.fillStyle = '#b91c1c'; for (let i = 1; i < 5; i++) c.fillRect(0, h - h * i / 5 - 3, w, 6); c.font = 'bold 26px Outfit, Arial'; c.textAlign = 'center'; for (let i = 1; i < 5; i++) c.fillText(String(i), w / 2, h - h * i / 5 - 10); });
      const tp = new THREE.Mesh(new THREE.CylinderGeometry(JR + 0.003, JR + 0.003, JH - 0.17, 32, 1, true, -0.12, 0.24), std(0xffffff, { map: tape, roughness: 0.6, side: THREE.DoubleSide }));
      tp.position.y = 0.11 + (JH - 0.17) / 2;
      g.add(tp);
      return g;
    },
    // Briquet long (allume-gaz)
    lighter() {
      const g = new THREE.Group();
      const s = new THREE.Shape();
      s.moveTo(-0.2, -0.035); s.lineTo(0.02, -0.03); s.lineTo(0.05, -0.012); s.lineTo(0.05, 0.03); s.lineTo(-0.2, 0.045); s.quadraticCurveTo(-0.24, 0.005, -0.2, -0.035);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 });
      geo.translate(0, 0, -0.025);
      const body = new THREE.Mesh(geo, std(0xdc2626, { roughness: 0.35 })); body.position.y = 0.055;
      const trig = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.035), std(0x111827)); trig.position.set(-0.03, 0.015, 0);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 0.002), std(0x93c5fd, { transparent: true, opacity: 0.7 })); win.position.set(-0.12, 0.065, 0.036);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.34, 14), metal(0xd1d5db, 0.25)); neck.rotation.z = Math.PI / 2; neck.position.set(0.22, 0.07, 0);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.03, 14), metal(0x9ca3af)); tip.rotation.z = Math.PI / 2; tip.position.set(0.4, 0.07, 0);
      g.add(body, trig, win, neck, tip);
      return shadows(g);
    },

    /* ---------- matériel de labo ---------- */
    // Bécher avec bec verseur et graduations imprimées
    beakerShell(r, h) {
      const g = new THREE.Group();
      const prof = [[0.0001, 0], [r * 0.96, 0], [r, 0.012], [r, h], [r + 0.012, h + 0.008], [r - 0.006, h + 0.006], [r - 0.006, 0.014], [0.0001, 0.014]];
      g.add(lathe(prof, 48, glass({ opacity: 0.2, color: 0xf8fafc })));
      const spout = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI), glass({ opacity: 0.35 })); spout.position.set(r + 0.005, h, 0); spout.rotation.set(Math.PI / 2, 0, Math.PI / 2); g.add(spout);
      const grad = tex(256, 256, (c, w, H) => { c.clearRect(0, 0, w, H); c.fillStyle = 'rgba(255,255,255,.95)'; c.font = 'bold 22px Outfit, Arial'; for (let i = 1; i <= 5; i++) { const y = H - H * i / 6; c.fillRect(70, y, 70, 4); c.fillText(String(i * 100), 150, y + 8); for (let k = 1; k < 5; k++) c.fillRect(70, y + H / 6 * k / 5, 35, 2); } c.font = 'bold 26px Outfit, Arial'; c.fillText('ml', 150, H - 10); });
      const gm = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.002, r + 0.002, h * 0.9, 24, 1, true, -0.5, 1.0), new THREE.MeshBasicMaterial({ map: grad, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      gm.position.y = h * 0.45 + 0.02; gm.renderOrder = 4; g.add(gm);
      return g;
    },
    // Pot de produit en verre : contenu texturé, couvercle vissé strié, étiquette papier
    jarProduct(kind, labelAr, labelFr, lidColor) {
      const g = new THREE.Group();
      const R = 0.19, H = 0.4;
      const prof = [[0.0001, 0], [R - 0.02, 0], [R, 0.02], [R, H - 0.06], [R - 0.03, H - 0.02], [R - 0.03, H], [R - 0.035, H], [R - 0.035, H - 0.02], [R - 0.006, H - 0.06], [R - 0.006, 0.026], [0.0001, 0.026]];
      g.add(lathe(prof, 40, glass({ opacity: 0.22 })));
      const contTex = kind === 'sand' ? T.sand() : kind === 'salt' ? T.salt() : T.sugar().map;
      const cont = lathe([[0.0001, 0.026], [R - 0.008, 0.026], [R - 0.008, 0.25], [R * 0.6, 0.27], [0.0001, 0.275]], 32, std(0xffffff, { map: contTex, roughness: 1 }));
      g.add(cont);
      const lidG = new THREE.CylinderGeometry(R - 0.015, R - 0.015, 0.06, 48);
      const lp = lidG.attributes.position; for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), z = lp.getZ(i), d = Math.hypot(x, z); if (Math.abs(d - (R - 0.015)) < 0.001) { const a = Math.atan2(z, x), k = 1 + (Math.sin(a * 40) > 0 ? 0.02 : 0); lp.setXYZ(i, x * k, lp.getY(i), z * k); } } lidG.computeVertexNormals();
      const lid = new THREE.Mesh(lidG, std(lidColor || 0xdc2626, { roughness: 0.35 })); lid.position.y = H + 0.03; g.add(lid);
      const label = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.003, R + 0.003, 0.15, 40, 1, true, -Math.PI / 2, Math.PI), std(0xffffff, { map: T.label(labelAr, labelFr), roughness: 0.7 }));
      label.position.y = 0.17; label.rotation.y = Math.PI; g.add(label);
      return shadows(g);
    },
    // Petite cuillère en inox
    teaspoon() {
      const g = new THREE.Group();
      const s = new THREE.Shape(); s.moveTo(-0.34, -0.012); s.quadraticCurveTo(-0.38, 0, -0.34, 0.012); s.lineTo(-0.05, 0.007); s.lineTo(-0.05, -0.007); s.lineTo(-0.34, -0.012);
      const hg = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.004, bevelSegments: 2 });
      const mm = metal(0xe5e7eb, 0.18);
      const handle = new THREE.Mesh(hg, mm); handle.rotation.x = -Math.PI / 2; handle.position.y = 0.03; handle.rotation.z = 0;
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ map: Tex.metal().map, color: 0xe5e7eb, metalness: 0.4, roughness: 0.18, side: THREE.DoubleSide }));
      bowl.scale.set(1.45, 0.45, 1); bowl.position.set(0.04, 0.03, 0);
      g.add(handle, bowl);
      return shadows(g);
    },
    // Support (statif) + noix + anneau + entonnoir
    standFunnel() {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.5), std(0x1f2937, { roughness: 0.4, metalness: 0.2 })); base.position.y = 0.025; g.add(base);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 16), metal(0xe5e7eb, 0.2)); rod.position.set(-0.25, 0.77, -0.15); g.add(rod);
      const boss = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), metal(0x9ca3af)); boss.position.set(-0.25, 1.05, -0.15); g.add(boss);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 8), metal()); screw.rotation.x = Math.PI / 2; screw.position.set(-0.25, 1.05, -0.08); g.add(screw);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 10), metal()); arm.rotation.set(0, Math.atan2(0.15, 0.25), Math.PI / 2); arm.position.set(-0.12, 1.05, -0.075); g.add(arm);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 8, 32), metal()); ring.rotation.x = Math.PI / 2; ring.position.set(0, 1.05, 0); g.add(ring);
      const fpts = [[0.02, 0], [0.022, 0.25], [0.24, 0.52], [0.255, 0.535], [0.25, 0.54], [0.233, 0.525], [0.014, 0.255], [0.012, 0]];
      const funnel = lathe(fpts, 40, glass({ opacity: 0.25 })); funnel.position.y = 0.55; g.add(funnel);
      return g;
    },
    // Papier filtre plié (cône cannelé) et disque à plat
    filterCone() {
      const geo = new THREE.ConeGeometry(0.22, 0.3, 32, 1, true);
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), d = Math.hypot(x, z), k = 1 + Math.sin(a * 8) * 0.06; p.setXYZ(i, x * k, p.getY(i), z * k); } geo.computeVertexNormals();
      return new THREE.Mesh(geo, std(0xffffff, { map: T.filter(), side: THREE.DoubleSide, roughness: 0.95 }));
    },
    filterDisc() {
      const geo = new THREE.CircleGeometry(0.22, 48);
      const m = new THREE.Mesh(geo, std(0xffffff, { map: T.filter(), side: THREE.DoubleSide, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.006;
      const g = new THREE.Group(); g.add(m);
      for (let i = 0; i < 4; i++) { const s = m.clone(); s.position.y = 0.006 + (i + 1) * 0.003; s.rotation.z = i * 0.3; s.scale.setScalar(1 - i * 0.002); g.add(s); }
      return shadows(g);
    }
  };

  window.KitModels = KM;
})();
