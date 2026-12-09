// Circle of Computing (9 Dec): one stage. The passage in the middle of the screen decides which picture is in the frame; pictures cross-fade,
// only the visible film plays, the frame pushes in slowly while its passage is read (--p). Paragraphs fade in as they arrive.
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // NO / EN (9 Dec): data-en holds the English; the Norwegian is kept from the page itself. ?lang=en opens in English.
  const tx = [...document.querySelectorAll('[data-en]')].map(e => [e, e.innerHTML, e.dataset.en]);
  const alts = [...document.querySelectorAll('[data-en-alt]')].map(e => [e, e.alt, e.dataset.enAlt]);
  const setLang = (l, push) => {
    const en = l === 'en';
    for (const [e, nb, eng] of tx) e.innerHTML = en ? eng : nb;
    for (const [e, nb, eng] of alts) e.alt = en ? eng : nb;
    document.documentElement.lang = en ? 'en' : 'nb';
    document.title = 'Circle of Computing · Mount Media';
    document.querySelectorAll('.langsw button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    document.querySelectorAll('.flow p, .flow h2').forEach(e => e.classList.add('in'));
    if (push) { const u = new URL(location.href); if (en) u.searchParams.set('lang', 'en'); else u.searchParams.delete('lang'); history.replaceState(null, '', u); }
  };
  document.querySelectorAll('.langsw button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang, true)));
  if (new URLSearchParams(location.search).get('lang') === 'en') setLang('en', false);
  const layers = new Map([...document.querySelectorAll('.layer')].map(l => [l.dataset.m, l]));
  const beats = [...document.querySelectorAll('.beat')];
  let current = null;
  const show = m => {
    if (m === current || !layers.has(m)) return; current = m;
    for (const [k, l] of layers) {
      const on = k === m, v = l.querySelector('video');
      l.classList.toggle('on', on);
      if (v) { if (on) { v.preload = 'auto'; const p = v.play(); if (p) p.catch(() => {}); } else setTimeout(() => { if (!l.classList.contains('on')) v.pause(); }, 1900); }
    }
  };
  // the passage crossing the middle of the screen chooses the picture
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(e.target.dataset.m); }), { rootMargin: '-48% 0px -48% 0px' });
    beats.forEach(b => io.observe(b));
  }
  show('tunnel');
  // paragraphs fade in
  const els = [...document.querySelectorAll('.flow p, .flow h2')];
  if (RM || !('IntersectionObserver' in window)) els.forEach(e => e.classList.add('in'));
  else {
    const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: .05 });
    els.forEach(e => ro.observe(e));
  }
  // the hero film plays only while seen
  const hv = document.querySelector('.hero-video');
  if (hv && 'IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const p = hv.play(); if (p) p.catch(() => {}); } else hv.pause(); })).observe(hv);
  if (RM) return;
  let ticking = false;
  const frame = () => {
    ticking = false; const H = innerHeight;
    if (hv) hv.style.transform = `scale(1.04) translateY(${Math.min(scrollY, H) * .12}px)`;
    const b = beats.find(x => x.dataset.m === current);
    if (b) { const r = b.getBoundingClientRect(); const p = Math.max(0, Math.min(1, (H - r.top) / (r.height + H))); layers.get(current).style.setProperty('--p', p.toFixed(3)); }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener('resize', frame);
  frame();
})();
