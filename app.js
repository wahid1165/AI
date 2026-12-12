(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ========== GODZILLA -1.0 ATOMIC BREATH LOADER (13s SYNCED ANIMATION + NUCLEAR BLAST REVEAL) ========== */
  (function initLoader() {
    var loader = document.getElementById('loader');
    var nukeEl = document.getElementById('gz-nuke-reveal');
    var pctEl = document.getElementById('gz-pct');
    var statusEl = document.getElementById('gz-status');
    var audioEl = document.getElementById('gz-audio');
    var soundBtn = document.getElementById('gz-sound-btn');
    var soundTxt = document.getElementById('gz-sound-txt');
    var replayBtn = document.getElementById('sb-dock-replay');

    var TOTAL_DURATION_MS = 13000;
    var FADE_START_MS = 12650;
    var dismissed = false;
    var userMuted = false;
    var timers = [];
    var nukeCleanupTimer = null;
    var rafId = null;
    var startTime = 0;
    var audioStarted = false;

    function showStopButton(visible) {
      if (!soundBtn) return;
      soundBtn.classList.toggle('hidden', !visible);
      if (soundTxt && visible) soundTxt.textContent = 'Tap to Stop Sound';
    }

    function clearAll() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function resetNukeOverlay() {
      if (nukeCleanupTimer !== null) {
        clearTimeout(nukeCleanupTimer);
        nukeCleanupTimer = null;
      }
      if (nukeEl) nukeEl.classList.remove('active');
      document.body.classList.remove('nuke-open');
    }

    function triggerNuclearBlast() {
      if (!nukeEl || dismissed) return;
      if (loader) loader.classList.add('detonating');
      nukeEl.classList.remove('active');
      var parts = nukeEl.querySelectorAll('.gz-nuke-rays,.gz-nuke-core,.gz-nuke-shock,.gz-nuke-veil');
      parts.forEach(function (el) { el.style.animation = 'none'; });
      void nukeEl.offsetWidth;
      parts.forEach(function (el) { el.style.animation = ''; });
      nukeEl.classList.add('active');
    }

    function stopAudioNow() {
      audioStarted = false;
      if (!audioEl) return;
      try {
        audioEl.pause();
        audioEl.currentTime = 0;
        audioEl.volume = 1;
      } catch (e) { /* noop */ }
    }

    function finishLoad(withNukeReveal) {
      if (dismissed) return;
      dismissed = true;
      clearAll();
      if (pctEl) pctEl.textContent = '100%';
      stopAudioNow();
      if (loader) {
        loader.classList.remove('charging', 'critical', 'detonating');
        loader.classList.add('hidden');
      }
      document.body.classList.add('loaded');
      if (withNukeReveal) {
        document.body.classList.add('nuke-open');
        if (nukeCleanupTimer !== null) clearTimeout(nukeCleanupTimer);
        nukeCleanupTimer = setTimeout(resetNukeOverlay, 1250);
      } else {
        resetNukeOverlay();
      }
    }

    function startAudioPlayback(syncOffsetSec) {
      if (!audioEl || dismissed || userMuted) return;
      try {
        var offset = typeof syncOffsetSec === 'number' ? Math.max(0, Math.min(12.6, syncOffsetSec)) : 0;
        audioEl.muted = false;
        audioEl.volume = 1;
        /* If muted sync playback is already running cleanly, unmuting keeps exact sync without re-seeking */
        if (!audioEl.paused && audioEl.currentTime > 0.05 && Math.abs(audioEl.currentTime - offset) < 0.6) {
          audioStarted = true;
          showStopButton(true);
          return;
        }
        if (offset > 0.25 && audioEl.readyState >= 1) {
          try { audioEl.currentTime = offset; } catch (e) { /* seek deferred */ }
        } else if (offset === 0 && audioEl.currentTime > 0.5 && audioEl.readyState >= 1) {
          try { audioEl.currentTime = 0; } catch (e) { /* noop */ }
        }
        var p = audioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(function () {
            if (dismissed || userMuted) {
              stopAudioNow();
              return;
            }
            if (offset > 0.25 && Math.abs((audioEl.currentTime || 0) - offset) > 0.45) {
              var syncSeek = function () {
                try { audioEl.currentTime = offset; } catch (e) { /* noop */ }
              };
              if (audioEl.readyState >= 1) syncSeek();
              else audioEl.addEventListener('loadedmetadata', syncSeek, { once: true });
            }
            audioStarted = true;
            showStopButton(true);
          }).catch(function () {
            /* Browser autoplay policy blocked unmuted audio: keep muted playback synced until first gesture */
            audioStarted = false;
            try {
              audioEl.muted = true;
              audioEl.play().catch(function () { /* noop */ });
            } catch (e) { /* noop */ }
            showStopButton(true);
          });
        } else {
          audioStarted = true;
          showStopButton(true);
        }
      } catch (e) {
        audioStarted = false;
      }
    }

    function runSequence(isReplay) {
      if (!loader) {
        finishLoad(false);
        return;
      }
      clearAll();
      resetNukeOverlay();
      dismissed = false;
      audioStarted = false;

      /* Prevent CSS fallback from hiding #loader before 13s finishes */
      loader.style.animation = 'none';
      loader.classList.remove('hidden', 'charging', 'critical', 'firing', 'detonating');

      /* Restart CSS animations cleanly when replayed */
      if (isReplay) {
        var animated = loader.querySelectorAll('.gz-aura,.gz-ember,.gz-ring,.gz-beam,.gz-flash,.gz-fin,.gz-fin-lit,.gz-emblem-wrap,.gz-emblem-glow,.gz-logo,.gz-slash,.gz-bar-fill');
        animated.forEach(function (el) { el.style.animation = 'none'; });
        void loader.offsetWidth;
        animated.forEach(function (el) { el.style.animation = ''; });
      }

      if (statusEl) statusEl.textContent = 'Atomic Charge';
      if (pctEl) pctEl.textContent = '00%';

      startTime = performance.now();
      var lastPct = -1;

      startAudioPlayback(0);

      function tick(now) {
        if (dismissed) return;
        var elapsed = now - startTime;
        var t = Math.min(1, elapsed / TOTAL_DURATION_MS);
        var pct = Math.round(t * 100);
        if (pct !== lastPct) {
          lastPct = pct;
          if (pctEl) pctEl.textContent = (pct < 10 ? '0' : '') + pct + '%';
        }
        /* Smoothly fade audio to 0 across final 350ms so sound stops cleanly right at 13.0s */
        if (audioEl && audioStarted && elapsed >= FADE_START_MS) {
          var fadeRatio = Math.max(0, 1 - (elapsed - FADE_START_MS) / (TOTAL_DURATION_MS - FADE_START_MS));
          try { audioEl.volume = fadeRatio; } catch (e) { /* noop */ }
        }
        if (elapsed < TOTAL_DURATION_MS) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = null;
          finishLoad(true);
        }
      }
      rafId = requestAnimationFrame(tick);

      /* Synced to MP3 charge acceleration, 11.55s beam fire, and 12.22s nuclear detonation reveal */
      timers.push(setTimeout(function () {
        if (dismissed) return;
        loader.classList.add('charging');
        if (statusEl) statusEl.textContent = 'Cherenkov Surge';
      }, 7200));

      timers.push(setTimeout(function () {
        if (dismissed) return;
        loader.classList.add('critical');
        if (statusEl) statusEl.textContent = 'Critical Mass';
      }, 9900));

      timers.push(setTimeout(function () {
        if (dismissed) return;
        loader.classList.remove('charging', 'critical');
        loader.classList.add('firing');
        if (statusEl) statusEl.textContent = 'Atomic Breath';
      }, 11550));

      timers.push(setTimeout(function () {
        if (dismissed) return;
        if (statusEl) statusEl.textContent = 'Detonation';
        triggerNuclearBlast();
      }, 12220));

      /* Backup timer in case tab was backgrounded and rAF paused */
      timers.push(setTimeout(function () { finishLoad(true); }, TOTAL_DURATION_MS + 60));
    }

    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        if (prefersReducedMotion) return;
        userMuted = false;
        showStopButton(true);
        runSequence(true);
      });
    }

    if (soundBtn) {
      soundBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (dismissed) return;
        userMuted = true;
        stopAudioNow();
        showStopButton(false);
      });
    }

    /* If browser blocked unmuted autoplay, unmute & sync MP3 silently on first interaction */
    function unlockAudioOnGesture() {
      if (dismissed || audioStarted || userMuted) return;
      var elapsedSec = (performance.now() - startTime) / 1000;
      if (elapsedSec < 12.6) {
        startAudioPlayback(elapsedSec);
      }
    }
    window.addEventListener('mousedown', unlockAudioOnGesture, { passive: true });
    window.addEventListener('click', unlockAudioOnGesture, { passive: true });
    window.addEventListener('touchend', unlockAudioOnGesture, { passive: true });
    window.addEventListener('keydown', unlockAudioOnGesture, { passive: true });

    if (prefersReducedMotion || !loader) {
      finishLoad(false);
      return;
    }

    runSequence(false);
  })();

  /* ========== THEME ========== */
  var themeBtn = document.getElementById('theme-btn');
  var root = document.documentElement;
  try {
    var savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      root.setAttribute('data-theme', savedTheme);
    }
  } catch (e) { /* storage unavailable */ }

  function togglePortfolioTheme() {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) { /* noop */ }
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', togglePortfolioTheme);
  }

  /* ========== PARTICLES (PAUSES WHEN HIDDEN) ========== */
  (function initParticles() {
    if (prefersReducedMotion) return;
    var canvas = document.getElementById('particles');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var particles = [];
    var maxDist = 110;
    var isDark = root.getAttribute('data-theme') !== 'light';
    var count = window.innerWidth < 768 ? 22 : 40;
    var rafId = null;
    var resizeTimer = null;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();

    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    }, { passive: true });

    new MutationObserver(function () {
      isDark = root.getAttribute('data-theme') !== 'light';
    }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.4 + 0.5
      });
    }

    function draw() {
      if (document.hidden) {
        rafId = null;
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var dotColor = isDark ? 'rgba(255,69,0,0.42)' : 'rgba(200,62,14,0.22)';
      var lineRgb = isDark ? '255,69,0' : '24,24,34';
      var lineAlpha = isDark ? 0.065 : 0.05;

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        else if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        else if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = dotColor;
        ctx.fill();

        for (var j = i + 1; j < particles.length; j++) {
          var p2 = particles[j];
          var dx = p.x - p2.x;
          var dy = p.y - p2.y;
          var distSq = dx * dx + dy * dy;
          if (distSq < maxDist * maxDist) {
            var dist = Math.sqrt(distSq);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = 'rgba(' + lineRgb + ',' + ((1 - dist / maxDist) * lineAlpha).toFixed(4) + ')';
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && rafId === null) {
        rafId = requestAnimationFrame(draw);
      }
    });

    rafId = requestAnimationFrame(draw);
  })();

  /* ========== NAVIGATION & SCROLL ========== */
  var scrollProgress = document.getElementById('scroll-progress');
  var navbar = document.getElementById('navbar');
  var btt = document.getElementById('btt');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link[href^="#"]'));
  var sectionBounds = [];
  var maxScroll = 1;

  var activeViewId = 'home';
  var allViewSections = Array.prototype.slice.call(document.querySelectorAll('section.hero[id], section.sec[id]'));
  var syncSidebarView = null;
  var navMenuEl = document.getElementById('nav-menu');
  var navPillEl = document.getElementById('nav-active-pill');
  var navPillMetrics = {};
  var navPillReady = false;
  var lastPillSecId = '';
  var navPillTapTimer = null;
  var navResizeRaf = 0;

  function measureTopNavMetrics() {
    navPillMetrics = {};
    if (!navMenuEl || window.innerWidth < 1024) return;
    navLinks.forEach(function (link) {
      var href = link.getAttribute('href') || '';
      var id = href.charAt(0) === '#' ? href.slice(1) : '';
      var li = link.parentElement;
      if (!id || !li || !li.offsetWidth) return;
      navPillMetrics[id] = {
        x: li.offsetLeft,
        w: li.offsetWidth
      };
    });
  }

  function triggerNavPillTapGlow() {
    if (!navPillEl || prefersReducedMotion || !navPillReady) return;
    var wasTapped = navPillEl.classList.contains('tapped');
    if (navPillTapTimer !== null) {
      clearTimeout(navPillTapTimer);
      navPillTapTimer = null;
    }
    function arm() {
      if (!navPillEl) return;
      navPillEl.classList.add('tapped');
      navPillTapTimer = setTimeout(function () {
        if (navPillEl) navPillEl.classList.remove('tapped');
        navPillTapTimer = null;
      }, 600);
    }
    if (wasTapped) {
      navPillEl.classList.remove('tapped');
      requestAnimationFrame(function () { requestAnimationFrame(arm); });
    } else {
      arm();
    }
  }

  function updateTopNavPill(secId, opts) {
    if (!navMenuEl || !navPillEl) return;
    var options = opts || {};
    if (window.innerWidth < 1024) {
      navPillReady = false;
      navPillEl.classList.remove('ready', 'tapped');
      navMenuEl.classList.remove('pill-ready');
      return;
    }
    var targetId = secId;
    if (!targetId) {
      var activeLink = navMenuEl.querySelector('.nav-link.active');
      var h = activeLink ? (activeLink.getAttribute('href') || '') : '';
      targetId = h.charAt(0) === '#' ? h.slice(1) : '';
    }
    if (!targetId) {
      navPillEl.classList.remove('ready');
      return;
    }
    if (options.remeasure || !navPillMetrics[targetId]) {
      measureTopNavMetrics();
    }
    var m = navPillMetrics[targetId];
    if (!m || !m.w) {
      navPillEl.classList.remove('ready');
      return;
    }
    if (!options.force && navPillReady && targetId === lastPillSecId && !options.tapGlow) {
      return;
    }
    var scaleX = m.w / 84;
    if (!navPillReady || options.instant) {
      navPillEl.classList.add('no-anim');
      navPillEl.style.transform = 'translate3d(' + m.x + 'px,-50%,0) scaleX(' + scaleX.toFixed(4) + ')';
      navPillEl.classList.add('ready');
      navMenuEl.classList.add('pill-ready');
      navPillReady = true;
      lastPillSecId = targetId;
      requestAnimationFrame(function () {
        if (navPillEl) navPillEl.classList.remove('no-anim');
      });
      if (options.tapGlow) triggerNavPillTapGlow();
      return;
    }
    navPillEl.style.transform = 'translate3d(' + m.x + 'px,-50%,0) scaleX(' + scaleX.toFixed(4) + ')';
    lastPillSecId = targetId;
    if (options.tapGlow) triggerNavPillTapGlow();
  }

  function syncTopNavActive(secId, opts) {
    navLinks.forEach(function (l) {
      var href = l.getAttribute('href') || '';
      l.classList.toggle('active', href === '#' + secId);
    });
    updateTopNavPill(secId, opts);
  }

  function computeBounds() {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    sectionBounds = navLinks.map(function (link) {
      var id = link.getAttribute('href').slice(1);
      var el = document.getElementById(id);
      return el ? { el: el, link: link, top: el.offsetTop, bottom: el.offsetTop + el.offsetHeight } : null;
    }).filter(Boolean);
  }
  computeBounds();
  measureTopNavMetrics();
  window.addEventListener('resize', function () {
    computeBounds();
    if (navResizeRaf) cancelAnimationFrame(navResizeRaf);
    navResizeRaf = requestAnimationFrame(function () {
      navResizeRaf = 0;
      updateTopNavPill(activeViewId, { remeasure: true, instant: true, force: true });
    });
  }, { passive: true });
  window.addEventListener('load', function () {
    computeBounds();
    updateTopNavPill(activeViewId, { remeasure: true, instant: true, force: true });
  }, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      updateTopNavPill(activeViewId, { remeasure: true, instant: true, force: true });
    });
  }

  var scrollTicking = false;
  function onScrollFrame() {
    var y = window.scrollY;
    if (scrollProgress) {
      var ratio = Math.min(1, Math.max(0, y / maxScroll));
      scrollProgress.style.transform = 'scale3d(' + ratio.toFixed(4) + ',1,1)';
    }
    if (navbar) navbar.classList.toggle('scrolled', y > 30);
    if (btt) btt.classList.toggle('vis', y > 320);

    /* When browsing in full-scroll mode (mobile or desktop scroll-unlocked), sync active nav & sidebar */
    if (!document.body.classList.contains('v22-spa')) {
      var pos = y + 180;
      for (var i = allViewSections.length - 1; i >= 0; i--) {
        var sec = allViewSections[i];
        if (pos >= sec.offsetTop) {
          if (activeViewId !== sec.id) {
            activeViewId = sec.id;
            syncTopNavActive(sec.id);
            if (typeof syncSidebarView === 'function') syncSidebarView(sec.id, false);
          }
          break;
        }
      }
    }
    scrollTicking = false;
  }

  window.addEventListener('scroll', function () {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScrollFrame);
    }
  }, { passive: true });
  onScrollFrame();

  if (btt) {
    btt.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  }

  /* ========== MOBILE MENU (ROUTED TO SIDEBAR V11 DRAWER) ========== */
  var navTog = document.getElementById('nav-tog');
  var navMenu = document.getElementById('nav-menu');
  if (navTog && navMenu) {
    navMenu.querySelectorAll('.nav-link').forEach(function (link) {
      link.addEventListener('click', function () {
        navTog.classList.remove('on');
        navMenu.classList.remove('active');
        navTog.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* ========== DASHBOARD V22 SINGLE-VIEW PAGE SWITCHER & SPRING CHOREOGRAPHY ========== */
  var v22CleanupTimers = new WeakMap();
  var v22SwitchTimer = null;

  function replaySkillBars() {
    var sbWrap = document.getElementById('skill-bars');
    if (!sbWrap) return;
    var items = sbWrap.querySelectorAll('.sk-bar-item');
    items.forEach(function (item, idx) {
      var fill = item.querySelector('.sk-bar-fill');
      var pctLbl = item.querySelector('.sk-bar-pct');
      if (!fill) return;
      var targetPct = parseInt(fill.getAttribute('data-width'), 10) || 0;
      if (prefersReducedMotion) {
        fill.style.width = targetPct + '%';
        if (pctLbl) pctLbl.textContent = targetPct + '%';
        return;
      }
      fill.style.transition = 'none';
      fill.style.width = '0%';
      if (pctLbl) pctLbl.textContent = '0%';
      void fill.offsetWidth;
      var delay = 150 + idx * 75;
      setTimeout(function () {
        fill.style.transition = 'width .95s cubic-bezier(0.22,1,0.36,1)';
        fill.style.width = targetPct + '%';
        if (pctLbl) {
          var start = null;
          function tickPct(ts) {
            if (!start) start = ts;
            var p = Math.min((ts - start) / 920, 1);
            var eased = 1 - Math.pow(1 - p, 3);
            pctLbl.textContent = Math.round(eased * targetPct) + '%';
            if (p < 1) requestAnimationFrame(tickPct);
            else pctLbl.textContent = targetPct + '%';
          }
          requestAnimationFrame(tickPct);
        }
      }, delay);
    });
  }

  function animateSectionV22(sectionEl, fromTopNav) {
    if (!sectionEl) return;

    /* Ensure all reveal classes stay visible inside the active page */
    sectionEl.querySelectorAll('.ru, .rl, .rr, .rs, .sk-cat').forEach(function (el) {
      el.classList.add('revealed');
    });

    if (prefersReducedMotion) {
      if (sectionEl.id === 'skills') replaySkillBars();
      return;
    }

    var prevTimer = v22CleanupTimers.get(sectionEl);
    if (prevTimer) clearTimeout(prevTimer);

    sectionEl.classList.remove('v22-from-top');
    sectionEl.classList.add('v22-open');
    if (fromTopNav) sectionEl.classList.add('v22-from-top');

    var heads = Array.prototype.slice.call(
      sectionEl.querySelectorAll('.sec-head, .hero-stagger')
    );
    var cards = Array.prototype.slice.call(
      sectionEl.querySelectorAll(
        '.hero-img-wrap, .hero-badge, .about-img-card, .about-content, .about-obj, ' +
        '.sk-cat, .sk-bars, .proj-filters, .proj-card:not(.proj-hidden), ' +
        '.tl-item, .cert-card, .stat-card, .gh-profile, .ts-slider, ' +
        '.contact-info, .contact-form'
      )
    );
    var shimmerCards = Array.prototype.slice.call(
      sectionEl.querySelectorAll(
        '.about-img-card, .about-obj, .sk-cat, .sk-bars, .proj-card:not(.proj-hidden), ' +
        '.tl-content, .cert-card, .stat-card, .gh-profile, .ts-card, .contact-form'
      )
    );
    var chips = Array.prototype.slice.call(
      sectionEl.querySelectorAll(
        '.hero-hl, .about-what-item, .sk-card, .sk-bar-item, .gh-repo, .contact-item'
      )
    );

    var allAnim = heads.concat(cards, chips);
    allAnim.forEach(function (el) {
      el.classList.remove('v22-head-in', 'v22-card-in', 'v22-chip-in', 'v22-shimmer');
      el.style.removeProperty('--v22-delay');
    });
    shimmerCards.forEach(function (el) { el.classList.remove('v22-shimmer'); });

    void sectionEl.offsetWidth;

    heads.forEach(function (el, i) {
      el.style.setProperty('--v22-delay', (Math.min(i, 6) * 42) + 'ms');
      el.classList.add('v22-head-in');
    });

    cards.forEach(function (el, i) {
      var base = heads.length ? 80 : 25;
      el.style.setProperty('--v22-delay', (base + Math.min(i, 8) * 62) + 'ms');
      el.classList.add('v22-card-in');
    });

    shimmerCards.forEach(function (el) {
      el.classList.add('v22-shimmer');
    });

    chips.forEach(function (el, i) {
      el.style.setProperty('--v22-delay', (145 + Math.min(i, 12) * 32) + 'ms');
      el.classList.add('v22-chip-in');
    });

    /* Replay skill bars & stat counters smoothly like Dashboard V22 */
    if (sectionEl.id === 'skills') {
      replaySkillBars();
    }
    var sectionStats = sectionEl.querySelectorAll('.stat-num[data-target]');
    if (sectionStats.length) {
      sectionStats.forEach(function (numEl, idx) {
        numEl.textContent = '0' + (numEl.getAttribute('data-suffix') || '');
        setTimeout(function () { animateCount(numEl); }, 130 + idx * 70);
      });
    }

    var cleanupTimer = setTimeout(function () {
      sectionEl.classList.remove('v22-open', 'v22-from-top');
      allAnim.forEach(function (el) {
        el.classList.remove('v22-head-in', 'v22-card-in', 'v22-chip-in', 'v22-shimmer');
        el.style.removeProperty('--v22-delay');
      });
      shimmerCards.forEach(function (el) { el.classList.remove('v22-shimmer'); });
      v22CleanupTimers.delete(sectionEl);
    }, 1500);
    v22CleanupTimers.set(sectionEl, cleanupTimer);
  }

  function mountSectionView(targetEl, animate, fromTopNav) {
    if (!targetEl) return;
    allViewSections.forEach(function (sec) {
      sec.classList.remove('v22-active', 'v22-exiting', 'v22-exiting-down', 'v22-from-top');
    });
    targetEl.classList.add('v22-active');
    activeViewId = targetEl.id;
    syncTopNavActive(targetEl.id);
    if (typeof syncSidebarView === 'function') syncSidebarView(targetEl.id, true);

    window.scrollTo({ top: 0, behavior: 'auto' });
    computeBounds();
    onScrollFrame();

    if (animate) {
      requestAnimationFrame(function () {
        animateSectionV22(targetEl, !!fromTopNav);
      });
    } else {
      targetEl.querySelectorAll('.ru, .rl, .rr, .rs, .sk-cat').forEach(function (el) {
        el.classList.add('revealed');
      });
      if (targetEl.id === 'skills') replaySkillBars();
    }
  }

  var scrollHintEl = document.getElementById('v22-scroll-hint');
  var scrollHintOpenBtn = document.getElementById('v22-sh-open');
  var scrollUnlocked = false;
  var hintVisible = false;
  var hintShownAt = 0;
  var hintAutoHideTimer = null;
  var nudgeClearTimer = null;
  var continuedScrollDelta = 0;
  var openSidebarMenuFn = null;

  function isMobileScreen() {
    return window.innerWidth < 768;
  }

  function clearMenuNudge() {
    if (nudgeClearTimer !== null) {
      clearTimeout(nudgeClearTimer);
      nudgeClearTimer = null;
    }
    var sbEl = document.getElementById('sb-v11');
    if (sbEl) sbEl.classList.remove('sb-nudge');
    if (navTog) navTog.classList.remove('sb-nudge');
  }

  function hideScrollHint() {
    hintVisible = false;
    continuedScrollDelta = 0;
    if (hintAutoHideTimer !== null) {
      clearTimeout(hintAutoHideTimer);
      hintAutoHideTimer = null;
    }
    if (scrollHintEl) scrollHintEl.classList.remove('show');
    clearMenuNudge();
  }

  function showScrollHint() {
    if (isMobileScreen() || !document.body.classList.contains('v22-spa')) return;
    hintVisible = true;
    hintShownAt = Date.now();
    continuedScrollDelta = 0;
    if (scrollHintEl) scrollHintEl.classList.add('show');

    clearMenuNudge();
    var nudgeTarget = window.innerWidth >= 1024 ? document.getElementById('sb-v11') : navTog;
    if (nudgeTarget) {
      nudgeTarget.classList.add('sb-nudge');
      nudgeClearTimer = setTimeout(clearMenuNudge, 2400);
    }

    if (hintAutoHideTimer !== null) clearTimeout(hintAutoHideTimer);
    hintAutoHideTimer = setTimeout(hideScrollHint, 4800);
  }

  function unlockScrollMode(scrollDir) {
    if (!document.body.classList.contains('v22-spa')) return;
    scrollUnlocked = true;
    hideScrollHint();

    var currentSec = document.getElementById(activeViewId);
    var offsetInSec = window.scrollY;
    document.body.classList.remove('v22-spa');

    /* Anchor seamlessly at the exact visual position of the current section so there is zero jump */
    if (currentSec) {
      var anchorY = Math.max(0, currentSec.offsetTop + offsetInSec);
      window.scrollTo({ top: anchorY, behavior: 'auto' });
      if (scrollDir) {
        var nudgePx = scrollDir > 0 ? 220 : -220;
        window.scrollTo({
          top: Math.max(0, anchorY + nudgePx),
          behavior: prefersReducedMotion ? 'auto' : 'smooth'
        });
      }
    }
    computeBounds();
    onScrollFrame();
  }

  function openSectionV22(targetEl, triggerEl, updateHash) {
    if (!targetEl) return;
    hideScrollHint();

    var fromTopNav = !!(triggerEl && (triggerEl.classList.contains('nav-link') || triggerEl.classList.contains('nav-logo')));

    if (triggerEl && !prefersReducedMotion) {
      var popCls = fromTopNav ? 'nav-tap-float' : 'sb-click-pop';
      var prevTapTimer = triggerEl._tapTimer;
      if (prevTapTimer) {
        clearTimeout(prevTapTimer);
        triggerEl._tapTimer = null;
      }
      var wasAnimating = triggerEl.classList.contains(popCls);
      triggerEl.classList.remove('sb-click-pop', 'nav-tap-float');
      var armPop = function () {
        triggerEl.classList.add(popCls);
        triggerEl._tapTimer = setTimeout(function () {
          triggerEl.classList.remove(popCls);
          triggerEl._tapTimer = null;
        }, 560);
      };
      if (wasAnimating) {
        requestAnimationFrame(function () { requestAnimationFrame(armPop); });
      } else {
        armPop();
      }
    }

    if (updateHash !== false && window.history && window.history.replaceState) {
      try {
        window.history.replaceState(null, '', '#' + targetEl.id);
      } catch (e) { /* noop */ }
    }

    /* Mobile (<768px): stay in natural free-scroll mode, smoothly jump to section + play V22 card cascade */
    if (isMobileScreen()) {
      document.body.classList.remove('v22-spa');
      activeViewId = targetEl.id;
      syncTopNavActive(targetEl.id, { tapGlow: fromTopNav });
      if (typeof syncSidebarView === 'function') syncSidebarView(targetEl.id, true);
      var navH = navbar ? navbar.offsetHeight : 64;
      var targetY = targetEl.id === 'home'
        ? 0
        : Math.max(0, Math.round(targetEl.getBoundingClientRect().top + window.scrollY - navH + 6));
      window.scrollTo({ top: targetY, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      requestAnimationFrame(function () { animateSectionV22(targetEl, fromTopNav); });
      return;
    }

    /* Desktop & Tablet (>=768px): switch cleanly into Dashboard V22 single-view mode */
    scrollUnlocked = false;
    var wasInSpa = document.body.classList.contains('v22-spa');
    document.body.classList.add('v22-spa');

    if (v22SwitchTimer !== null) {
      clearTimeout(v22SwitchTimer);
      v22SwitchTimer = null;
    }

    var currentEl = document.querySelector('section.v22-active');

    /* Re-clicking the already active page while in SPA replays its crisp entrance animation + pill glow */
    if (wasInSpa && currentEl === targetEl) {
      if (fromTopNav) triggerNavPillTapGlow();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      animateSectionV22(targetEl, fromTopNav);
      return;
    }

    /* Update sidebar & navbar gliding pill immediately on tap with bouncy glow burst */
    syncTopNavActive(targetEl.id, { tapGlow: fromTopNav });
    if (typeof syncSidebarView === 'function') syncSidebarView(targetEl.id, true);

    if (prefersReducedMotion || !wasInSpa || !currentEl) {
      mountSectionView(targetEl, true, fromTopNav);
      return;
    }

    /* Phase 1: Soft exit dissolve on outgoing view (float-down when triggered from top navbar) */
    currentEl.classList.add(fromTopNav ? 'v22-exiting-down' : 'v22-exiting');
    v22SwitchTimer = setTimeout(function () {
      v22SwitchTimer = null;
      mountSectionView(targetEl, true, fromTopNav);
    }, 175);
  }

  function getValidSectionById(rawId) {
    if (typeof rawId !== 'string' || !rawId) return null;
    for (var i = 0; i < allViewSections.length; i++) {
      if (allViewSections[i].id === rawId) return allViewSections[i];
    }
    return null;
  }

  /* Initialize responsive mode: Mobile = free scroll, Desktop/Tablet = Dashboard V22 single-view */
  var initialHash = (window.location.hash || '').replace(/^#/, '');
  var initialSection = getValidSectionById(initialHash) || document.getElementById('home') || allViewSections[0];
  if (isMobileScreen()) {
    document.body.classList.remove('v22-spa');
    if (initialSection) {
      activeViewId = initialSection.id;
      syncTopNavActive(initialSection.id);
    }
  } else {
    document.body.classList.add('v22-spa');
    if (initialSection) {
      mountSectionView(initialSection, false);
    }
  }

  /* Handle viewport resize cleanly across mobile <-> tablet/desktop breakpoint */
  window.addEventListener('resize', function () {
    if (isMobileScreen()) {
      hideScrollHint();
      if (document.body.classList.contains('v22-spa')) {
        document.body.classList.remove('v22-spa');
        computeBounds();
      }
    } else if (!scrollUnlocked && !document.body.classList.contains('v22-spa')) {
      document.body.classList.add('v22-spa');
      var cur = document.getElementById(activeViewId) || document.getElementById('home');
      if (cur) mountSectionView(cur, false);
    }
  }, { passive: true });

  /* Desktop/Tablet scroll attempt detection: nudge menu bar first, unlock scroll if they keep scrolling */
  function handleDesktopScrollAttempt(deltaY, e) {
    if (isMobileScreen() || !document.body.classList.contains('v22-spa')) return;
    if (!document.body.classList.contains('loaded')) return;
    if (Math.abs(deltaY) < 4) return;

    var scrollable = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    var atBottom = window.scrollY >= scrollable - 20;
    var atTop = window.scrollY <= 20;
    var tryingPastBottom = deltaY > 0 && atBottom;
    var tryingPastTop = deltaY < 0 && atTop && activeViewId !== 'home';

    if (!tryingPastBottom && !tryingPastTop) return;

    if (!hintVisible) {
      if (e && e.cancelable) e.preventDefault();
      showScrollHint();
      return;
    }

    /* User saw the menu bar hint and is STILL continuing to scroll -> unlock natural scrolling */
    if (Date.now() - hintShownAt >= 320) {
      continuedScrollDelta += Math.abs(deltaY);
      if (continuedScrollDelta >= 110) {
        unlockScrollMode(deltaY > 0 ? 1 : -1);
      }
    }
  }

  window.addEventListener('wheel', function (e) {
    var sbEl = document.getElementById('sb-v11');
    if (sbEl && sbEl.contains(e.target)) return;
    handleDesktopScrollAttempt(e.deltaY, e);
  }, { passive: false });

  var touchStartY = 0;
  window.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length) touchStartY = e.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (isMobileScreen() || !document.body.classList.contains('v22-spa')) return;
    if (!e.touches || !e.touches.length) return;
    var dy = touchStartY - e.touches[0].clientY;
    if (Math.abs(dy) > 22) {
      handleDesktopScrollAttempt(dy, null);
      touchStartY = e.touches[0].clientY;
    }
  }, { passive: true });

  window.addEventListener('keydown', function (e) {
    if (isMobileScreen() || !document.body.classList.contains('v22-spa')) return;
    var tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
      handleDesktopScrollAttempt(140, e);
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      handleDesktopScrollAttempt(-140, e);
    }
  });

  if (scrollHintOpenBtn) {
    scrollHintOpenBtn.addEventListener('click', function () {
      hideScrollHint();
      if (typeof openSidebarMenuFn === 'function') openSidebarMenuFn();
    });
  }

  window.addEventListener('hashchange', function () {
    var id = (window.location.hash || '').replace(/^#/, '');
    var el = id ? getValidSectionById(id) : document.getElementById('home');
    if (el && el.id !== activeViewId) {
      openSectionV22(el, null, false);
    }
  });

  /* Clicking the Hero bottom scroll cue transitions smoothly into About */
  var heroScrollCue = document.querySelector('.hero-scroll');
  if (heroScrollCue) {
    heroScrollCue.addEventListener('click', function () {
      var aboutSec = document.getElementById('about');
      if (aboutSec) openSectionV22(aboutSec, null, true);
    });
  }

  /* ========== SMOOTH ANCHORS (DASHBOARD V22 VIEW SWITCHING) ========== */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var targetHref = anchor.getAttribute('href') || '';
      var targetId = targetHref.charAt(0) === '#' ? targetHref.slice(1) : '';
      if (!targetId) {
        e.preventDefault();
        return;
      }
      var el = getValidSectionById(targetId);
      if (el) {
        e.preventDefault();
        openSectionV22(el, anchor, true);
      }
    });
  });

  /* ========== CUSTOM CURSOR ========== */
  var cursorDot = document.getElementById('cursor-dot');
  var cursorRing = document.getElementById('cursor-ring');
  if (cursorDot && cursorRing && !prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var mx = 0, my = 0, ox = 0, oy = 0, cursorStarted = false;
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX;
      my = e.clientY;
      cursorDot.style.left = mx + 'px';
      cursorDot.style.top = my + 'px';
      if (!cursorStarted) {
        ox = mx;
        oy = my;
        cursorStarted = true;
      }
    }, { passive: true });

    (function animateCursor() {
      if (!document.hidden && cursorStarted) {
        ox += (mx - ox) * 0.14;
        oy += (my - oy) * 0.14;
        cursorRing.style.left = ox + 'px';
        cursorRing.style.top = oy + 'px';
      }
      requestAnimationFrame(animateCursor);
    })();

    var interactiveSelector = 'a, button, input, textarea, .sk-card, .proj-card, .cert-card, .stat-card';
    document.body.addEventListener('mouseover', function (e) {
      if (e.target.closest(interactiveSelector)) cursorRing.classList.add('hov');
    });
    document.body.addEventListener('mouseout', function (e) {
      if (e.target.closest(interactiveSelector)) cursorRing.classList.remove('hov');
    });
  }

  /* ========== TYPED EFFECT ========== */
  var typedEl = document.getElementById('typed-text');
  if (typedEl) {
    var phrases = ['B.Tech IT Student', 'Full Stack Developer', 'AI & ML Enthusiast', 'DevOps Practitioner', 'Problem Solver'];
    if (prefersReducedMotion) {
      typedEl.textContent = phrases[1];
    } else {
      var pi = 0, ci = 0, deleting = false;
      typedEl.textContent = '';
      function typeLoop() {
        var current = phrases[pi];
        ci += deleting ? -1 : 1;
        typedEl.textContent = current.substring(0, ci);
        var delay = deleting ? 32 : 70;
        if (!deleting && ci === current.length) {
          delay = 1800;
          deleting = true;
        } else if (deleting && ci === 0) {
          deleting = false;
          pi = (pi + 1) % phrases.length;
          delay = 350;
        }
        setTimeout(typeLoop, delay);
      }
      setTimeout(typeLoop, 250);
    }
  }

  /* ========== 3D PERSPECTIVE TILT ON CARDS (SOLID DRAWING) ========== */
  if (!prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.proj-card, .cert-card, .stat-card').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var px = (e.clientX - rect.left) / rect.width - 0.5;
        var py = (e.clientY - rect.top) / rect.height - 0.5;
        var maxTilt = 4.5;
        card.style.setProperty('--ry', (px * maxTilt * 2).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-py * maxTilt * 2).toFixed(2) + 'deg');
      }, { passive: true });
      card.addEventListener('mouseleave', function () {
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rx', '0deg');
      });
    });
  }

  /* ========== PROJECT CATEGORY FILTER ========== */
  var filterBtns = document.querySelectorAll('.proj-filter-btn');
  var projectCards = document.querySelectorAll('.proj-card[data-cat]');
  if (filterBtns.length && projectCards.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-filter');
        filterBtns.forEach(function (b) {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        var visibleIdx = 0;
        var shownCards = [];
        projectCards.forEach(function (card) {
          var show = cat === 'all' || card.getAttribute('data-cat') === cat;
          card.classList.toggle('proj-hidden', !show);
          card.classList.remove('v22-card-in');
          if (show) {
            card.classList.add('revealed');
            shownCards.push(card);
          }
        });
        if (!prefersReducedMotion && shownCards.length) {
          void shownCards[0].offsetWidth;
          shownCards.forEach(function (card) {
            card.style.setProperty('--v22-delay', (Math.min(visibleIdx, 6) * 55) + 'ms');
            card.classList.add('v22-card-in');
            visibleIdx++;
          });
          setTimeout(function () {
            shownCards.forEach(function (card) {
              card.classList.remove('v22-card-in');
              card.style.removeProperty('--v22-delay');
            });
          }, 950);
        }
        computeBounds();
      });
    });
  }

  /* ========== REVEAL, SKILL BARS & COUNTERS ========== */
  var revealEls = document.querySelectorAll('.ru, .rl, .rr, .rs, .sk-cat');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          ro.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('revealed'); });
  }

  var skillBars = document.getElementById('skill-bars');
  if (skillBars) {
    var fills = skillBars.querySelectorAll('.sk-bar-fill');
    var applyFills = function () {
      fills.forEach(function (f) { f.style.width = f.getAttribute('data-width') + '%'; });
    };
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
      var sbo = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            applyFills();
            sbo.disconnect();
          }
        });
      }, { threshold: 0.25 });
      sbo.observe(skillBars);
    } else {
      applyFills();
    }
  }

  var statNums = document.querySelectorAll('.stat-num[data-target]');
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-target'), 10) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    if (prefersReducedMotion) {
      el.textContent = target + suffix;
      return;
    }
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 1400, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.floor(eased * target) + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target + suffix;
    }
    requestAnimationFrame(step);
  }

  if (statNums.length) {
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
      var counted = false;
      var co = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !counted) {
            counted = true;
            statNums.forEach(animateCount);
            co.disconnect();
          }
        });
      }, { threshold: 0.25 });
      statNums.forEach(function (el) { co.observe(el); });
    } else {
      statNums.forEach(animateCount);
    }
  }

  /* ========== TESTIMONIALS SLIDER ========== */
  var tsTrack = document.getElementById('ts-track');
  var tsPrev = document.getElementById('ts-prev');
  var tsNext = document.getElementById('ts-next');
  var tsDots = document.getElementById('ts-dots');
  if (tsTrack && tsPrev && tsNext && tsDots) {
    var cards = tsTrack.querySelectorAll('.ts-card');
    var idx = 0;
    var total = cards.length;
    var autoTimer = null;

    for (var i = 0; i < total; i++) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'ts-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', 'Slide ' + (i + 1));
      dot.setAttribute('data-index', String(i));
      dot.addEventListener('click', function () {
        goSlide(parseInt(this.getAttribute('data-index'), 10));
      });
      tsDots.appendChild(dot);
    }

    function goSlide(nextIdx) {
      idx = ((nextIdx % total) + total) % total;
      tsTrack.style.transform = 'translateX(-' + (idx * 100) + '%)';
      tsDots.querySelectorAll('.ts-dot').forEach(function (d, di) {
        d.classList.toggle('active', di === idx);
      });
    }

    tsPrev.addEventListener('click', function () { goSlide(idx - 1); });
    tsNext.addEventListener('click', function () { goSlide(idx + 1); });

    function startAuto() {
      if (prefersReducedMotion) return;
      stopAuto();
      autoTimer = setInterval(function () { goSlide(idx + 1); }, 5000);
    }
    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }
    startAuto();
    tsTrack.addEventListener('mouseenter', stopAuto);
    tsTrack.addEventListener('mouseleave', startAuto);

    var touchStartX = 0;
    var currentOffsetPx = 0;
    tsTrack.addEventListener('touchstart', function (e) {
      touchStartX = e.changedTouches[0].screenX;
      currentOffsetPx = 0;
      tsTrack.classList.add('dragging');
      stopAuto();
    }, { passive: true });
    tsTrack.addEventListener('touchmove', function (e) {
      var drag = e.changedTouches[0].screenX - touchStartX;
      var width = tsTrack.clientWidth || 320;
      var atStartEdge = idx === 0 && drag > 0;
      var atEndEdge = idx === total - 1 && drag < 0;
      if (atStartEdge || atEndEdge) {
        var absDrag = Math.abs(drag);
        var damped = (1 - 1 / (absDrag * 0.55 / width + 1)) * width * 0.35;
        currentOffsetPx = drag > 0 ? damped : -damped;
      } else {
        currentOffsetPx = drag;
      }
      tsTrack.style.transform = 'translateX(calc(-' + (idx * 100) + '% + ' + currentOffsetPx.toFixed(1) + 'px))';
    }, { passive: true });
    tsTrack.addEventListener('touchend', function (e) {
      tsTrack.classList.remove('dragging');
      var diff = touchStartX - e.changedTouches[0].screenX;
      if (Math.abs(diff) > 50) {
        goSlide(idx + (diff > 0 ? 1 : -1));
      } else {
        goSlide(idx);
      }
      startAuto();
    }, { passive: true });
  }

  /* ========== SAFE GITHUB PROFILE & REPOS ========== */
  function safeHttpsUrl(raw, allowedHosts) {
    if (typeof raw !== 'string' || !raw) return null;
    try {
      var parsed = new URL(raw);
      if (parsed.protocol !== 'https:') return null;
      if (allowedHosts && allowedHosts.indexOf(parsed.hostname) === -1) return null;
      return parsed.href;
    } catch (e) {
      return null;
    }
  }

  function createEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  var LANG_COLORS = {
    JavaScript: '#f7df1e',
    TypeScript: '#3178c6',
    Python: '#3572A5',
    Java: '#b07219',
    C: '#555555',
    HTML: '#e34c26',
    CSS: '#563d7c'
  };

  var FALLBACK_GITHUB = {
    user: {
      login: 'wahid1165',
      name: 'Wahid Nahid Khan',
      bio: 'B.Tech IT Student | Full Stack Developer | AI & DevOps',
      avatar_url: 'assets/profile-hero.jpg',
      followers: 1,
      following: 1,
      public_repos: 5
    },
    repos: [
      { name: 'demo-gola-app', language: 'TypeScript', html_url: 'https://github.com/wahid1165/demo-gola-app' },
      { name: 'chattingo', language: 'JavaScript', html_url: 'https://github.com/wahid1165/chattingo' },
      { name: 'PORTOFOLO', language: 'JavaScript', html_url: 'https://github.com/wahid1165/PORTOFOLO' },
      { name: 'weatherapp', language: 'HTML', html_url: 'https://github.com/wahid1165/weatherapp' },
      { name: 'AI', language: 'HTML', html_url: 'https://github.com/wahid1165/AI' }
    ]
  };

  function renderGitHubProfile(container, user, repos, isFallback) {
    container.textContent = '';

    var header = createEl('div', 'gh-header');
    var avatar = document.createElement('img');
    avatar.className = 'gh-avatar';
    avatar.width = 100;
    avatar.height = 100;
    avatar.loading = 'lazy';
    avatar.decoding = 'async';
    avatar.alt = user.login || 'wahid1165';
    var avatarSrc = isFallback
      ? 'assets/profile-hero.jpg'
      : (safeHttpsUrl(user.avatar_url, ['avatars.githubusercontent.com']) || 'assets/profile-hero.jpg');
    avatar.src = avatarSrc;

    var infoWrap = createEl('div');
    infoWrap.appendChild(createEl('div', 'gh-name', user.name || user.login || 'Wahid Nahid Khan'));
    infoWrap.appendChild(createEl('div', 'gh-bio', user.bio || 'B.Tech IT Student | Full Stack Developer | AI & DevOps'));
    header.appendChild(avatar);
    header.appendChild(infoWrap);
    container.appendChild(header);

    var stats = createEl('div', 'gh-stats');
    [
      { n: Number(user.followers) || 0, l: 'Followers' },
      { n: Number(user.following) || 0, l: 'Following' },
      { n: Number(user.public_repos) || repos.length, l: 'Repos' }
    ].forEach(function (item) {
      var st = createEl('div', 'gh-stat');
      st.appendChild(createEl('span', 'gh-stat-n', item.n));
      st.appendChild(createEl('span', 'gh-stat-l', item.l));
      stats.appendChild(st);
    });
    container.appendChild(stats);

    var repoCountStat = document.getElementById('stat-gh-repos');
    if (repoCountStat && user.public_repos) {
      repoCountStat.setAttribute('data-target', String(user.public_repos));
      repoCountStat.textContent = String(user.public_repos);
    }

    if (Array.isArray(repos) && repos.length) {
      container.appendChild(createEl('div', 'gh-repos-t', 'Public Repositories (' + repos.length + ')'));
      var grid = createEl('div', 'gh-repos-g');
      repos.forEach(function (repo) {
        var href = safeHttpsUrl(repo.html_url, ['github.com']) || 'https://github.com/wahid1165';
        var card = createEl('a', 'gh-repo');
        card.href = href;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';

        card.appendChild(createEl('div', 'gh-repo-n', repo.name));

        var langRow = createEl('div', 'gh-repo-l');
        var dot = createEl('span', 'gh-lang-dot');
        dot.style.backgroundColor = LANG_COLORS[repo.language] || '#8b949e';
        langRow.appendChild(dot);
        langRow.appendChild(document.createTextNode(repo.language || 'Code'));
        card.appendChild(langRow);
        grid.appendChild(card);
      });
      container.appendChild(grid);
    }

    var profileLink = createEl('a', 'gh-link', 'View Full GitHub Profile →');
    profileLink.href = 'https://github.com/wahid1165';
    profileLink.target = '_blank';
    profileLink.rel = 'noopener noreferrer';
    container.appendChild(profileLink);
  }

  (function loadGitHub() {
    var pc = document.getElementById('gh-profile');
    if (!pc) return;
    var un = 'wahid1165';
    var cacheKey = 'gh_cache_v2_' + un;

    try {
      var cachedRaw = sessionStorage.getItem(cacheKey);
      if (cachedRaw) {
        var cached = JSON.parse(cachedRaw);
        if (cached && Date.now() - cached.ts < 900000 && cached.user && cached.repos) {
          renderGitHubProfile(pc, cached.user, cached.repos, false);
          return;
        }
      }
    } catch (e) { /* ignore cache errors */ }

    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 5000) : null;
    var fetchOpts = ctrl ? { signal: ctrl.signal } : {};

    Promise.all([
      fetch('https://api.github.com/users/' + un, fetchOpts).then(function (r) {
        if (!r.ok) throw new Error('GitHub user HTTP ' + r.status);
        return r.json();
      }),
      fetch('https://api.github.com/users/' + un + '/repos?sort=updated&per_page=12', fetchOpts).then(function (r) {
        if (!r.ok) throw new Error('GitHub repos HTTP ' + r.status);
        return r.json();
      })
    ]).then(function (res) {
      if (timer) clearTimeout(timer);
      var user = res[0];
      var repos = Array.isArray(res[1]) ? res[1] : [];
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), user: user, repos: repos }));
      } catch (e) { /* quota ignore */ }
      renderGitHubProfile(pc, user, repos, false);
    }).catch(function () {
      if (timer) clearTimeout(timer);
      renderGitHubProfile(pc, FALLBACK_GITHUB.user, FALLBACK_GITHUB.repos, true);
    });
  })();

  /* ========== CONTACT FORM (WHATSAPP INTEGRATION) ========== */
  var contactForm = document.getElementById('contact-form');
  if (contactForm) {
    var ni = document.getElementById('name');
    var ei = document.getElementById('email');
    var si = document.getElementById('subject');
    var mi = document.getElementById('message');
    var fs = document.getElementById('form-success');

    function setErr(inp, errId, msg) {
      var errEl = document.getElementById(errId);
      if (inp) {
        inp.classList.add('error');
        var wrap = inp.closest('.input-wrap');
        if (wrap && !prefersReducedMotion) {
          wrap.classList.remove('shake');
          void wrap.offsetWidth;
          wrap.classList.add('shake');
        }
      }
      if (errEl) errEl.textContent = msg;
    }
    function clearErr(inp, errId) {
      var errEl = document.getElementById(errId);
      if (inp) inp.classList.remove('error');
      if (errEl) errEl.textContent = '';
    }

    [ni, ei, si, mi].forEach(function (inp) {
      if (!inp) return;
      inp.addEventListener('input', function () {
        clearErr(inp, inp.id + '-error');
      });
    });

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      var nameVal = ni ? ni.value.trim() : '';
      var emailVal = ei ? ei.value.trim() : '';
      var subjectVal = si ? si.value.trim() : '';
      var msgVal = mi ? mi.value.trim() : '';

      if (nameVal.length < 2) {
        setErr(ni, 'name-error', 'Please enter your name (at least 2 characters).');
        ok = false;
      } else clearErr(ni, 'name-error');

      if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
        setErr(ei, 'email-error', 'Please enter a valid email address.');
        ok = false;
      } else clearErr(ei, 'email-error');

      if (subjectVal.length < 2) {
        setErr(si, 'subject-error', 'Please enter a subject.');
        ok = false;
      } else clearErr(si, 'subject-error');

      if (msgVal.length < 5) {
        setErr(mi, 'message-error', 'Please write a short message (at least 5 characters).');
        ok = false;
      } else clearErr(mi, 'message-error');

      if (!ok) return;

      var text = [
        'Hi Wahid, reaching out from your portfolio:',
        'Name: ' + nameVal.slice(0, 120),
        'Email: ' + emailVal.slice(0, 160),
        'Subject: ' + subjectVal.slice(0, 160),
        'Message: ' + msgVal.slice(0, 1500)
      ].join('\n');

      var waUrl = 'https://wa.me/919431935586?text=' + encodeURIComponent(text);
      var waLink = document.createElement('a');
      waLink.href = waUrl;
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      waLink.click();

      contactForm.reset();
      if (fs) {
        fs.classList.add('show');
        setTimeout(function () { fs.classList.remove('show'); }, 5000);
      }
    });
  }

  /* ========== FOOTER YEAR ========== */
  var yearEl = document.getElementById('current-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ========== SIDEBAR V11 CONTROLLER ========== */
  (function initSidebarV11() {
    var sb = document.getElementById('sb-v11');
    if (!sb) return;

    var sbNav = document.getElementById('sb-nav');
    var pill = document.getElementById('sb-active-pill');
    var orbBtn = document.getElementById('sb-orb-toggle');
    var pinBtn = document.getElementById('sb-pin-toggle');
    var searchInp = document.getElementById('sb-search');
    var emptyMsg = document.getElementById('sb-empty');
    var tooltip = document.getElementById('sb-tooltip');
    var backdrop = document.getElementById('sb-backdrop');
    var colThemeBtn = document.getElementById('sb-col-theme');
    var dockThemeBtn = document.getElementById('sb-dock-theme');
    var dockContactBtn = document.getElementById('sb-dock-contact');

    var items = Array.prototype.slice.call(sb.querySelectorAll('.sb-item'));
    var subLinks = Array.prototype.slice.call(sb.querySelectorAll('.sb-sub-link'));
    var isPinned = false;
    var suppressHoverUntilLeave = false;
    var hoverOpenTimer = null;
    var hoverCloseTimer = null;
    var clickLockUntil = 0;

    function isMobileView() {
      return window.innerWidth < 1024;
    }

    function updateActivePill() {
      if (!pill || !sbNav) return;
      var activeItem = sb.querySelector('.sb-item.active:not(.sb-hidden)');
      if (!activeItem) {
        pill.classList.remove('ready');
        return;
      }
      var row = activeItem.querySelector('.sb-row');
      if (!row) return;
      var navRect = sbNav.getBoundingClientRect();
      var rowRect = row.getBoundingClientRect();
      var topOffset = (rowRect.top - navRect.top) + sbNav.scrollTop;
      pill.style.height = rowRect.height + 'px';
      pill.style.transform = 'translate3d(0,' + Math.round(topOffset) + 'px,0)';
      pill.classList.add('ready');
    }

    function setExpanded(expand) {
      sb.classList.toggle('expanded', expand);
      if (orbBtn) orbBtn.setAttribute('aria-expanded', String(expand));
      if (expand) {
        hideTooltip();
        requestAnimationFrame(function () {
          requestAnimationFrame(updateActivePill);
        });
      }
    }

    function setMobileOpen(open) {
      sb.classList.toggle('mobile-open', open);
      sb.classList.toggle('expanded', open);
      if (backdrop) backdrop.classList.toggle('vis', open);
      if (navTog) {
        navTog.classList.toggle('on', open);
        navTog.setAttribute('aria-expanded', String(open));
      }
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) {
        requestAnimationFrame(function () {
          requestAnimationFrame(updateActivePill);
        });
      }
    }

    function setActiveSection(secId, fromClick) {
      if (!secId) return;
      if (fromClick) clickLockUntil = Date.now() + 750;

      var matchedItem = null;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var primary = it.getAttribute('data-sb-section');
        var group = (it.getAttribute('data-sb-sections') || primary || '').split(',');
        if (group.indexOf(secId) !== -1) {
          matchedItem = it;
          break;
        }
      }
      if (!matchedItem) return;

      items.forEach(function (it) {
        it.classList.toggle('active', it === matchedItem);
      });
      subLinks.forEach(function (sl) {
        sl.classList.toggle('active', sl.getAttribute('data-sb-sub') === secId);
      });

      requestAnimationFrame(updateActivePill);
    }

    /* Desktop hover-to-expand + click-to-pin */
    sb.addEventListener('mouseenter', function () {
      if (isMobileView() || suppressHoverUntilLeave) return;
      clearTimeout(hoverCloseTimer);
      hoverOpenTimer = setTimeout(function () {
        if (!sb.classList.contains('expanded')) setExpanded(true);
      }, 360);
    });

    sb.addEventListener('mouseleave', function () {
      suppressHoverUntilLeave = false;
      hideTooltip();
      if (isMobileView()) return;
      clearTimeout(hoverOpenTimer);
      if (isPinned || (searchInp && document.activeElement === searchInp)) return;
      hoverCloseTimer = setTimeout(function () {
        setExpanded(false);
      }, 240);
    });

    if (orbBtn) {
      orbBtn.addEventListener('click', function () {
        if (isMobileView()) {
          setMobileOpen(false);
          return;
        }
        clearTimeout(hoverOpenTimer);
        clearTimeout(hoverCloseTimer);
        if (sb.classList.contains('expanded') && isPinned) {
          isPinned = false;
          suppressHoverUntilLeave = true;
          setExpanded(false);
        } else {
          isPinned = true;
          setExpanded(true);
        }
      });
    }

    if (pinBtn) {
      pinBtn.addEventListener('click', function () {
        if (isMobileView()) {
          setMobileOpen(false);
          return;
        }
        clearTimeout(hoverOpenTimer);
        clearTimeout(hoverCloseTimer);
        isPinned = false;
        suppressHoverUntilLeave = true;
        setExpanded(false);
      });
    }

    if (navTog) {
      navTog.addEventListener('click', function () {
        setMobileOpen(!sb.classList.contains('mobile-open'));
      });
    }

    if (backdrop) {
      backdrop.addEventListener('click', function () {
        setMobileOpen(false);
      });
    }

    /* Theme buttons inside sidebar */
    if (colThemeBtn) colThemeBtn.addEventListener('click', togglePortfolioTheme);
    if (dockThemeBtn) dockThemeBtn.addEventListener('click', togglePortfolioTheme);

    if (dockContactBtn) {
      dockContactBtn.addEventListener('click', function () {
        setActiveSection('contact', true);
        if (isMobileView()) setMobileOpen(false);
        setTimeout(function () {
          var nameInput = document.getElementById('name');
          if (nameInput) nameInput.focus({ preventScroll: true });
        }, 420);
      });
    }

    /* Accordion submenus */
    sb.querySelectorAll('.sb-acc-btn').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var item = btn.closest('.sb-item');
        if (!item) return;
        var willOpen = !item.classList.contains('open');
        item.classList.toggle('open', willOpen);
        btn.setAttribute('aria-expanded', String(willOpen));
        requestAnimationFrame(updateActivePill);
      });
    });

    /* Register sidebar sync & open-menu hooks for Dashboard V22 single-view mode */
    syncSidebarView = setActiveSection;
    openSidebarMenuFn = function () {
      if (isMobileView()) {
        setMobileOpen(true);
      } else {
        isPinned = true;
        setExpanded(true);
      }
    };
    setActiveSection(activeViewId, false);

    /* Sidebar item & sub-link clicks: keep desktop sidebar open while tapping tabs; close mobile overlay drawer */
    sb.querySelectorAll('.sb-link').forEach(function (link) {
      link.addEventListener('click', function () {
        var item = link.closest('.sb-item');
        var sec = item ? item.getAttribute('data-sb-section') : '';
        if (sec) setActiveSection(sec, true);
        if (isMobileView()) {
          setMobileOpen(false);
        }
      });
    });

    subLinks.forEach(function (sl) {
      sl.addEventListener('click', function () {
        var sub = sl.getAttribute('data-sb-sub');
        if (sub) setActiveSection(sub, true);
        if (isMobileView()) {
          setMobileOpen(false);
        }
      });
    });

    /* Live search filtering */
    if (searchInp) {
      searchInp.addEventListener('input', function () {
        var q = searchInp.value.trim().toLowerCase();
        var visibleCount = 0;
        items.forEach(function (it) {
          var kw = (it.getAttribute('data-sb-keywords') || '').toLowerCase();
          var text = (it.textContent || '').toLowerCase();
          var match = !q || kw.indexOf(q) !== -1 || text.indexOf(q) !== -1;
          it.classList.toggle('sb-hidden', !match);
          if (match) {
            visibleCount++;
            if (q && it.classList.contains('has-sub')) {
              it.classList.add('open');
              var acc = it.querySelector('.sb-acc-btn');
              if (acc) acc.setAttribute('aria-expanded', 'true');
            }
          }
        });
        if (emptyMsg) emptyMsg.classList.toggle('show', visibleCount === 0);
        requestAnimationFrame(updateActivePill);
      });

      searchInp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var firstVisible = sb.querySelector('.sb-item:not(.sb-hidden) .sb-link');
          if (firstVisible) {
            e.preventDefault();
            firstVisible.click();
          }
        } else if (e.key === 'Escape') {
          searchInp.value = '';
          searchInp.dispatchEvent(new Event('input'));
          searchInp.blur();
        }
      });

      searchInp.addEventListener('blur', function () {
        if (!isMobileView() && !isPinned && !sb.matches(':hover')) {
          setExpanded(false);
        }
      });
    }

    /* Keyboard shortcuts: '/' focuses search, Escape closes mobile drawer */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (sb.classList.contains('mobile-open')) {
          setMobileOpen(false);
        } else if (!isMobileView() && sb.classList.contains('expanded')) {
          isPinned = false;
          setExpanded(false);
        }
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        var tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        if (isMobileView()) {
          setMobileOpen(true);
        } else {
          isPinned = true;
          setExpanded(true);
        }
        if (searchInp) setTimeout(function () { searchInp.focus(); }, 120);
      }
    });

    /* Floating collapsed rail tooltip */
    function showTooltip(target) {
      if (!tooltip || isMobileView() || sb.classList.contains('expanded')) return;
      var text = target.getAttribute('data-sb-tip');
      if (!text) return;
      var sbRect = sb.getBoundingClientRect();
      var tRect = target.getBoundingClientRect();
      tooltip.textContent = text;
      tooltip.style.top = Math.round((tRect.top - sbRect.top) + tRect.height / 2) + 'px';
      tooltip.classList.add('show');
    }
    function hideTooltip() {
      if (tooltip) tooltip.classList.remove('show');
    }

    sb.querySelectorAll('[data-sb-tip]').forEach(function (el) {
      el.addEventListener('mouseenter', function () { showTooltip(el); });
      el.addEventListener('mouseleave', hideTooltip);
      el.addEventListener('focus', function () { showTooltip(el); });
      el.addEventListener('blur', hideTooltip);
    });

    /* Keep sidebar pill positioned cleanly on resize & transition */
    window.addEventListener('load', updateActivePill, { passive: true });
    window.addEventListener('resize', function () {
      if (!isMobileView() && sb.classList.contains('mobile-open')) {
        setMobileOpen(false);
      }
      updateActivePill();
    }, { passive: true });

    sb.addEventListener('transitionend', function (e) {
      if (e.target === sb && e.propertyName === 'width') {
        updateActivePill();
      }
    });
  })();
})();
