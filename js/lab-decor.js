/*
 * Lab3D — Décor 3D d'un laboratoire scientifique scolaire.
 * Tout est modélisé avec Three.js (r128), sans fichier externe :
 * les textures (bois, carrelage, affiche) sont dessinées dans un <canvas>.
 *
 * La paillasse a son plateau à y = LabDecor.TABLE_Y, comme dans la version
 * d'origine, pour que les anciennes expériences restent bien posées dessus.
 */
(function () {
  const TABLE_Y = -0.7;
  const FLOOR_Y = -3.0;

  function canvasTexture(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function woodTexture() {
    return canvasTexture(512, 256, (g, w, h) => {
      g.fillStyle = '#b07d4a';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const y = Math.random() * h;
        g.strokeStyle = `rgba(${110 + Math.random() * 40},${70 + Math.random() * 25},${35 + Math.random() * 15},${0.15 + Math.random() * 0.25})`;
        g.lineWidth = 1 + Math.random() * 3;
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 4);
        g.stroke();
      }
      // joints de lattes
      g.strokeStyle = 'rgba(80,50,25,0.35)';
      g.lineWidth = 2;
      for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    });
  }

  function tileTexture() {
    const t = canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#b9c4cc';
      g.fillRect(0, 0, w, h);
      const s = 64;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        const v = 240 + Math.floor(Math.random() * 12);
        g.fillStyle = `rgb(${v},${v + 2 > 255 ? 255 : v + 2},${255})`;
        g.fillRect(x + 2, y + 2, s - 4, s - 4);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(10, 2);
    return t;
  }

  function floorTexture() {
    const t = canvasTexture(256, 256, (g, w, h) => {
      const s = 128;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        g.fillStyle = ((x + y) / s) % 2 === 0 ? '#d8d2c4' : '#bfb7a6';
        g.fillRect(x, y, s, s);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(8, 8);
    return t;
  }

  function posterTexture() {
    return canvasTexture(512, 360, (g, w, h) => {
      g.fillStyle = '#fffbea'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#16a34a'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#14532d';
      g.font = 'bold 46px Cairo, Arial'; g.textAlign = 'center';
      g.fillText('مختبر العلوم', w / 2, 70);
      g.font = 'bold 30px Outfit, Arial';
      g.fillText('Laboratoire des sciences', w / 2, 112);
      g.font = '86px serif';
      g.fillText('🌱 💧 ☀️', w / 2, 230);
      g.font = '28px Cairo, Arial'; g.fillStyle = '#365314';
      g.fillText('لاحظ ‑ جرب ‑ استنتج', w / 2, 310);
    });
  }

  function glassMat(color, opacity) {
    return new THREE.MeshPhysicalMaterial({
      color: color || 0xffffff, transparent: true, opacity: opacity || 0.35,
      roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false
    });
  }

  function jar(color, h, r) {
    const g = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24, 1, true), glassMat(0xffffff, 0.3));
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, h * 0.6, 24), new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.85, roughness: 0.2 }));
    liquid.position.y = -h * 0.2;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
    lid.position.y = h / 2 + 0.03;
    g.add(liquid, glass, lid);
    return g;
  }

  function flask(color) {
    const g = new THREE.Group();
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const y = t * 0.6;
      const r = t < 0.65 ? 0.26 - t * 0.3 : 0.065;
      pts.push(new THREE.Vector2(Math.max(r, 0.065), y));
    }
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), glassMat(0xffffff, 0.3));
    const liqPts = [new THREE.Vector2(0, 0.01), new THREE.Vector2(0.24, 0.01), new THREE.Vector2(0.17, 0.22), new THREE.Vector2(0, 0.22)];
    const liq = new THREE.Mesh(new THREE.LatheGeometry(liqPts, 24), new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.8 }));
    g.add(liq, body);
    return g;
  }

  function microscope() {
    const g = new THREE.Group();
    const black = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4, metalness: 0.3 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.35), black);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.55, 0.12), white);
    arm.position.set(0, 0.3, -0.1); arm.rotation.x = 0.15;
    const stage = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.25), black);
    stage.position.set(0, 0.22, 0.03);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.35, 16), white);
    tube.position.set(0, 0.5, 0.03); tube.rotation.x = -0.35;
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 12), black);
    eye.position.set(0, 0.68, -0.03); eye.rotation.x = -0.35;
    g.add(base, arm, stage, tube, eye);
    return g;
  }

  function decoPlant() {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 20), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.8 }));
    pot.position.y = 0.15;
    g.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.6 });
    for (let i = 0; i < 7; i++) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), leafMat);
      l.scale.set(0.5, 1.4, 0.25);
      const a = (i / 7) * Math.PI * 2;
      l.position.set(Math.cos(a) * 0.08, 0.45, Math.sin(a) * 0.08);
      l.rotation.set(Math.sin(a) * 0.6, a, Math.cos(a) * 0.6);
      g.add(l);
    }
    return g;
  }

  function build(scene) {
    const group = new THREE.Group();
    group.name = 'lab-decor';

    scene.background = new THREE.Color(0xdbeafe);
    scene.fog = new THREE.Fog(0xdbeafe, 14, 30);

    // Lumières : ciel + soleil par la fenêtre + éclairage du plafond
    const hemi = new THREE.HemisphereLight(0xffffff, 0x9c8b74, 0.5);
    group.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4e0, 0.85);
    sun.position.set(-5, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -6; sun.shadow.camera.right = 6;
    sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 25;
    sun.shadow.bias = -0.0008;
    group.add(sun);
    const fill = new THREE.PointLight(0xffffff, 0.2, 20);
    fill.position.set(2, 5, 3);
    group.add(fill);

    // Sol carrelé
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.7 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR_Y; floor.receiveShadow = true;
    group.add(floor);

    // Mur du fond peint + crédence carrelée
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshStandardMaterial({ color: 0xc9e4d6, roughness: 0.95 }));
    wall.position.set(0, 4, -4.5); wall.receiveShadow = true;
    group.add(wall);
    const tiles = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), new THREE.MeshStandardMaterial({ map: tileTexture(), roughness: 0.3 }));
    tiles.position.set(0, TABLE_Y + 1.1, -4.49);
    group.add(tiles);

    // Fenêtre (ciel lumineux)
    const win = new THREE.Group();
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ color: 0xbfe3ff }));
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 0.1), frameMat); fTop.position.y = 1.0;
    const fBot = fTop.clone(); fBot.position.y = -1.0;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.1), frameMat); fL.position.x = -1.35;
    const fR = fL.clone(); fR.position.x = 1.35;
    const fM = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.0, 0.06), frameMat);
    win.add(sky, fTop, fBot, fL, fR, fM);
    win.position.set(-5.2, 3.0, -4.45);
    group.add(win);

    // Affiche pédagogique
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.4), new THREE.MeshStandardMaterial({ map: posterTexture(), roughness: 0.8 }));
    poster.position.set(5.0, 3.0, -4.45);
    group.add(poster);

    // Tableau
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 0.06), new THREE.MeshStandardMaterial({ color: 0x1f4d3a, roughness: 0.9 }));
    board.position.set(0, 5.6, -4.44);
    group.add(board);

    // Étagères murales avec matériel
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    [2.4, 3.7].forEach((y, row) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.08, 0.7), shelfMat);
      shelf.position.set(0, y, -4.1); shelf.castShadow = true; shelf.receiveShadow = true;
      group.add(shelf);
      const colors = [0x38bdf8, 0xf97316, 0x22c55e, 0xe11d48, 0xfacc15, 0xa855f7];
      for (let i = 0; i < 6; i++) {
        const x = -2.6 + i * 1.04;
        const item = (i + row) % 3 === 0 ? flask(colors[(i + row) % colors.length]) : jar(colors[(i * 2 + row) % colors.length], 0.45, 0.13);
        item.position.set(x, y + (item.children.length === 2 ? 0.04 : 0.27), -4.05);
        group.add(item);
      }
    });

    // Paillasse : plateau en bois + meuble bas
    const top = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.18, 4.6), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55 }));
    top.position.set(0, TABLE_Y - 0.09, 0); top.receiveShadow = true; top.castShadow = true;
    group.add(top);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(8.0, TABLE_Y - 0.18 - FLOOR_Y, 4.2), new THREE.MeshStandardMaterial({ color: 0x5b8def, roughness: 0.6 }));
    cab.position.set(0, (TABLE_Y - 0.18 + FLOOR_Y) / 2, 0);
    group.add(cab);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.8, roughness: 0.3 });
    for (let i = 0; i < 4; i++) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.75, 0.04), new THREE.MeshStandardMaterial({ color: 0x6ea0ff, roughness: 0.55 }));
      door.position.set(-3.0 + i * 2.0, (TABLE_Y - 0.18 + FLOOR_Y) / 2, 2.12);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), handleMat);
      handle.position.set(door.position.x, door.position.y + 0.6, 2.17);
      group.add(door, handle);
    }

    // Petit matériel décoratif au fond de la paillasse
    const mic = microscope(); mic.position.set(3.55, TABLE_Y, -1.85); mic.rotation.y = -0.5; group.add(mic);
    const dp = decoPlant(); dp.position.set(-3.6, TABLE_Y, -1.9); group.add(dp);

    group.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.castShadow || false; });
    scene.add(group);
    sun.userData.base = sun.intensity; hemi.userData.base = hemi.intensity;
    return { group, sun, hemi };
  }

  window.LabDecor = { build, TABLE_Y, FLOOR_Y, canvasTexture, glassMat };
})();
