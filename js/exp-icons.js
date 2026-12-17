/* Lab3D — icônes dessinées des expériences 3D (pas d'emoji : ils ne s'affichent pas partout, ex. Windows 10). */
(function () {
  const S = (b) => `<svg class="exp-svg" viewBox="0 0 64 64" aria-hidden="true">${b}</svg>`;
  const I = {
    plantation: S(`<path d="M32 40 C31 30 30 24 32 16" stroke="#15803d" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M32 26 C24 25 18 19 17 12 C25 12 31 17 32 26Z" fill="#22c55e"/><path d="M32 22 C38 20 44 15 46 8 C38 8 33 13 32 22Z" fill="#4ade80"/>
      <path d="M17 38 H47 L43 58 H21Z" fill="#c2410c"/><rect x="15" y="35" width="34" height="6" rx="2" fill="#ea580c"/>
      <ellipse cx="32" cy="38" rx="15" ry="2.6" fill="#5b3a1f"/>`),
    flotte: S(`<rect x="6" y="34" width="52" height="24" rx="3" fill="#38bdf8" opacity=".85"/>
      <path d="M6 34 q6.5 -4 13 0 t13 0 t13 0 t13 0" fill="#7dd3fc"/>
      <path d="M14 25 L26 25 L24 37 L16 37Z" fill="#d6a46b" stroke="#a16207" stroke-width="1.2"/>
      <circle cx="44" cy="31" r="8" fill="#dc2626"/><path d="M44 23 q2 -4 5 -4" stroke="#65a30d" stroke-width="2" fill="none"/>
      <path d="M28 50 h10 l3 3 -3 3 h-10z" fill="#64748b"/>`),
    melanges: S(`<path d="M14 10 H50 L36 30 V40 H28 V30Z" fill="#e2e8f0" stroke="#64748b" stroke-width="2"/>
      <path d="M18 14 H46 L35 28 H29Z" fill="#fef3c7"/><path d="M18 14 H46 L42 19 H22Z" fill="#a16207" opacity=".7"/>
      <path d="M20 44 H44 L42 60 H22Z" fill="#e0f2fe" stroke="#64748b" stroke-width="2"/><rect x="22" y="50" width="20" height="9" fill="#7dd3fc"/>
      <circle cx="32" cy="44" r="1.8" fill="#38bdf8"/>`),
    conducteur: S(`<rect x="6" y="30" width="20" height="12" rx="2" fill="#1f2937"/><rect x="6" y="30" width="7" height="12" rx="2" fill="#f59e0b"/><rect x="26" y="34" width="3" height="4" fill="#9ca3af"/>
      <circle cx="46" cy="22" r="11" fill="#fde047" stroke="#ca8a04" stroke-width="2"/><rect x="41" y="32" width="10" height="8" rx="1" fill="#9ca3af"/>
      <path d="M42 22 l2 -4 2 4 2 -4 2 4" stroke="#b45309" stroke-width="1.6" fill="none"/>
      <path d="M29 36 C36 36 36 50 46 50 V40" stroke="#dc2626" stroke-width="2.4" fill="none"/>
      <path d="M8 42 C8 56 30 58 40 52" stroke="#111827" stroke-width="2.4" fill="none"/>`),
    dissolution: S(`<path d="M16 18 H44 L41 58 H19Z" fill="#e0f2fe" stroke="#64748b" stroke-width="2"/><rect x="18" y="30" width="24" height="27" fill="#bae6fd"/>
      <rect x="40" y="6" width="4" height="32" rx="2" transform="rotate(20 42 22)" fill="#94a3b8"/>
      <rect x="22" y="44" width="7" height="7" fill="#fff" stroke="#cbd5e1"/><rect x="31" y="48" width="6" height="6" fill="#fff" stroke="#cbd5e1"/>
      <circle cx="27" cy="38" r="1.3" fill="#fff"/><circle cx="34" cy="35" r="1.1" fill="#fff"/>`),
    bougie: S(`<ellipse cx="32" cy="58" rx="24" ry="4" fill="#94a3b8"/><rect x="10" y="50" width="44" height="7" rx="2" fill="#7dd3fc" opacity=".8"/>
      <path d="M14 56 V20 Q14 10 32 10 Q50 10 50 20 V56" fill="#e0f2fe" opacity=".55" stroke="#64748b" stroke-width="2"/>
      <rect x="27" y="34" width="10" height="20" rx="2" fill="#fef9c3" stroke="#d4d4d8"/><path d="M32 34 v-3" stroke="#334155" stroke-width="1.5"/>
      <path d="M32 21 C28 26 29 31 32 31 C35 31 36 26 32 21Z" fill="#f97316"/><path d="M32 25 C30.5 28 31 30 32 30 C33 30 33.5 28 32 25Z" fill="#fde047"/>`)
  };
  window.EXP_ICONS = I;
  window.expSvg = (id, fallback) => I[id] || fallback || '';
})();
