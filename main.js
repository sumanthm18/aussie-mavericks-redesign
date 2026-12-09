/* Aussie Mavericks, redesign concept: behaviour for every page.
   Libraries: GSAP + ScrollTrigger + SplitText (greensock/GSAP), Lenis (darkroomengineering/lenis).
   Each feature runs only if its section is on the page. Without JS, or with reduced
   motion, the finished page shows. */

(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';
  const isHome = !!$('.hero');
  if (!reduce && hasGsap && isHome) root.classList.add('motion');
  const EMAIL = 'aussiemavericks.official@gmail.com';

  /* ---------- header ---------- */
  const bar = $('#bar');
  const onScroll = () => bar.classList.toggle('is-solid', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- menu ---------- */
  const menu = $('#menu'), nav = $('#nav');
  const setMenu = open => {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false); });

  /* ---------- ticker ---------- */
  const track = $('.ticker-track');
  if (track) {
    const n = track.children.length;
    track.innerHTML += track.innerHTML;
    [...track.children].slice(n).forEach(el => el.setAttribute('aria-hidden', 'true'));
  }

  /* ---------- split-flap countdown ---------- */
  const cd = $('#countdown');
  if (cd) {
    const target = new Date(cd.dataset.target).getTime();
    const units = {};
    $$('.flap-digits', cd).forEach(el => (units[el.dataset.unit] = el));
    const makeDigit = () => {
      const d = document.createElement('span');
      d.className = 'digit';
      d.innerHTML =
        '<span class="half top"><b>0</b></span><span class="half bottom"><b>0</b></span>' +
        '<span class="half top flip-top"><b>0</b></span><span class="half bottom flip-bottom"><b>0</b></span>';
      d.dataset.v = '0';
      d.querySelector('.flip-bottom').addEventListener('animationend', () => {
        d.querySelector('.bottom:not(.flip-bottom) b').textContent = d.dataset.v;
        d.classList.remove('go');
      });
      return d;
    };
    const setDigit = (d, v, animate) => {
      const old = d.dataset.v;
      if (old === v) return;
      d.dataset.v = v;
      const [top, bottom, fTop, fBottom] = d.querySelectorAll('.half b');
      if (!animate) { top.textContent = bottom.textContent = fTop.textContent = fBottom.textContent = v; return; }
      top.textContent = v; bottom.textContent = old; fTop.textContent = old; fBottom.textContent = v;
      d.classList.remove('go'); void d.offsetWidth; d.classList.add('go');
    };
    const setUnit = (key, value, animate) => {
      const el = units[key];
      const str = String(value).padStart(2, '0');
      while (el.children.length < str.length) el.appendChild(makeDigit());
      while (el.children.length > str.length) el.lastChild.remove();
      [...str].forEach((ch, i) => setDigit(el.children[i], ch, animate));
    };
    const cdText = $('#cd-text');
    let first = true;
    const tick = () => {
      let ms = Math.max(0, target - Date.now());
      const d = Math.floor(ms / 864e5); ms -= d * 864e5;
      const h = Math.floor(ms / 36e5); ms -= h * 36e5;
      const m = Math.floor(ms / 6e4); ms -= m * 6e4;
      const s = Math.floor(ms / 1e3);
      const animate = !reduce && !first;
      setUnit('d', d, animate); setUnit('h', h, animate); setUnit('m', m, animate); setUnit('s', s, animate);
      if (cdText) cdText.textContent = `${d} days, ${h} hours and ${m} minutes to first serve`;
      first = false;
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- sports index: photo follows the cursor ---------- */
  const float = $('#ixFloat');
  if (float) {
    const floatImg = $('img', float);
    let fx = 0, fy = 0, tx = 0, ty = 0, raf = 0;
    const follow = () => {
      fx += (tx - fx) * 0.18; fy += (ty - fy) * 0.18;
      float.style.transform = `translate(${fx}px, ${fy}px) translate(-50%, -50%) rotate(${(tx - fx) * 0.03}deg)`;
      raf = Math.abs(tx - fx) + Math.abs(ty - fy) > 0.3 ? requestAnimationFrame(follow) : 0;
    };
    $$('.index a').forEach(a => {
      a.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' || !a.dataset.img) return;
        floatImg.src = a.dataset.img;
        if (!float.classList.contains('on')) { fx = tx = e.clientX; fy = ty = e.clientY; }
        float.classList.add('on');
      });
      a.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(follow); });
      a.addEventListener('pointerleave', () => float.classList.remove('on'));
    });
  }

  /* ---------- contact forms: save to the club's Google Sheet ----------
     Each enquiry is posted to a Google Apps Script web app that adds a row to the
     "Aussie Mavericks website enquiries" sheet (tools/enquiries.gs). Until that web
     app's URL is set below, the form falls back to opening the visitor's email app. */
  const FORM_ENDPOINT = 'https://script.google.com/a/macros/devstrum.com/s/AKfycbz7DkK8lbWpisMbY_u_0ZjqOps3tx2UtgOJVsMrnYWZniHOJrXGUppftC1nSpwMjZH1PA/exec';
  $$('.js-mail-form').forEach(form => {
    const note = $('.form-note', form);
    const btn = $('button[type="submit"]', form);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const name = form.elements.name, email = form.elements.email;
      const nameOk = !!name.value.trim(), emailOk = !!email.value && email.validity.valid;
      name.setAttribute('aria-invalid', String(!nameOk));
      email.setAttribute('aria-invalid', String(!emailOk));
      if (!nameOk) { note.className = 'form-note err'; note.textContent = 'Add your name so the Mavericks know who to reply to.'; name.focus(); return; }
      if (!emailOk) { note.className = 'form-note err'; note.textContent = 'That email doesn’t look complete. Check it and send again.'; email.focus(); return; }
      const as = (form.elements.as && form.elements.as.value) || 'Visitor';
      const msg = (form.elements.msg && form.elements.msg.value.trim()) || '';
      if (form.elements.company && form.elements.company.value) return; // spam trap
      if (FORM_ENDPOINT) {
        btn.disabled = true; note.className = 'form-note'; note.textContent = 'Sending…';
        try {
          const data = new URLSearchParams({ as, name: name.value.trim(), email: email.value.trim(), msg, page: location.pathname });
          await fetch(FORM_ENDPOINT, { method: 'POST', mode: 'no-cors', body: data });
          form.reset();
          note.className = 'form-note';
          note.textContent = 'Thanks! Your message is with the Mavericks team. We’ll reply by email.';
        } catch (err) {
          note.className = 'form-note err';
          note.innerHTML = `That didn’t send. Please email us at <a href="mailto:${EMAIL}">${EMAIL}</a>.`;
        }
        btn.disabled = false;
        return;
      }
      const subject = `${as} enquiry from ${name.value.trim()}`;
      const body = `Name: ${name.value.trim()}\nEmail: ${email.value.trim()}\nGetting in touch as: ${as}\n\n${msg}`;
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      note.className = 'form-note';
      note.innerHTML = `Your email app should open with the message ready to send. If it doesn’t, write to <a href="mailto:${EMAIL}">${EMAIL}</a>.`;
    });
  });

  /* ---------- gallery: filters + lightbox ---------- */
  const masonry = $('.masonry');
  if (masonry) {
    const items = $$('li', masonry);
    const empty = $('.gallery-empty');
    $$('.filters button').forEach(btn => btn.addEventListener('click', () => {
      $$('.filters button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      const f = btn.dataset.filter;
      let shown = 0;
      items.forEach(li => {
        const on = f === 'all' || li.dataset.cat.split(' ').includes(f);
        li.hidden = !on; if (on) shown++;
      });
      empty.hidden = shown > 0;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }));
    const lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('.lb-cap', lb);
    let idx = 0;
    const visible = () => items.filter(li => !li.hidden);
    const show = i => {
      const list = visible();
      idx = (i + list.length) % list.length;
      const img = $('img', list[idx]);
      lbImg.src = img.src; lbImg.alt = img.alt; lbCap.textContent = img.alt;
    };
    items.forEach(li => $('button', li).addEventListener('click', () => { show(visible().indexOf(li)); lb.showModal(); }));
    $('.lb-close', lb).addEventListener('click', () => lb.close());
    $('.lb-prev', lb).addEventListener('click', () => show(idx - 1));
    $('.lb-next', lb).addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* ---------- manifesto words ---------- */
  const fill = $('#fill');
  let words = [];
  if (fill) {
    fill.innerHTML = fill.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    words = $$('.w', fill);
  }
  const road = $$('.road li');

  if (reduce || !hasGsap) {
    words.forEach(w => w.classList.add('on'));
    road.forEach(li => li.classList.add('lit'));
    return;
  }

  /* ================= motion ================= */
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);

  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = $(id);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: -60, duration: 1.4 });
    }));
    if (location.hash && $(location.hash)) setTimeout(() => lenis.scrollTo($(location.hash), { offset: -60, immediate: true }), 50);
    new MutationObserver(() => (document.body.style.overflow === 'hidden' ? lenis.stop() : lenis.start()))
      .observe(document.body, { attributes: true, attributeFilter: ['style'] });
  }

  /* --- home: the floodlights come on (the one authored moment) --- */
  if (isHome) {
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
    let titleChars = $$('.hero-title .line');
    if (window.SplitText) titleChars = new SplitText('.hero-title .line', { type: 'words,chars', mask: 'chars', wordsClass: 'word' }).chars;
    intro
      .to('.hero-media', { clipPath: 'inset(0% 0 0% 0)', duration: 1.5, ease: 'expo.inOut' })
      .to('.hero-img', { scale: 1, duration: 2.2 }, 0.2)
      .from(titleChars, { yPercent: 110, duration: 1.1, stagger: 0.025 }, 0.85)
      .to('.hero-kicker', { opacity: 1, duration: 0.8 }, 1.1)
      .fromTo('.hero-lede, .hero-actions', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08 }, 1.35)
      .fromTo('.hero .ticket', { opacity: 0, y: 40, rotate: 2.5 }, { opacity: 1, y: 0, rotate: 0, duration: 1.1 }, 1.45)
      .to('.bar', { opacity: 1, duration: 0.8 }, 1.6);
    gsap.to('.hero-img', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* --- sub-page heroes: gentle settle + drift --- */
  if ($('.phero-img')) {
    gsap.fromTo('.phero-img', { scale: 1.08 }, { scale: 1, duration: 1.8, ease: 'expo.out' });
    gsap.to('.phero-img', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.phero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  if (fill) ScrollTrigger.create({
    trigger: fill, start: 'top 78%', end: 'bottom 45%', scrub: true,
    onUpdate: self => { const n = Math.round(self.progress * words.length); words.forEach((w, i) => w.classList.toggle('on', i < n)); }
  });

  road.forEach(li => ScrollTrigger.create({
    trigger: li, start: 'top 72%',
    onEnter: () => li.classList.add('lit'),
    onLeaveBack: () => li.classList.remove('lit')
  }));

  if ($('.champ-year')) gsap.to('.champ-year', {
    color: 'rgba(214,180,106,1)', ease: 'none',
    scrollTrigger: { trigger: '.champ-year', start: 'top 70%', end: 'top 25%', scrub: true }
  });

  // the final's scorecard: total counts up once, rows land in order
  $$('.scorecard').forEach(card => {
    const score = $('.sc-score', card);
    const [a, b] = score.textContent.split('–').map(Number);
    const o = { a: 0, b: 0 };
    ScrollTrigger.create({
      trigger: card, start: 'top 75%', once: true,
      onEnter: () => {
        gsap.to(o, { a, b, duration: 1.4, ease: 'power3.out', onUpdate: () => { score.innerHTML = `${Math.round(o.a)}<i>–</i>${Math.round(o.b)}`; } });
        gsap.from($$('.sc-rows li', card), { opacity: 0, x: -16, duration: 0.6, stagger: 0.12, ease: 'power3.out', delay: 0.2 });
      }
    });
  });

  $$('.wide img, .moment img').forEach(img => gsap.fromTo(img, { scale: 1.1 }, {
    scale: 1, ease: 'none',
    scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
  }));

  const strip = $('.padel .strip');
  if (strip) ScrollTrigger.matchMedia({
    '(min-width: 861px)': () => {
      const st = ScrollTrigger.create({
        trigger: strip, start: 'top 85%', end: 'bottom 15%', scrub: 0.6,
        onUpdate: self => { strip.scrollLeft = self.progress * (strip.scrollWidth - strip.clientWidth); }
      });
      return () => st.kill();
    }
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
