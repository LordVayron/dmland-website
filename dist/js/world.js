(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = !document.documentElement.classList.contains('fly');

  let lenis = null;

  /* Dashboard tabs */
  const tabs = $$('.tabs button'), shot = $('#shot'), src = shot.previousElementSibling, screenEl = $('#screen');
  const names = { home: 'Home', automations: 'Automations', editor: 'Editor', analytics: 'Analytics' };
  function pick(t, focus) {
    tabs.forEach((b) => { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    screenEl.setAttribute('aria-labelledby', t.id);
    const n = t.dataset.shot;
    src.srcset = `assets/${n}-m.webp`; shot.src = `assets/${n}.webp`; shot.alt = `DMLand dashboard, ${names[n]} screen with demo data`;
    if (focus) t.focus({ preventScroll: true });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
      e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true);
    });
  });

  /* The visitor's word travels through the rest of the page */
  const word = $('#word'), setWord = () => { const w = word.value.trim() || 'GUIDE'; $$('[data-word]').forEach((e) => { e.textContent = w; }); };
  word.addEventListener('input', setWord); setWord();
  $('#say').addEventListener('submit', (e) => {
    e.preventDefault(); setWord(); word.blur();
    const s = $('#post-office'), top = s.getBoundingClientRect().top + scrollY;
    if (lenis) lenis.scrollTo(top + (s.offsetHeight - innerHeight) * .2, { duration: 2.2 }); else scrollTo({ top });
  });

  /* Copy the install prompt */
  const btn = $('#copy'), say = $('#copied');
  btn.addEventListener('click', async () => {
    const node = $('#prompt');
    try { await navigator.clipboard.writeText(node.textContent); btn.textContent = 'Copied'; say.textContent = 'Install prompt copied'; }
    catch { getSelection().selectAllChildren(node); btn.textContent = 'Selected'; say.textContent = 'Text selected, copy it with your keyboard'; }
    setTimeout(() => { btn.textContent = 'Copy'; }, 2200);
  });

  /* Idle motion rests while a scene is off screen */
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('off', !e.isIntersecting)));
  $$('.scene').forEach((s) => io.observe(s));

  if (reduce || !window.gsap) { document.documentElement.classList.remove('fly'); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  // One clock: the wheel moves a single eased scroll position, and every layer reads that same position in the same frame.
  if (window.Lenis) {
    lenis = new Lenis({ lerp: .085, wheelMultiplier: .9, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    let clock = 0; // a slow frame pauses the glide instead of turning into a jump
    gsap.ticker.add((t, dt) => lenis.raf(clock += Math.min(dt, 34)));
    gsap.ticker.lagSmoothing(0);
  }

  /* Far jumps fade through dusk: rushing past the whole page in two seconds makes people dizzy */
  const veil = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'veil' }));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'), to = a && $(a.getAttribute('href')); if (!to || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); const y = to.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(to).scrollMarginTop) || 0);
    const land = () => { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' }); ScrollTrigger.update(); history.replaceState(null, '', a.hash); to.tabIndex = -1; to.focus({ preventScroll: true }); };
    gsap.timeline().to(veil, { autoAlpha: 1, duration: .28, ease: 'power1.in' }).add(land).to(veil, { autoAlpha: 0, duration: .6, ease: 'power1.out' }, '+=.08');
  });
  const small = matchMedia('(max-width:760px)');
  const size = (s) => { const r = $('.stage', s); return [r.clientWidth, r.clientHeight]; };
  // Timelines run from "stage enters" to "stage leaves"; `act` covers only the pinned part.
  const whole = (s, x = {}) => ({ trigger: s, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true, ...x });
  const act = (s, x = {}) => ({ trigger: s, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true, ...x });

  /* Trails: a smooth curve through points given in % of the stage */
  function curve(pts, w, h) {
    const p = pts.map(([x, y]) => [x * w / 100, y * h / 100]); let d = `M${p[0]}`;
    for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; d += `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c}`; }
    return d;
  }
  const door = (w, h) => { const o = $('.office'); return [(o.offsetLeft + o.offsetWidth * .652) / w * 100, (o.offsetTop + o.offsetHeight * (.45 - .5)) / h * 100]; };
  const trails = $$('.trail').map((svg) => {
    const paths = $$('path', svg), t = { svg, paths, len: 0, at: 0,
      build() { const [w, h] = size(svg.closest('.scene')), pts = JSON.parse(small.matches ? svg.dataset.m : svg.dataset.d).map((p) => p === 'door' ? door(w, h) : p), d = curve(pts, w, h); paths.forEach((p) => p.setAttribute('d', d)); t.len = paths[0].getTotalLength(); paths.forEach((p) => { p.style.strokeDasharray = `${t.len} ${t.len}`; }); t.draw(t.at); },
      draw(v) { t.at = v; paths.forEach((p) => { p.style.strokeDashoffset = t.len * (1 - v); }); },
      point: (v) => paths[0].getPointAtLength(t.len * Math.min(1, Math.max(0, v))) };
    t.build(); return t;
  });
  ScrollTrigger.addEventListener('refreshInit', () => trails.forEach((t) => t.build()));
  const trail = (sel) => trails.find((t) => t.svg.matches(sel));
  const ride = (el, t, vars) => { const o = { v: vars.from ?? 0 }; return { o, to: { v: vars.to ?? 1, ease: vars.ease || 'none', duration: vars.duration, onUpdate() { const p = t.point(o.v); gsap.set(el, { x: p.x, y: p.y }); if (vars.draw) t.draw(o.v); } } }; };

  /* Camera: a slow drift only. No zoom: big scale changes on a full-screen picture cause motion sickness */
  $$('.scene').forEach((s) => gsap.fromTo($('.plate picture', s), { yPercent: 0 }, { yPercent: -7, ease: 'none', scrollTrigger: act(s, { end: 'bottom top' }) }));

  /* Sky */
  const sky = $('#sky');
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('#sky .ln>span', { yPercent: 38, autoAlpha: 0, duration: 1.3, stagger: .14 }, .1)
    .from('#sky .lede', { y: 18, autoAlpha: 0, duration: .9 }, .75)
    .from('#sky .pill', { y: 12, autoAlpha: 0, duration: .8 }, .9)
    .from('.glass', { y: 90, autoAlpha: 0, duration: 1.4 }, .45)
    .from('.ask', { scale: .6, autoAlpha: 0, duration: .6, transformOrigin: '100% 100%', ease: 'back.out(1.6)' }, 1.5)
    .from('.got', { scale: .6, autoAlpha: 0, duration: .6, transformOrigin: '0% 100%', ease: 'back.out(1.6)' }, 2.1);
  const st = gsap.timeline({ scrollTrigger: act(sky, { end: 'bottom top' }), defaults: { ease: 'none', duration: 1 } });
  // The front clouds wait until the app is out in the open, then close over it.
  $$('.spr', sky).forEach((e) => { const at = e.matches('.c2,.c3') ? .3 : 0; st.to(e, { y: () => innerHeight * e.dataset.y / 100, x: () => innerWidth * (e.dataset.x || 0) / 100, duration: 1 - at }, at); });
  const app = $('.app'), lift = () => Math.min(0, (innerHeight - app.offsetHeight) / 2 + innerHeight * .03 - app.offsetTop);
  st.to([app, '#sky .hero'], { y: lift, duration: .36, ease: 'sine.inOut' }, 0).to('.tilt', { rotationX: 0, duration: .36, ease: 'sine.inOut' }, 0).to('#sky .hero', { autoAlpha: 0, duration: .13 }, .06).to(app, { autoAlpha: 0, duration: .09 }, .48);

  /* Bay: balloons come in to land */
  const bay = $('#bay');
  const bt = gsap.timeline({ scrollTrigger: { trigger: bay, start: 'top 70%', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true }, defaults: { ease: 'power2.out', duration: .7 } });
  $$('.rider', bay).forEach((r, i) => bt.fromTo(r, { y: () => innerHeight * -(.6 + i * .12), x: () => innerWidth * [.1, .08, -.07][i], rotation: 3 - i * 2 }, { y: 0, x: 0, rotation: 0 }, i * .16));
  bt.to({}, { duration: .1 });
  rise('#bay .copy>*', bay);

  /* Post office: the comment goes in, the letter comes out */
  const po = $('#post-office'), inn = trail('#post-office .trail:not(.out)'), out = trail('#post-office .out');
  const inE = $('.fly-in'), outE = $('.fly-out'), dm = $('.dm'), [h1, h2] = $$('.swap span');
  gsap.set(outE, { xPercent: -50, yPercent: -50, autoAlpha: 0 });
  gsap.fromTo('.office', { y: () => innerHeight * .4 }, { y: 0, ease: 'none', scrollTrigger: { trigger: po, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true } });
  const a = ride(inE, inn, { duration: .34, draw: true, ease: 'sine.inOut' }), b = ride(outE, out, { duration: .26, draw: true, ease: 'sine.inOut' });
  inn.draw(0); out.draw(0); gsap.set(h2, { autoAlpha: 0, y: 30 });
  const under = () => { const c = $('#post-office .copy'), t = $('#post-h'); return c.offsetTop + t.getBoundingClientRect().bottom - c.getBoundingClientRect().top; };
  const slot = () => { const [w, h] = size(po); return small.matches ? { x: (w - dm.offsetWidth) / 2, y: Math.max(h * .315, under() + 18) } : { x: $('#post-office .copy').offsetLeft, y: h * .47 }; };
  gsap.set(dm, { left: 0, top: 0 });
  gsap.timeline({ scrollTrigger: act(po, { start: 'top 25%' }), defaults: { ease: 'power2.out' } })
    .to(a.o, a.to, .04)
    .fromTo(inE, { scale: 1.15 }, { scale: .28, duration: .16, ease: 'power1.in' }, .24)
    .to(inE, { autoAlpha: 0, duration: .02 }, .385)
    .to('.halo', { opacity: 1, scale: 1.25, duration: .07 }, .38)
    .fromTo('.office .iso', { scale: 1 }, { scale: 1.045, duration: .05, transformOrigin: '50% 70%' }, .38)
    .to('.office .iso', { scale: 1, duration: .06 }, .43)
    .to('.halo', { opacity: .45, scale: 1, duration: .16 }, .46)
    .to(h1, { autoAlpha: 0, y: -30, duration: .05, ease: 'power1.in' }, .42).to(h2, { autoAlpha: 1, y: 0, duration: .08 }, .46)
    .to('#post-office .body', { autoAlpha: 0, duration: .05 }, .6)
    .to('#post-office .lift', { y: () => small.matches ? 0 : innerHeight * -.15, duration: .12, ease: 'power2.inOut' }, .6)
    .set(outE, { autoAlpha: 1 }, .45)
    .to(b.o, b.to, .45)
    .fromTo(outE, { scale: .12, rotation: -30 }, { scale: 1.5, rotation: 8, duration: .26 }, .45)
    .to(outE, { autoAlpha: 0, scale: 2, duration: .05 }, .71)
    .fromTo(dm, { autoAlpha: 0, x: () => slot().x, y: () => slot().y + 60, scale: .72, rotation: -5 }, { autoAlpha: 1, x: () => slot().x, y: () => slot().y, scale: 1, rotation: 0, duration: .1, ease: 'back.out(1.3)' }, .71)
    .from('.dm .link', { autoAlpha: 0, y: 14, duration: .05 }, .8)
    .from('.dm .under', { autoAlpha: 0, duration: .05 }, .85)
    .to({}, { duration: .1 }, .9);
  rise('#post-office .place,#post-office .swap', po);

  /* Garden: emails bloom */
  const ga = $('#garden');
  gsap.fromTo('.arch', { yPercent: 6 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: ga, start: 'top 80%', end: 'bottom bottom', scrub: true } });
  const gt = gsap.timeline({ scrollTrigger: { trigger: ga, start: 'top 45%', end: 'bottom 105%', scrub: true }, defaults: { ease: 'power2.out', duration: .3 } });
  $$('.bed img').forEach((f, i) => gt.fromTo(f, { yPercent: 104, rotation: i % 2 ? 9 : -9 }, { yPercent: 0, rotation: i % 2 ? 2 : -2 }, [0, .34, .16, .22, .42, .08][i]));
  $$('.chat p').forEach((p, i) => gt.fromTo(p, { autoAlpha: 0, y: 34, scale: .94, transformOrigin: i === 1 ? '100% 100%' : '0% 100%' }, { autoAlpha: 1, y: 0, scale: 1, duration: .13 }, .12 + i * .2));
  rise('#garden .copy>*', ga);

  /* Valley: the light in the mist is the dashboard */
  const va = $('#valley'), box = $('.screen');
  gsap.timeline({ scrollTrigger: { trigger: va, start: 'top 55%', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true }, defaults: { ease: 'none' } })
    .fromTo(box, { scale: .82, rotationX: 10, y: () => innerHeight * .2, autoAlpha: 0 }, { scale: 1, rotationX: 0, y: 0, ease: 'power2.out', duration: .45 }, 0)
    .to(box, { autoAlpha: 1, duration: .1 }, 0)
    .fromTo('.front', { yPercent: 0 }, { yPercent: 52, duration: .6 }, .1)
    .fromTo(shot, { y: 0 }, { y: () => -Math.max(0, shot.offsetHeight - box.clientHeight), duration: .42, ease: 'sine.inOut' }, .52)
    .to({}, { duration: .06 });
  rise('#valley .copy>*', va);

  /* Dusk */
  gsap.to('.stars', { yPercent: -7, ease: 'none', scrollTrigger: whole('.dusk') });
  gsap.set('.up', { autoAlpha: 0, y: 26 });
  ScrollTrigger.batch('.up', { start: 'top 88%', once: true, onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: .8, ease: 'power3.out', stagger: { amount: .22, ease: 'power1.out' } }) });

  /* Night: letters keep crossing the water */
  const nt = trail('#get .trail'), sails = $$('.sail');
  gsap.set(sails, { xPercent: -50, yPercent: -50 }); nt.draw(0);
  const pr = { v: 0 };
  gsap.to(pr, { v: 1, ease: 'none', onUpdate: () => nt.draw(pr.v), scrollTrigger: { trigger: '#get', start: 'top 40%', end: 'bottom bottom', scrub: true } });
  const drift = gsap.timeline({ repeat: -1, paused: true });
  sails.forEach((e, i) => { const o = { v: 0 }; drift.to(o, { v: 1, duration: 30, ease: 'none', repeat: 1, onUpdate() { const v = (o.v + i / 3) % 1, p = nt.point(v); gsap.set(e, { x: p.x, y: p.y - 14, rotation: Math.sin(v * 22) * 6, opacity: Math.min(1, v * 9, (1 - v) * 9) * (pr.v > v ? 1 : 0) }); } }, 0); });
  ScrollTrigger.create({ trigger: '#get', start: 'top bottom', end: 'bottom top', onToggle: (s) => s.isActive ? drift.play() : drift.pause() });
  rise('#get .copy>*', $('#get'));

  function rise(sel, trigger) { gsap.from(sel, { autoAlpha: 0, y: 28, duration: .9, ease: 'power3.out', stagger: .09, scrollTrigger: { trigger, start: 'top 42%' } }); }

  /* Keyboard: never leave focus on something the scroll has faded out */
  document.addEventListener('focusin', (e) => { const s = e.target.closest('.scene'); if (!s || !e.target.matches(':focus-visible')) return; const r = s.getBoundingClientRect(); if (r.top > innerHeight * .3 || r.bottom < innerHeight * .6) scrollTo({ top: s.offsetTop + (s.id === 'valley' ? (s.offsetHeight - innerHeight) * .55 : 0), behavior: 'instant' }); });

  /* Big pictures become ready-made GPU textures right after load, one at a time.
     Otherwise the browser unpacks each one at the moment its scene appears, and the scroll hitches. */
  async function ready(img) {
    img.loading = 'eager'; await img.decode();
    const ar = img.naturalWidth / img.naturalHeight, r = Math.min(devicePixelRatio, 2), w = Math.round(Math.min(3200, Math.max(img.clientWidth, img.clientHeight * ar) * r));
    const bmp = await createImageBitmap(await (await fetch(img.currentSrc)).blob(), { resizeWidth: w, resizeHeight: Math.round(w / ar), resizeQuality: 'high' });
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); bmp.close();
    if (img.alt) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', img.alt); }
    img.after(c); requestAnimationFrame(() => requestAnimationFrame(() => { img.hidden = true; }));
  }
  const big = $$('.plate img,.office .iso img,.arch img,.front img'), rest = () => new Promise((f) => (window.requestIdleCallback || setTimeout)(f));
  // First visit only: each scene's shadows and glows are drawn once, invisibly, so the graphics card has them compiled before the visitor gets there.
  const frames = (n) => new Promise((f) => (function k() { n-- ? requestAnimationFrame(k) : f(); })());
  async function rehearse() {
    for (const s of $$('.scene .stage')) {
      const c = s.cloneNode(true); c.inert = true; c.setAttribute('aria-hidden', 'true'); c.classList.add('rehearse');
      c.querySelectorAll('.plate,.plate canvas').forEach((e) => e.remove()); [c, ...c.querySelectorAll('*')].forEach((e) => { e.removeAttribute('id'); e.style.visibility = 'visible'; if (e !== c) e.style.opacity = e.childElementCount ? .97 : .98; if (e.tagName === 'path') e.style.strokeDashoffset = 200; });
      s.parentNode.append(c); await frames(4); c.remove(); await rest();
    }
  }
  const prepare = async () => { await rehearse(); for (const p of big) { try { await ready(p); } catch { /* the plain picture stays */ } await rest(); } document.documentElement.dataset.ready = ''; };
  if (document.readyState === 'complete') prepare(); else addEventListener('load', prepare);

  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
