/*
 * Lab3D — Textures réalistes dessinées dans un <canvas> (aucun fichier à télécharger).
 * Chaque fonction renvoie { map, bump } : la couleur et un relief (bumpMap)
 * pour que la terre cuite, la terre, la toile de jute ou les feuilles
 * aient un vrai grain.
 */
(function () {
  const cache = {};

  function make(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  function rnd(seed) { let s = seed || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  // Bruit « taché » : beaucoup de petites ellipses semi-transparentes
  function speckle(g, w, h, n, colors, rMin, rMax, alpha, r) {
    for (let i = 0; i < n; i++) {
      g.fillStyle = colors[Math.floor(r() * colors.length)];
      g.globalAlpha = alpha * (0.4 + r() * 0.6);
      const rr = rMin + r() * (rMax - rMin);
      g.beginPath(); g.ellipse(r() * w, r() * h, rr, rr * (0.5 + r() * 0.8), r() * 3, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  }
  function grayNoise(g, w, h, n, rMin, rMax, r) {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, n, ['#ffffff', '#000000', '#a0a0a0', '#404040'], rMin, rMax, 0.35, r);
  }

  const Tex = {
    terracotta() {
      if (cache.tc) return cache.tc;
      const r = rnd(7);
      const map = make(512, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c9683c'); gr.addColorStop(1, '#b4572f');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 2500, ['#d9845a', '#a24a26', '#c26a42', '#8f3f1f', '#e0956d'], 1, 5, 0.35, r);
        // traces de tournage horizontales
        for (let y = 0; y < h; y += 3) { g.globalAlpha = 0.05 + r() * 0.07; g.fillStyle = r() > 0.5 ? '#7a3417' : '#e8a07a'; g.fillRect(0, y, w, 1); }
        // auréoles d'humidité / calcaire
        speckle(g, w, h, 18, ['#e9d5c4', '#7c3a1c'], 12, 40, 0.08, r);
        g.globalAlpha = 1;
      });
      const bump = make(512, 256, (g, w, h) => { grayNoise(g, w, h, 3000, 1, 3, r); for (let y = 0; y < h; y += 4) { g.globalAlpha = 0.15; g.fillStyle = r() > .5 ? '#fff' : '#000'; g.fillRect(0, y, w, 1); } g.globalAlpha = 1; });
      return (cache.tc = { map, bump });
    },
    soil(wet) {
      const key = wet ? 'soilw' : 'soil';
      if (cache[key]) return cache[key];
      const r = rnd(wet ? 13 : 11);
      const map = make(512, 512, (g, w, h) => {
        g.fillStyle = wet ? '#3e2716' : '#6b4526'; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 6000, wet ? ['#2a190d', '#4d321c', '#5c3d22', '#1d120a'] : ['#7d5531', '#5a3a1f', '#8e6640', '#4a2f18', '#a07b52'], 1, 4, 0.6, r);
        speckle(g, w, h, 300, wet ? ['#6b4a2c', '#2b1a0e'] : ['#b8946a', '#3d2614', '#c9b08c'], 3, 7, 0.5, r); // mottes et petits cailloux
        speckle(g, w, h, 40, ['#d8d0c0', '#9e9589'], 2, 4, 0.7, r); // grains de sable / perlite
      }, [2, 2]);
      const bump = make(512, 512, (g, w, h) => { grayNoise(g, w, h, 7000, 1, 5, r); }, [2, 2]);
      return (cache[key] = { map, bump });
    },
    burlap(labelAr, labelFr) {
      const r = rnd(5);
      const map = make(512, 256, (g, w, h) => {
        g.fillStyle = '#c3a272'; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 4) { g.fillStyle = r() > .5 ? 'rgba(120,90,50,.35)' : 'rgba(230,205,160,.3)'; g.fillRect(x, 0, 2, h); }
        for (let y = 0; y < h; y += 4) { g.fillStyle = r() > .5 ? 'rgba(110,80,45,.3)' : 'rgba(235,210,170,.25)'; g.fillRect(0, y, w, 2); }
        speckle(g, w, h, 400, ['#8a6a40', '#e2c79a'], 1, 3, 0.4, r);
        if (labelAr) {
          g.save(); g.translate(w * 0.25, h / 2); g.rotate(-0.03);
          g.fillStyle = 'rgba(60,35,15,.85)'; g.textAlign = 'center';
          g.font = 'bold 46px Cairo, Arial'; g.fillText(labelAr, 0, -6);
          g.font = 'bold 30px Outfit, Arial'; g.fillText(labelFr, 0, 34);
          g.strokeStyle = 'rgba(60,35,15,.7)'; g.lineWidth = 3; g.strokeRect(-90, -55, 180, 105);
          g.restore();
        }
      });
      const bump = make(256, 128, (g, w, h) => {
        g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 2) { g.fillStyle = x % 4 ? '#b0b0b0' : '#404040'; g.fillRect(x, 0, 1, h); }
        for (let y = 0; y < h; y += 2) { g.globalAlpha = 0.5; g.fillStyle = y % 4 ? '#c0c0c0' : '#303030'; g.fillRect(0, y, w, 1); }
        g.globalAlpha = 1;
      });
      return { map, bump };
    },
    // Feuille de haricot : silhouette, nervures, dégradé (fond transparent)
    leaf(kind) {
      const key = 'leaf' + kind;
      if (cache[key]) return cache[key];
      const r = rnd(kind === 'coty' ? 3 : kind === 'heart' ? 21 : 29);
      const draw = (g, w, h, bumpMode) => {
        g.clearRect(0, 0, w, h);
        const cx = w / 2;
        g.beginPath();
        if (kind === 'heart') {
          g.moveTo(cx, h * 0.98);
          g.bezierCurveTo(cx + w * 0.62, h * 0.88, cx + w * 0.42, h * 0.18, cx, h * 0.02);
          g.bezierCurveTo(cx - w * 0.42, h * 0.18, cx - w * 0.62, h * 0.88, cx, h * 0.98);
        } else {
          g.moveTo(cx, h * 0.98);
          g.bezierCurveTo(cx + w * 0.55, h * 0.8, cx + w * 0.4, h * 0.2, cx, h * 0.01);
          g.bezierCurveTo(cx - w * 0.4, h * 0.2, cx - w * 0.55, h * 0.8, cx, h * 0.98);
        }
        g.closePath();
        if (bumpMode) { g.fillStyle = '#808080'; g.fill(); }
        else {
          const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#3f8a2e'); gr.addColorStop(0.6, '#5aa83c'); gr.addColorStop(1, '#79bf52');
          g.fillStyle = gr; g.fill();
          g.save(); g.clip();
          speckle(g, w, h, 500, ['#4e9a36', '#6cb547', '#3a7d29'], 2, 8, 0.25, r);
          g.restore();
          g.strokeStyle = 'rgba(40,90,25,.6)'; g.lineWidth = 2; g.stroke();
        }
        // nervures
        g.strokeStyle = bumpMode ? '#d8d8d8' : 'rgba(200,235,160,.75)';
        g.lineWidth = bumpMode ? 5 : 3;
        g.beginPath(); g.moveTo(cx, h * 0.98); g.lineTo(cx, h * 0.06); g.stroke();
        g.lineWidth = bumpMode ? 3 : 1.6;
        for (let i = 1; i <= 6; i++) {
          const y = h * (0.9 - i * 0.12);
          [1, -1].forEach(s => { g.beginPath(); g.moveTo(cx, y + h * 0.05); g.quadraticCurveTo(cx + s * w * 0.18, y, cx + s * w * (0.36 - i * 0.03), y - h * 0.06); g.stroke(); });
        }
      };
      const map = make(256, 256, (g, w, h) => draw(g, w, h, false));
      const bump = make(256, 256, (g, w, h) => draw(g, w, h, true));
      return (cache[key] = { map, bump });
    },
    stem() {
      if (cache.stem) return cache.stem;
      const r = rnd(9);
      const map = make(64, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#8a6b3a'); gr.addColorStop(0.15, '#6f9a3d'); gr.addColorStop(1, '#7fbf4e');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(160,210,110,.25)'; g.fillRect(x, 0, 2, h); }
        speckle(g, w, h, 80, ['#a2d06c', '#4d7a2a'], 1, 2, 0.4, r);
      });
      return (cache.stem = { map });
    },
    bean() {
      if (cache.bean) return cache.bean;
      const r = rnd(17);
      const map = make(256, 128, (g, w, h) => {
        g.fillStyle = '#f1e3c8'; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 300, ['#e5d1ae', '#fbf3e3', '#d8c29c'], 2, 8, 0.4, r);
      });
      return (cache.bean = { map });
    },
    wood() {
      if (cache.wood) return cache.wood;
      const r = rnd(4);
      const map = make(256, 64, (g, w, h) => {
        g.fillStyle = '#c4884a'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${90 + r() * 40},${55 + r() * 20},25,${0.2 + r() * 0.3})`; g.lineWidth = 1 + r() * 2; const y = r() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 30 + i) * 2); g.stroke(); }
      });
      return (cache.wood = { map });
    },
    metal(tint) {
      const key = 'metal' + (tint || '');
      if (cache[key]) return cache[key];
      const r = rnd(2);
      const map = make(256, 256, (g, w, h) => {
        g.fillStyle = tint || '#a9b1ba'; g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 1) { g.fillStyle = `rgba(255,255,255,${r() * 0.06})`; g.fillRect(0, y, w, 1); }
        speckle(g, w, h, 120, ['#7d858f', '#d5dae0'], 4, 16, 0.12, r); // galvanisation
      });
      return (cache[key] = { map });
    },
    wax() {
      if (cache.wax) return cache.wax;
      const r = rnd(8);
      const map = make(128, 256, (g, w, h) => {
        g.fillStyle = '#fbf4e2'; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 200, ['#f3e7c8', '#fffaf0'], 3, 10, 0.4, r);
        // coulures de cire en haut
        for (let i = 0; i < 6; i++) { const x = r() * w; g.fillStyle = 'rgba(240,225,190,.7)'; g.fillRect(x, 0, 4 + r() * 4, 20 + r() * 60); }
      });
      return (cache.wax = { map });
    }
  };
  window.Tex = Tex;
})();
