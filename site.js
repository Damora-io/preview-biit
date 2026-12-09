/* BIIT site: the page's own motion (the film itself is film-engine.js).
   The film runs behind the whole page; here: icons, underlines and outlines drawn on view, the header, the form.
   All our own code (stroke-dashoffset + clip-path), no plug-ins. Reduced motion: everything shows drawn. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // header: clear over the hero, paper once the hero lets go
  const top = $('.top');
  if (top && $('[data-film]')) {
    let heroEnd = (window.ScrollFilm && window.ScrollFilm.heroEnd) || innerHeight;
    const ui = () => top.classList.toggle('solid', scrollY > heroEnd - 40);
    addEventListener('scrollfilm', (e) => { heroEnd = e.detail.heroEnd; ui(); });
    addEventListener('scroll', ui, { passive: true }); ui();
  }

  // outlines (price card, form): size the rect to its box
  const sizeOutlines = () => $$('[data-outline] > svg.outline').forEach((svg) => {
    const r = svg.getBoundingClientRect(), rect = $('rect', svg);
    svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    rect.setAttribute('width', Math.max(0, r.width - 2)); rect.setAttribute('height', Math.max(0, r.height - 2));
  });
  sizeOutlines(); addEventListener('resize', sizeOutlines);

  // reveals and drawn lines: on view
  const reveal = $$('.reveal'), draws = $$('.draw');
  if (reduce || !('IntersectionObserver' in window)) { reveal.forEach((e) => e.classList.add('in')); draws.forEach((e) => e.classList.add('on')); }
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      if (e.target.classList.contains('reveal')) { e.target.classList.add('in'); e.target.querySelectorAll('.draw').forEach((d) => d.classList.add('on')); }
      else e.target.classList.add('on');
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    reveal.forEach((e) => io.observe(e));
    draws.filter((d) => !d.classList.contains('strike')).forEach((e) => io.observe(e));
    // the strikes cross out the pain points once the answer comes into view
    const ans = $('.answer'), strikes = $$('.pains .strike');
    if (ans) {
      const io2 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { strikes.forEach((s) => s.classList.add('on')); io2.disconnect(); } }), { threshold: 0.3 });
      io2.observe(ans);
    }
  }

  addEventListener('load', sizeOutlines);

  // register interest. ENDPOINT = The Commons' Supabase REST insert into biit_interest (biit-tools/README-sql.md).
  // Until it is set the form logs and shows the success state. Every submission is also kept on the device and
  // retried, so nothing a mom types is ever lost (references/rules/no-data-lost.md).
  const ENDPOINT = '';          // e.g. 'https://<project>.supabase.co/rest/v1/biit_interest'
  const ANON_KEY = '';          // The Commons' publishable anon key (insert-only RLS)
  const form = $('[data-biit-form]');
  const QKEY = 'biit-pending';
  const send = async (row) => {
    if (!ENDPOINT) { console.log('[BIIT] interest kept on device until the endpoint is set:', row); return false; }
    const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, Prefer: 'return=minimal' }, body: JSON.stringify(row) });
    return res.ok;
  };
  const flush = async () => {
    let q = []; try { q = JSON.parse(localStorage.getItem(QKEY) || '[]'); } catch (e) {}
    const left = [];
    for (const row of q) { try { if (!(await send(row))) left.push(row); } catch (e) { left.push(row); } }
    try { localStorage.setItem(QKEY, JSON.stringify(left)); } catch (e) {}
  };
  if (form) {
    flush();
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const err = $('.err', form);
      if (!form.checkValidity()) { err.textContent = 'Please fill in every field and tick the exercise box.'; const bad = $(':invalid', form); if (bad) bad.focus(); return; }
      err.textContent = '';
      const f = new FormData(form);
      const row = {
        name: f.get('name').trim(), email: f.get('email').trim(), phone: f.get('phone').trim(),
        baby_age_months: Number(f.get('baby_age_months')), heard_from: f.get('heard_from'),
        cleared_for_exercise: f.get('cleared') === 'on', photo_ok: f.get('photo_ok') === 'on',
        source: location.hostname || 'local', page: location.pathname
      };
      const btn = $('button[type=submit]', form); btn.disabled = true;
      let ok = false;
      try { ok = await send(row); } catch (e) { ok = false; }
      if (!ok) { try { const q = JSON.parse(localStorage.getItem(QKEY) || '[]'); q.push(row); localStorage.setItem(QKEY, JSON.stringify(q)); } catch (e) {} }
      form.classList.add('sent'); const done = $('.done', form); if (done) done.focus();
      btn.disabled = false;
    });
  }
})();
