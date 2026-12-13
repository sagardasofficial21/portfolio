(function () {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const isTouch = window.matchMedia('(hover: none)').matches || window.innerWidth < 900;

  /* ---------------------------------------------------------------
     1. PRELOADER
     --------------------------------------------------------------- */
  const preloader = $('#preloader');
  const preCount  = $('#preCount');
  const hero      = $('#hero');
  const DURATION  = 1900;
  const startTime = performance.now();
  let finished    = false;

  function tickPreloader(now) {
    const t = clamp((now - startTime) / DURATION, 0, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    if (preCount) preCount.textContent = String(Math.round(eased * 100)).padStart(2, '0');
    if (t < 1) requestAnimationFrame(tickPreloader);
    else finishLoading();
  }

  function finishLoading() {
    if (finished) return;
    finished = true;

    document.body.classList.remove('is-loading');
    if (preloader) preloader.classList.add('done');
    if (hero) hero.classList.add('is-ready');

    setTimeout(() => {
      $$('#hero [data-reveal]').forEach(el => el.classList.add('in'));
    }, 320);

    setTimeout(() => { if (preloader) preloader.remove(); }, 1400);
    setTimeout(measure, 400);
  }

  requestAnimationFrame(tickPreloader);

  // Safety net
  setTimeout(() => {
    if (!finished) finishLoading();
    $$('[data-reveal], .reveal-img, .lines, .split-words')
      .forEach(el => el.classList.add('in'));
  }, 5200);

  /* ---------------------------------------------------------------
     2. WORD SPLITTING
     --------------------------------------------------------------- */
  function splitWords(el) {
    const raw = el.textContent.trim().replace(/\s+/g, ' ');
    const words = raw.split(' ');
    el.textContent = '';
    words.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'wd';
      span.textContent = word;
      span.style.setProperty('--d', (i * 0.022) + 's');
      el.appendChild(span);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.classList.add('split-words');
  }
  $$('.split-words').forEach(splitWords);

  /* ---------------------------------------------------------------
     3. SCROLL REVEAL
     --------------------------------------------------------------- */
  const revealTargets = $$('[data-reveal], .reveal-img, .lines, .split-words');

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    revealTargets.forEach(el => {
      if (el.closest('#hero')) return;
      io.observe(el);
    });
  } else {
    revealTargets.forEach(el => el.classList.add('in'));
  }

  /* ---------------------------------------------------------------
     4. CUSTOM CURSOR
     --------------------------------------------------------------- */
  const dot  = $('#cursorDot');
  const ring = $('#cursorRing');

  if (!isTouch && dot && ring) {
    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let dx = mx, dy = my;
    let rx = mx, ry = my;

    window.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
    }, { passive: true });

    (function loop() {
      dx += (mx - dx) * 0.35; dy += (my - dy) * 0.35;
      rx += (mx - rx) * 0.14; ry += (my - ry) * 0.14;
      dot.style.transform  = `translate3d(${dx}px, ${dy}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    })();

    const hoverables = 'a, button, .project-media, .craft-card, .gallery figure, .reel-wrap';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverables)) ring.classList.add('is-hover');
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverables)) ring.classList.remove('is-hover');
    });
    document.addEventListener('mouseleave', () => {
      dot.style.opacity = ring.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
      dot.style.opacity = ring.style.opacity = '1';
    });
  }

  /* ---------------------------------------------------------------
     5. MAGNETIC ELEMENTS
     --------------------------------------------------------------- */
  if (!isTouch) {
    $$('.magnet').forEach(el => {
      const inner = el.querySelector('span') || el;
      const strength = 0.32;

      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * strength;
        const y = (e.clientY - r.top - r.height / 2) * strength;
        el.style.transform = `translate3d(${x * 0.5}px, ${y * 0.5}px, 0)`;
        inner.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });

      el.addEventListener('mouseleave', () => {
        el.style.transition = 'transform .7s cubic-bezier(.19,1,.22,1)';
        inner.style.transition = 'transform .7s cubic-bezier(.19,1,.22,1)';
        el.style.transform = 'translate3d(0,0,0)';
        inner.style.transform = 'translate3d(0,0,0)';
        setTimeout(() => {
          el.style.transition = ''; inner.style.transition = '';
        }, 700);
      });
    });
  }

  /* ---------------------------------------------------------------
     6. NAV + PROGRESS
     --------------------------------------------------------------- */
  const nav = $('#nav');
  const progressBar = $('#scrollProgress');

  function onScrollUI() {
    const y = window.scrollY;
    if (nav) nav.classList.toggle('scrolled', y > 60);
    if (progressBar) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
  }

  /* ---------------------------------------------------------------
     7. PARALLAX
     --------------------------------------------------------------- */
  const parallaxEls = $$('[data-parallax]');

  function updateParallax() {
    if (isTouch) return;
    const vh = window.innerHeight;

    parallaxEls.forEach(el => {
      const holder = el.parentElement;
      if (!holder) return;
      const rect = holder.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > vh + 200) return;

      const speed  = parseFloat(el.dataset.parallax) || 0.12;
      const offset = (rect.top + rect.height / 2 - vh / 2) * speed;
      el.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
    });
  }

  /* ---------------------------------------------------------------
     8. HORIZONTAL CRAFT
     --------------------------------------------------------------- */
  const craftSection = $('.craft');
  const craftTrack   = $('#craftTrack');
  let craftMax = 0;

  function measureCraft() {
    if (!craftSection || !craftTrack) return;

    if (window.innerWidth <= 900) {
      craftSection.style.height = 'auto';
      craftTrack.style.transform = '';
      craftMax = 0;
      return;
    }

    craftTrack.style.transform = 'translate3d(0,0,0)';
    const trackWidth = craftTrack.scrollWidth;
    craftMax = Math.max(0, trackWidth - window.innerWidth);
    craftSection.style.height = (craftMax + window.innerHeight) + 'px';
  }

  function updateCraft() {
    if (!craftSection || !craftTrack || craftMax <= 0) return;

    const rect = craftSection.getBoundingClientRect();
    const total = craftSection.offsetHeight - window.innerHeight;
    const progress = clamp(-rect.top / total, 0, 1);
    craftTrack.style.transform = `translate3d(${(-progress * craftMax).toFixed(2)}px, 0, 0)`;
  }

  /* ---------------------------------------------------------------
     9. SCROLL LOOP
     --------------------------------------------------------------- */
  let rafQueued = false;

  function onScroll() {
    if (rafQueued) return;
    rafQueued = true;
    requestAnimationFrame(() => {
      onScrollUI();
      updateParallax();
      updateCraft();
      rafQueued = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------------------------------------------------------------
     10. MEASURE / RESIZE
     --------------------------------------------------------------- */
  let resizeTimer;
  function measure() {
    measureCraft();
    updateParallax();
    updateCraft();
    onScrollUI();
  }

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measure, 160);
  });
  window.addEventListener('load', measure);

  /* ---------------------------------------------------------------
     11. MOBILE MENU
     --------------------------------------------------------------- */
  const menuToggle = $('#menuToggle');

  function closeMenu() {
    document.body.classList.remove('menu-open');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
  }

  $$('#menu a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  /* ---------------------------------------------------------------
     12. SHOWREEL
     --------------------------------------------------------------- */
  const reelVideo = $('#reelVideo');
  const reelCover = $('#reelCover');
  const reelWrap  = $('#reelWrap');

  function toggleReel() {
    if (!reelVideo) return;
    if (reelVideo.paused) {
      const p = reelVideo.play();
      if (p && p.catch) p.catch(() => {});
      if (reelCover) reelCover.classList.add('hidden');
    } else {
      reelVideo.pause();
      if (reelCover) reelCover.classList.remove('hidden');
    }
  }

  if (reelWrap) reelWrap.addEventListener('click', toggleReel);
  if (reelVideo) reelVideo.addEventListener('ended', () => {
    if (reelCover) reelCover.classList.remove('hidden');
  });

  /* ---------------------------------------------------------------
     13. SMOOTH ANCHORS
     --------------------------------------------------------------- */
  $$('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;

      e.preventDefault();
      const navH = nav ? nav.offsetHeight : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - navH + 1;
      window.scrollTo({ top, behavior: 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  /* ---------------------------------------------------------------
     14. INIT
     --------------------------------------------------------------- */
  measure();
  onScrollUI();

})();