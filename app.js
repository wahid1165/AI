(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ========== WEBSITE LOADING ANIMATION (SNAPPY, INTERRUPTIBLE) ========== */
  (function initLoader() {
    var loader = document.getElementById('loader');
    var dismissed = false;

    function finishLoad() {
      if (dismissed) return;
      dismissed = true;
      if (loader) loader.classList.add('hidden');
      document.body.classList.add('loaded');
    }

    if (prefersReducedMotion || !loader) {
      finishLoad();
      return;
    }

    var minShowMs = 680;
    var startTime = Date.now();

    function scheduleDismiss() {
      var elapsed = Date.now() - startTime;
      var wait = Math.max(0, minShowMs - elapsed);
      setTimeout(finishLoad, wait);
    }

    if (document.readyState === 'complete') {
      scheduleDismiss();
    } else {
      window.addEventListener('load', scheduleDismiss, { once: true });
      setTimeout(finishLoad, 1100);
    }

    loader.addEventListener('click', finishLoad);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !dismissed) finishLoad();
    });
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

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* noop */ }
    });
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
      var dotColor = isDark ? 'rgba(255,69,0,0.42)' : 'rgba(255,69,0,0.22)';
      var lineAlpha = isDark ? 0.065 : 0.04;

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
            ctx.strokeStyle = 'rgba(255,69,0,' + ((1 - dist / maxDist) * lineAlpha).toFixed(4) + ')';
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

  function computeBounds() {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    sectionBounds = navLinks.map(function (link) {
      var id = link.getAttribute('href').slice(1);
      var el = document.getElementById(id);
      return el ? { el: el, link: link, top: el.offsetTop, bottom: el.offsetTop + el.offsetHeight } : null;
    }).filter(Boolean);
  }
  computeBounds();
  window.addEventListener('resize', computeBounds, { passive: true });
  window.addEventListener('load', computeBounds, { passive: true });

  var scrollTicking = false;
  function onScrollFrame() {
    var y = window.scrollY;
    if (scrollProgress) {
      scrollProgress.style.width = Math.min(100, (y / maxScroll) * 100) + '%';
    }
    if (navbar) navbar.classList.toggle('scrolled', y > 50);
    if (btt) btt.classList.toggle('vis', y > 400);

    var pos = y + 150;
    for (var i = 0; i < sectionBounds.length; i++) {
      var s = sectionBounds[i];
      if (pos >= s.top && pos < s.bottom) {
        navLinks.forEach(function (l) { l.classList.remove('active'); });
        s.link.classList.add('active');
        break;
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

  /* ========== MOBILE MENU ========== */
  var navTog = document.getElementById('nav-tog');
  var navMenu = document.getElementById('nav-menu');
  if (navTog && navMenu) {
    function setMenuOpen(open) {
      navTog.classList.toggle('on', open);
      navMenu.classList.toggle('active', open);
      navTog.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    }
    navTog.addEventListener('click', function () {
      setMenuOpen(!navMenu.classList.contains('active'));
    });
    navMenu.querySelectorAll('.nav-link').forEach(function (link) {
      link.addEventListener('click', function () { setMenuOpen(false); });
    });
  }

  /* ========== SMOOTH ANCHORS ========== */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') {
        e.preventDefault();
        return;
      }
      var el = document.querySelector(targetId);
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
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
        projectCards.forEach(function (card) {
          var show = cat === 'all' || card.getAttribute('data-cat') === cat;
          card.classList.toggle('proj-hidden', !show);
          if (show) {
            card.style.setProperty('--delay', (Math.min(visibleIdx, 5) * 40) + 'ms');
            card.classList.add('revealed');
            visibleIdx++;
          }
        });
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
        'Name: ' + nameVal,
        'Email: ' + emailVal,
        'Subject: ' + subjectVal,
        'Message: ' + msgVal
      ].join('\n');

      var waUrl = 'https://wa.me/919431935586?text=' + encodeURIComponent(text);
      window.open(waUrl, '_blank', 'noopener,noreferrer');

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
})();
