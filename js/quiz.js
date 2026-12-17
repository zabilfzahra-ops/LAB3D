/*
 * Lab3D — résumé + petit quiz à la fin de chaque expérience.
 * LabQuiz.show(expId) ouvre la fiche « Ce que j'ai appris » par‑dessus le labo 3D.
 * Chaque question : [questionAr, questionFr, [[réponseAr, réponseFr], ...], indexBonneRéponse]
 */
(function () {
  const DATA = {
    plantation: {
      sumAr: 'تحتاج البذرة إلى التربة والماء والضوء لتنبت وتنمو. يخرج الجذر أولا، ثم الساق والأوراق. إذا لم نسقها تذبل.',
      sumFr: 'La graine a besoin de terre, d’eau et de lumière pour germer et grandir. La racine sort d’abord, puis la tige et les feuilles. Sans eau, la plante se fane.',
      q: [
        ['ماذا تحتاج النبتة لتنمو؟', 'De quoi la plante a‑t‑elle besoin pour grandir ?', [['الماء والتربة والضوء', 'D’eau, de terre et de lumière'], ['الملح فقط', 'Seulement de sel'], ['الظلام فقط', 'Seulement du noir']], 0],
        ['ما الذي يخرج أولا من البذرة؟', 'Qu’est‑ce qui sort en premier de la graine ?', [['الزهرة', 'La fleur'], ['الجذر', 'La racine'], ['الثمرة', 'Le fruit']], 1],
        ['ماذا يحدث إذا لم نسق النبتة؟', 'Que se passe‑t‑il si on n’arrose plus la plante ?', [['تكبر بسرعة', 'Elle grandit plus vite'], ['تصبح زرقاء', 'Elle devient bleue'], ['تذبل', 'Elle se fane']], 2]
      ]
    },
    flotte: {
      sumAr: 'بعض الأشياء تطفو فوق الماء (الفلين، التفاحة، القارورة الفارغة) وبعضها يغوص (المفتاح، الحجر). الشكل مهم أيضا: كرة العجين تغوص، لكنها تطفو على شكل قارب.',
      sumFr: 'Certains objets flottent (bouchon, pomme, bouteille vide), d’autres coulent (clé, caillou). La forme compte aussi : la pâte à modeler en boule coule, mais en forme de barque elle flotte.',
      q: [
        ['المفتاح الحديدي في الماء…', 'Dans l’eau, la clé en métal…', [['يطفو', 'flotte'], ['يغوص', 'coule']], 1],
        ['الفلين في الماء…', 'Dans l’eau, le bouchon en liège…', [['يطفو', 'flotte'], ['يغوص', 'coule']], 0],
        ['كيف نجعل العجين يطفو؟', 'Comment faire flotter la pâte à modeler ?', [['نصنع منه كرة', 'En faire une boule'], ['نصنع منه قاربا', 'En faire une barque'], ['نضيف له الملح', 'Ajouter du sel']], 1]
      ]
    },
    melanges: {
      sumAr: 'الملح يذوب في الماء فلا نراه، فهو خليط متجانس. الرمل لا يذوب ويترسب في القعر. ورق الترشيح يحجز الرمل ويترك الماء يمر.',
      sumFr: 'Le sel se dissout dans l’eau : on ne le voit plus (mélange homogène). Le sable ne se dissout pas : il tombe au fond (décantation). Le filtre retient le sable et laisse passer l’eau.',
      q: [
        ['الملح في الماء…', 'Dans l’eau, le sel…', [['يذوب', 'se dissout'], ['يطفو', 'flotte'], ['يصبح رملا', 'devient du sable']], 0],
        ['عندما نترك الماء والرمل يرتاحان، الرمل…', 'Quand on laisse reposer l’eau avec le sable, le sable…', [['يصعد إلى الأعلى', 'monte en haut'], ['يترسب في القعر', 'tombe au fond'], ['يختفي', 'disparaît']], 1],
        ['ورق الترشيح يستعمل لـ…', 'Le papier filtre sert à…', [['تسخين الماء', 'chauffer l’eau'], ['إضافة الملح', 'ajouter du sel'], ['حجز الرمل', 'retenir le sable']], 2]
      ]
    },
    conducteur: {
      sumAr: 'المعادن (المفتاح، القطعة النقدية) ورأس قلم الرصاص تمرر التيار الكهربائي: إنها موصلات فيضيء المصباح. البلاستيك والخشب والممحاة لا تمرره: إنها عوازل.',
      sumFr: 'Les métaux (clé, pièce) et la mine du crayon laissent passer le courant : ce sont des conducteurs, la lampe s’allume. Le plastique, le bois et la gomme ne le laissent pas passer : ce sont des isolants.',
      q: [
        ['المفتاح الحديدي هو…', 'La clé en métal est…', [['موصل', 'un conducteur'], ['عازل', 'un isolant']], 0],
        ['مع المسطرة البلاستيكية، المصباح…', 'Avec la règle en plastique, la lampe…', [['يضيء', 's’allume'], ['يبقى مطفأ', 'reste éteinte']], 1],
        ['لماذا تغلف الأسلاك الكهربائية بالبلاستيك؟', 'Pourquoi les fils électriques sont‑ils entourés de plastique ?', [['للزينة فقط', 'Pour faire joli'], ['لأن البلاستيك عازل يحمينا', 'Le plastique est isolant : il nous protège'], ['ليمر التيار أسرع', 'Pour que le courant passe plus vite']], 1]
      ]
    },
    dissolution: {
      sumAr: 'يذوب السكر بسرعة أكبر في الماء الساخن. التحريك والسكر المسحوق يسرعان الذوبان أيضا. السكر لا يختفي: يصبح الماء حلوا.',
      sumFr: 'Le sucre se dissout plus vite dans l’eau chaude. Remuer et utiliser du sucre en poudre accélèrent aussi la dissolution. Le sucre ne disparaît pas : l’eau devient sucrée.',
      q: [
        ['في أي ماء يذوب السكر بسرعة أكبر؟', 'Dans quelle eau le sucre fond‑il le plus vite ?', [['الماء البارد', 'L’eau froide'], ['الماء الفاتر', 'L’eau tiède'], ['الماء الساخن', 'L’eau chaude']], 2],
        ['لكي يذوب السكر بسرعة في الماء البارد، أستطيع…', 'Pour aller plus vite dans l’eau froide, je peux…', [['أحرك بالملعقة', 'remuer avec la cuillère'], ['أضيف الثلج', 'ajouter des glaçons'], ['أنتظر دون تحريك', 'attendre sans bouger']], 0],
        ['السكر المذاب في الماء…', 'Le sucre dissous dans l’eau…', [['اختفى نهائيا', 'a disparu pour toujours'], ['ما زال موجودا: الماء حلو', 'est toujours là : l’eau est sucrée']], 1]
      ]
    },
    bougie: {
      sumAr: 'تحتاج الشمعة إلى الهواء لتشتعل. تحت الناقوس تستهلك جزءا من الهواء (ثنائي الأكسجين) ثم تنطفئ، ويرتفع الماء بحوالي الخمس. نتذكر أن الهواء يحتوي على حوالي ⅕ من ثنائي الأكسجين.',
      sumFr: 'La bougie a besoin d’air pour brûler. Sous le bocal, elle utilise une partie de l’air (le dioxygène) puis s’éteint, et l’eau monte d’environ 1/5. On retient que l’air contient environ 1/5 de dioxygène.',
      q: [
        ['لماذا انطفأت الشمعة؟', 'Pourquoi la bougie s’est‑elle éteinte ?', [['لمسها الماء', 'L’eau l’a touchée'], ['لم يبق ما يكفي من ثنائي الأكسجين', 'Il n’y avait plus assez de dioxygène'], ['الناقوس بارد', 'Le bocal est froid']], 1],
        ['الغاز الذي تحتاجه النار من الهواء هو…', 'Le gaz de l’air dont le feu a besoin est…', [['ثنائي الأكسجين', 'le dioxygène'], ['بخار الماء', 'la vapeur d’eau'], ['الدخان', 'la fumée']], 0],
        ['ارتفع الماء في الناقوس بحوالي…', 'L’eau est montée dans le bocal d’environ…', [['كل الناقوس', 'tout le bocal'], ['النصف', 'la moitié'], ['الخمس', '1/5']], 2]
      ]
    }
  };

  let cur = null;

  function el() {
    let box = document.getElementById('quiz-card');
    if (!box) {
      box = document.createElement('div'); box.id = 'quiz-card';
      const host = document.querySelector('.viewport-3d') || document.body;
      host.appendChild(box);
    }
    return box;
  }

  function show(expId) {
    const d = DATA[expId]; if (!d) return false;
    cur = { id: expId, d, answers: d.q.map(() => null), order: d.q.map(q => shuffle(q[2].map((_, i) => i))) };
    render();
    return true;
  }

  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function render() {
    const { d, answers, order } = cur;
    const nDone = answers.filter(a => a !== null).length;
    const score = answers.filter((a, i) => a === d.q[i][3]).length;
    const finished = nDone === d.q.length;
    const box = el();
    box.className = 'open';
    box.innerHTML = `<div class="qz-inner">
      <button class="qz-close" onclick="LabQuiz.hide()" aria-label="Fermer">✕</button>
      <div class="qz-title">📘 <span dir="rtl">ماذا تعلمت؟</span> · Ce que j’ai appris</div>
      <div class="qz-sum"><p dir="rtl" lang="ar">${d.sumAr}</p><p>${d.sumFr}</p>
        <button class="speak-btn" type="button" onclick="LabQuiz.speak()">🔊 استمع / Écouter</button></div>
      <div class="qz-title small">❓ <span dir="rtl">اختبر نفسك</span> · Petit quiz</div>
      ${d.q.map((q, i) => {
        const a = answers[i];
        return `<div class="qz-q ${a === null ? '' : a === q[3] ? 'good' : 'bad'}">
          <div class="qz-qt"><b>${i + 1}.</b> <span dir="rtl" lang="ar">${q[0]}</span><br><small>${q[1]}</small></div>
          <div class="qz-opts">${order[i].map(k => {
            const o = q[2][k];
            const cls = a === null ? '' : k === q[3] ? 'right' : k === a ? 'wrong' : 'dim';
            return `<button class="qz-opt ${cls}" ${a === null ? `onclick="LabQuiz.answer(${i},${k})"` : 'disabled'}><span dir="rtl">${o[0]}</span><small>${o[1]}</small></button>`;
          }).join('')}</div>
          ${a === null ? '' : `<div class="qz-fb">${a === q[3] ? '✓ <span dir="rtl">صحيح!</span> · Bravo !' : `✗ <span dir="rtl">الجواب الصحيح:</span> ${q[2][q[3]][0]} · ${q[2][q[3]][1]}`}</div>`}
        </div>`;
      }).join('')}
      ${finished ? `<div class="qz-score">${'⭐'.repeat(score)}${'☆'.repeat(d.q.length - score)}<br><b>${score} / ${d.q.length}</b> · ${score === d.q.length ? '<span dir="rtl">ممتاز!</span> Excellent !' : score ? '<span dir="rtl">جيد!</span> Bien joué !' : '<span dir="rtl">حاول مرة أخرى</span> · Réessaie !'}</div>
        <div class="qz-actions">
          ${window.canRestartLab && !window.canRestartLab() ? '' : `<button class="ov-btn ghost" onclick="LabQuiz.show('${cur.id}')">↺ <span>أعد الاختبار / Refaire</span></button>`}
          <button class="ov-btn ghost" onclick="LabQuiz.hide()">🔬 <span>المختبر / Revoir le labo</span></button>
          <button class="ov-btn main" onclick="LabQuiz.hide();goToNextExperiment()"><span>التجربة التالية / Suivante</span> →</button>
        </div>` : `<div class="qz-progress">${nDone} / ${d.q.length}</div>`}
    </div>`;
  }

  function answer(i, k) {
    if (!cur || cur.answers[i] !== null) return;
    cur.answers[i] = k;
    render();
    const done = cur.answers.every(a => a !== null);
    if (done) {
      const score = cur.answers.filter((a, j) => a === cur.d.q[j][3]).length;
      if (window.saveQuizScore) window.saveQuizScore(cur.id, score, cur.d.q.length);
      const s = document.querySelector('#quiz-card .qz-score');
      if (s) s.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function hide() { clearTimeout(after._t); const b = document.getElementById('quiz-card'); if (b) { b.className = ''; b.innerHTML = ''; } }

  function speak() {
    if (!cur || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const a = new SpeechSynthesisUtterance(cur.d.sumAr); a.lang = 'ar-MA';
    const f = new SpeechSynthesisUtterance(cur.d.sumFr); f.lang = 'fr-FR';
    speechSynthesis.speak(a); speechSynthesis.speak(f);
  }

  // Ouvre le quiz un peu après la fin de l'expérience (le temps de voir les confettis)
  function after(expId, delay) {
    clearTimeout(after._t);
    after._t = setTimeout(() => { if (document.getElementById('lab-view').classList.contains('active') && typeof currentExpData !== 'undefined' && currentExpData && currentExpData.id === expId) show(expId); }, delay == null ? 2500 : delay);
  }

  window.LabQuiz = { show, hide, answer, speak, after, has: id => !!DATA[id], _data: DATA };
})();
