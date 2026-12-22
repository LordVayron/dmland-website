(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = !document.documentElement.classList.contains('fly');

  let lenis = null, goal = null;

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
    goal = null; if (lenis) lenis.scrollTo(top + (s.offsetHeight - innerHeight) * .12, { duration: 2.4 }); else scrollTo({ top });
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
    // The wheel only sets a destination. The page travels there like a weight on a soft spring, so speed
    // builds up and dies down gradually. Plain easing starts every wheel notch at full speed, which reads as small tugs.
    const pull = 7; let pos = 0, vel = 0, put = 0, clock = 0;
    lenis = new Lenis({ lerp: .085, wheelMultiplier: .95, autoRaf: false, virtualScroll({ deltaX, deltaY, event: e }) {
      if (e.type !== 'wheel' || e.ctrlKey || e.shiftKey || Math.abs(deltaX) > Math.abs(deltaY)) return true;
      e.preventDefault(); if (goal === null) { goal = pos = put = scrollY; vel = 0; }
      goal = Math.min(lenis.limit, Math.max(0, goal + deltaY)); return false;
    } });
    lenis.on('scroll', ScrollTrigger.update);
    const glide = (s) => {
      if (goal === null) return;
      if (Math.abs(scrollY - put) > 3) { goal = null; return; } // keyboard, scrollbar or touch took over
      const d = pos - goal, c = vel + pull * d, k = Math.exp(-pull * s);
      pos = goal + (d + c * s) * k; vel = (vel - pull * c * s) * k; put = pos;
      const done = Math.abs(pos - goal) < .4 && Math.abs(vel) < 5; if (done) put = pos = goal;
      lenis.scrollTo(pos, { immediate: true, force: true }); if (done) goal = null;
    };
    // A slow frame pauses the glide instead of turning into a jump.
    gsap.ticker.add((t, dt) => { const s = Math.min(dt, 34); glide(s / 1000); lenis.raf(clock += s); });
    gsap.ticker.lagSmoothing(0);
  }

  /* Far jumps fade through dusk: rushing past the whole page in two seconds makes people dizzy */
  const veil = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'veil' }));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'), to = a && $(a.getAttribute('href')); if (!to || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); const y = to.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(to).scrollMarginTop) || 0);
    const land = () => { goal = null; if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' }); ScrollTrigger.update(); history.replaceState(null, '', a.hash); to.tabIndex = -1; to.focus({ preventScroll: true }); };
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
  const dm = $('.dm'), under = () => { const c = $('#post-office .copy'), t = $('#post-h'); return c.offsetTop + t.getBoundingClientRect().bottom - c.getBoundingClientRect().top; };
  const slot = () => { const [w, h] = size($('#post-office')); return small.matches ? { x: (w - dm.offsetWidth) / 2, y: Math.max(h * .315, under() + 18) } : { x: $('#post-office .copy').offsetLeft, y: h * .47 }; };
  const spot = (fx, fy) => (w, h) => { const o = $('.office'); return [(o.offsetLeft + o.offsetWidth * fx) / w * 100, (o.offsetTop + o.offsetHeight * fy) / h * 100]; };
  const places = { door: spot(.63, .46), chimney: spot(.68, .1), card: (w, h) => { const s = slot(); return [(s.x + dm.offsetWidth / 2) / w * 100, (s.y + dm.offsetHeight * .5) / h * 100]; } };
  const trails = $$('.trail').map((svg) => {
    const paths = $$('path', svg), comet = svg.matches('.comet'), t = { svg, paths, len: 0, at: 0,
      build() { const [w, h] = size(svg.closest('.scene')), pts = JSON.parse(small.matches ? svg.dataset.m : svg.dataset.d).map((p) => places[p] ? places[p](w, h) : p), d = curve(pts, w, h); paths.forEach((p) => p.setAttribute('d', d)); t.len = paths[0].getTotalLength(); if (!comet) paths.forEach((p) => { p.style.strokeDasharray = `${t.len} ${t.len}`; }); t.draw(t.at); },
      // A comet keeps only a short glowing tail, and the tail is drawn in as it arrives.
      draw(v) { t.at = v; if (comet) return paths.forEach((p, i) => { const tail = [.3, .2, .11][i] * Math.min(1, v * 5, (1 - v) * 5), a = Math.max(0, v - tail) * t.len; p.style.visibility = tail > .002 ? 'inherit' : 'hidden'; p.style.strokeDasharray = `0 ${a} ${v * t.len - a} ${t.len * 2}`; }); paths.forEach((p) => { p.style.strokeDashoffset = t.len * (1 - v); }); },
      point: (v) => paths[0].getPointAtLength(t.len * Math.min(1, Math.max(0, v))) };
    t.build(); return t;
  });
  ScrollTrigger.addEventListener('refreshInit', () => trails.forEach((t) => t.build()));
  const trail = (sel) => trails.find((t) => t.svg.matches(sel));
  const ride = (el, t, vars) => { const o = { v: vars.from ?? 0 }; return { o, to: { v: vars.to ?? 1, ease: vars.ease || 'none', duration: vars.duration, onUpdate() { const p = t.point(o.v); gsap.set(el, { x: p.x, y: p.y }); if (vars.draw) t.draw(o.v); vars.move?.(o.v, p); } } }; };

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
  const inE = $('.fly-in'), outE = $('.fly-out'), env = $('.env'), puff = $('.puff'), glints = $$('.glints i'), [h1, h2] = $$('.swap span');
  gsap.set(outE, { xPercent: -50, yPercent: -50, autoAlpha: 0 });
  gsap.fromTo('.office', { y: () => innerHeight * .4 }, { y: 0, ease: 'none', scrollTrigger: { trigger: po, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true } });
  // Sparks fall a little behind the traveller and go out one by one.
  const sparkle = (t) => (v) => glints.forEach((g, i) => { const at = v - .025 - i * .026, p = t.point(at), on = at > 0 && v < .995 ? Math.min(1, (1 - v) * 7) : 0; gsap.set(g, { x: p.x + Math.sin(i * 2.4 + v * 9) * (8 + i * 3), y: p.y + Math.cos(i * 1.9 + v * 7) * (8 + i * 3) + i * 3, scale: (1.15 - i * .11) * (.7 + .3 * Math.sin(v * 60 + i * 2)), opacity: on * (1 - i * .1) }); });
  const glow = [sparkle(inn), sparkle(out)];
  const a = ride(inE, inn, { duration: .31, draw: true, ease: 'sine.inOut', move: glow[0] });
  const b = ride(outE, out, { duration: .33, draw: true, ease: 'sine.inOut', move(v, p) {
    glow[1](v); const q = out.point(v - .012), n = out.point(v + .012), d = Math.hypot(n.x - q.x, n.y - q.y) || 1, calm = Math.min(1, (1 - v) * 5);
    gsap.set(env, { rotation: ((n.y - q.y) / d * -17 + 4) * calm, rotationY: Math.sin(v * 15) * 24 * calm }); // leans into the curve, flutters, then settles
  } });
  inn.draw(0); out.draw(0); gsap.set(h2, { autoAlpha: 0, y: 30 });
  gsap.set(env, { transformPerspective: 800 }); gsap.set('.lid-up', { transformOrigin: '50% 100%', scaleY: 0 }); gsap.set('.lid', { transformOrigin: '50% 0%' });
  gsap.set(dm, { left: 0, top: 0 });
  const vent = () => { const [w, h] = size(po), [x, y] = places.chimney(w, h); return { x: x * w / 100, y: y * h / 100 }; };
  gsap.timeline({ scrollTrigger: act(po, { start: 'top 25%' }), defaults: { ease: 'power2.out' } })
    // The comment glides in and up the garden path
    .to(a.o, a.to, .03)
    .fromTo(inE, { scale: 1.15 }, { scale: .8, duration: .2, ease: 'sine.inOut' }, .06)
    .to(inE, { scale: .14, duration: .075, ease: 'power1.in' }, .265)
    .to(inE, { autoAlpha: 0, duration: .012 }, .33)
    // The house takes it: light swells, the island dips, the chimney puffs
    .to('.halo', { opacity: 1, scale: 1.25, duration: .06 }, .325)
    .to('.office .iso', { y: 9, scaleY: .985, transformOrigin: '50% 80%', duration: .035, ease: 'sine.out' }, .33)
    .to('.office .iso', { y: 0, scaleY: 1, duration: .07, ease: 'sine.inOut' }, .365)
    .to('.halo', { opacity: .45, scale: 1, duration: .16 }, .4)
    .to(h1, { autoAlpha: 0, y: -30, duration: .045, ease: 'power1.in' }, .36).to(h2, { autoAlpha: 1, y: 0, duration: .07 }, .4)
    .fromTo(puff, { x: () => vent().x, y: () => vent().y + 14, scale: .15 }, { x: () => vent().x, y: () => vent().y - 26, scale: 1.25, duration: .1 }, .385)
    .to(puff, { opacity: 1, duration: .025 }, .385).to(puff, { opacity: 0, duration: .07, ease: 'none' }, .415)
    // The letter leaves through the chimney, loops once and glides down
    .set(outE, { autoAlpha: 1 }, .4)
    .to(b.o, b.to, .4)
    .fromTo(outE, { scale: .1 }, { scale: .72, duration: .1 }, .4)
    .to(outE, { scale: 1.12, duration: .19, ease: 'sine.inOut' }, .54)
    .to('#post-office .body', { autoAlpha: 0, duration: .05 }, .5)
    .to('#post-office .lift', { y: () => small.matches ? 0 : innerHeight * -.15, duration: .13, ease: 'sine.inOut' }, .5)
    // It opens, and the DM comes out of it
    .to('.lid', { scaleY: .001, duration: .028, ease: 'power1.in' }, .735)
    .to('.lid-up', { scaleY: 1, duration: .035 }, .763)
    .to('.letter', { y: -50, duration: .05 }, .775)
    .fromTo(dm, { autoAlpha: 0 }, { autoAlpha: 1, duration: .022, ease: 'none' }, .805)
    .fromTo(dm, { x: () => slot().x, y: () => slot().y - 46, scale: .46 }, { x: () => slot().x, y: () => slot().y, scale: 1, duration: .075, ease: 'power3.out' }, .805)
    .to(env, { x: () => dm.offsetWidth * (small.matches ? .3 : .47), y: () => dm.offsetHeight * .44, rotation: 11, scale: .84, duration: .08, ease: 'power2.inOut' }, .81)
    .to('.letter', { y: -20, duration: .05 }, .82)
    .from('.dm .link', { autoAlpha: 0, y: 14, duration: .035 }, .87)
    .from('.dm .under', { autoAlpha: 0, duration: .035 }, .9)
    .to({}, { duration: .06 }, .94);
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
  const helper = window.Worker && window.OffscreenCanvas ? new Worker('js/pictures.js') : null, waiting = new Map(); let ticket = 0;
  if (helper) { helper.onmessage = ({ data }) => { waiting.get(data.id)?.(data.bmp); waiting.delete(data.id); }; helper.onerror = () => { waiting.forEach((f) => f()); waiting.clear(); }; }
  const unpack = (url, w, h) => new Promise((f) => { if (!helper) return f(); waiting.set(++ticket, f); helper.postMessage({ id: ticket, url, w, h }); });
  async function ready(img) {
    img.loading = 'eager'; await img.decode();
    const ar = img.naturalWidth / img.naturalHeight, r = Math.min(devicePixelRatio, 2), w = Math.round(Math.min(3200, Math.max(img.clientWidth, img.clientHeight * ar) * r));
    const bmp = await unpack(img.currentSrc, w, Math.round(w / ar)); if (!bmp) return;
    // The bitmap is handed over, not redrawn: copying a picture this size stalls the page for 60 ms.
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('bitmaprenderer').transferFromImageBitmap(bmp);
    if (img.alt) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', img.alt); }
    img.after(c); requestAnimationFrame(() => requestAnimationFrame(() => { img.hidden = true; }));
  }
  const big = $$('.plate img,.office .iso img,.arch img,.front img'), rest = () => new Promise((f) => (window.requestIdleCallback || setTimeout)(f));
  // First visit only: each scene's shadows and glows are drawn once, invisibly, so the graphics card has them compiled before the visitor gets there.
  const frames = (n) => new Promise((f) => (function k() { n-- ? requestAnimationFrame(k) : f(); })());
  async function rehearse() {
    for (const s of $$('.scene .stage')) {
      await still();
      const c = s.cloneNode(true); c.inert = true; c.setAttribute('aria-hidden', 'true'); c.classList.add('rehearse');
      c.querySelectorAll('.plate,.plate canvas').forEach((e) => e.remove()); [c, ...c.querySelectorAll('*')].forEach((e) => { e.removeAttribute('id'); e.style.visibility = 'visible'; if (e !== c) e.style.opacity = e.childElementCount ? .97 : .98; if (e.tagName === 'path') e.style.strokeDashoffset = 200; });
      s.parentNode.append(c); await frames(4); c.remove(); await rest();
    }
  }
  let moved = 0; addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
  const still = async () => { while (performance.now() - moved < 500) await new Promise((f) => setTimeout(f, 120)); };
  const prepare = async () => { for (const p of big) { try { await ready(p); } catch { /* the plain picture stays */ } await rest(); } await rehearse(); document.documentElement.dataset.ready = ''; };
  if (document.readyState === 'complete') prepare(); else addEventListener('load', prepare);

  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
