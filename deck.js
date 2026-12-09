/* ============================================================
   GUJVERSE SHARED DECK ENGINE (SS, SCIENCE, MATHS)
   Handles JSON loading, Keyboard/Swipe navigation, Light Mode & Quizzes
   ============================================================ */
(function(){
  'use strict';
  window.initGujVerseDeck = function(cfg) {
    let ALL = {};
    let chKey = new URLSearchParams(window.location.search).get('ch') || '1';
    if (cfg.redirectCh6 && chKey === '6') { window.location.href = 'heritage.html'; return; }
    let slideIdx = 0;

    // Light Mode Sync
    const lightBtn = document.getElementById('lightToggleBtn');
    const syncLight = (on) => {
      document.body.classList.toggle('paper-mode', on);
      if (lightBtn) {
        lightBtn.classList.toggle('primary', on);
        lightBtn.textContent = on ? 'Dark Mode' : 'Light Mode';
      }
    };
    syncLight(localStorage.getItem('gujverse_paper') === '1');
    if (lightBtn) {
      lightBtn.addEventListener('click', () => {
        const next = !document.body.classList.contains('paper-mode');
        localStorage.setItem('gujverse_paper', next ? '1' : '0');
        syncLight(next);
      });
    }

    function renderSelect() {
      const sel = document.getElementById('chSelect');
      sel.innerHTML = '';
      Object.keys(ALL).sort((a,b) => Number(a) - Number(b)).forEach(k => {
        const c = ALL[k];
        sel.add(new Option(cfg.optionLabel(c), k, false, k === chKey));
      });
      sel.addEventListener('change', () => {
        if (cfg.redirectCh6 && sel.value === '6') { window.location.href = 'heritage.html'; return; }
        chKey = sel.value;
        slideIdx = 0;
        renderChapter();
      });
    }

    function renderChapter() {
      const c = ALL[chKey] || ALL[Object.keys(ALL)[0]];
      if (cfg.onChapter) cfg.onChapter(c);
      document.getElementById('chNumBig').textContent = String(c.ch).padStart(2, '0');
      document.getElementById('mediaCap').textContent = cfg.captionText(c);
      renderSlide();
    }

    function renderSlide() {
      const c = ALL[chKey] || ALL[Object.keys(ALL)[0]];
      const s = c.slides[slideIdx] || c.slides[0];
      const tot = c.slides.length;

      document.getElementById('slideLabel').textContent = cfg.slideLabel(c, s);
      document.getElementById('slideTitle').textContent = s.title;
      document.getElementById('slideChips').innerHTML = (s.chips || []).map(x => `<span class="chip">${x}</span>`).join('');
      document.getElementById('slideText').textContent = s.text;
      document.getElementById('topicSvgMount').innerHTML = cfg.getSVG(c, slideIdx);
      document.getElementById('cntCur').textContent = String(slideIdx + 1).padStart(2, '0');
      document.getElementById('cntTot').textContent = String(tot).padStart(2, '0');
      document.getElementById('footCount').textContent = `${String(slideIdx + 1).padStart(2, '0')} — ${String(tot).padStart(2, '0')}`;

      const pills = document.getElementById('slidePills');
      const segs = document.getElementById('segTrack');
      pills.innerHTML = '';
      segs.innerHTML = '';
      c.slides.forEach((sl, i) => {
        const b = document.createElement('button');
        b.className = 's-pill' + (i === slideIdx ? ' active' : '');
        b.textContent = sl.label;
        b.addEventListener('click', () => { slideIdx = i; renderSlide(); });
        pills.appendChild(b);

        const seg = document.createElement('div');
        seg.className = 'seg' + (i <= slideIdx ? ' done' : '');
        seg.addEventListener('click', () => { slideIdx = i; renderSlide(); });
        segs.appendChild(seg);
      });
    }

    const goPrev = () => { const len = ALL[chKey].slides.length; slideIdx = (slideIdx - 1 + len) % len; renderSlide(); };
    const goNext = () => { const len = ALL[chKey].slides.length; slideIdx = (slideIdx + 1) % len; renderSlide(); };

    document.getElementById('prevBtn').addEventListener('click', goPrev);
    document.getElementById('nextBtn').addEventListener('click', goNext);

    // Keyboard & Touch Swipe Support
    const qModal = document.getElementById('quizModal');
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && qModal.classList.contains('open')) qModal.classList.remove('open');
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    });
    let tx = null;
    window.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
    window.addEventListener('touchend', e => {
      if (tx === null) return;
      const dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 55) dx < 0 ? goNext() : goPrev();
      tx = null;
    }, { passive: true });

    // Quiz Modal
    document.getElementById('openQuizBtn').addEventListener('click', () => {
      const c = ALL[chKey];
      document.getElementById('qHead').textContent = `Ch ${c.ch} Practice Quiz`;
      const body = document.getElementById('quizBody');
      body.innerHTML = '';
      (c.quiz || []).forEach((q, qi) => {
        const box = document.createElement('div');
        box.style.marginBottom = '16px';
        box.innerHTML = `<p style="font-weight:600;margin-bottom:8px;">${qi + 1}. ${q.q}</p>`;
        q.opts.forEach((o, oi) => {
          const btn = document.createElement('button');
          btn.className = 'opt-btn';
          btn.textContent = o;
          btn.addEventListener('click', () => {
            box.querySelectorAll('.opt-btn').forEach((b, bi) => {
              b.disabled = true;
              if (bi === q.ans) b.classList.add('ok');
              else if (bi === oi) b.classList.add('bad');
            });
            const exp = document.createElement('p');
            exp.style.cssText = 'font-size:12px;color:var(--acc-2);margin-top:4px;';
            exp.textContent = q.exp;
            box.appendChild(exp);
          });
          box.appendChild(btn);
        });
        body.appendChild(box);
      });
      qModal.classList.add('open');
    });
    document.getElementById('closeQuizBtn').addEventListener('click', () => qModal.classList.remove('open'));
    qModal.addEventListener('click', e => { if (e.target === qModal) qModal.classList.remove('open'); });

    fetch(cfg.dataUrl).then(r => r.json()).then(d => { ALL = d; renderSelect(); renderChapter(); });
  };
})();
