/* ═══════════════════════════════════════════
   ISSAKA HAMDAN — PORTFOLIO SCRIPT

   Motion architecture
   ───────────────────
   Everything that moves runs off ONE requestAnimationFrame loop
   (see FRAME LOOP). Competing rAF loops drift apart and each one
   forces its own style recalculation, which is what makes a page
   feel choppy even at 60fps.

   Positions are eased with `damp()` rather than a fixed lerp, so
   the motion lands identically on a 60Hz and a 144Hz screen.

   Per frame the loop only WRITES to the DOM. Every layout read
   (offsetTop, getBoundingClientRect) happens in `measure()`, which
   runs on load and on resize — never inside the loop.
═══════════════════════════════════════════ */

(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  /* ─── MOTION PREFERENCES ───
     Reduced motion switches off the eased scroll, the parallax and
     the pointer easing; the site still works, it just stops gliding. */
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var prefersReduced = reduceQuery.matches;

  /* Whether there is a mouse is decided by WATCHING THE INPUT, not by
     asking a media query. A touchscreen laptop driven with a mouse
     reports `pointer: coarse` and even `any-pointer: fine = false`, so
     gating on the query alone strips the cursor, the tilt and the
     magnets from a perfectly ordinary desktop visitor.

     The query is only the opening guess; the first real mouse event
     settles it, and a touch settles it the other way. */
  var pointerFine = window.matchMedia('(any-pointer: fine)').matches;

  function setPointerFine(fine) {
    if (pointerFine === fine) return;
    pointerFine = fine;
    root.classList.toggle('has-pointer', fine);
  }

  root.classList.toggle('has-pointer', pointerFine);

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse') setPointerFine(true);
  }, { passive: true });

  window.addEventListener('touchstart', function () {
    setPointerFine(false);
  }, { passive: true });

  /* ═══════════════════════════════════════════
     FRAME LOOP
  ═══════════════════════════════════════════ */
  var tasks = [];
  var lastFrame = performance.now();

  function addTask(fn) { tasks.push(fn); }

  function frame(now) {
    // Clamped so a backgrounded tab doesn't resume with a huge dt
    // and teleport everything.
    var dt = Math.min((now - lastFrame) / 1000, 0.1);
    lastFrame = now;
    for (var i = 0; i < tasks.length; i++) tasks[i](dt, now);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  /* Frame-rate independent easing. `lambda` is how fast the value
     chases its target, in units per second — higher is snappier. */
  function damp(current, target, lambda, dt) {
    return target + (current - target) * Math.exp(-lambda * dt);
  }

  function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }

  /* ═══════════════════════════════════════════
     CACHED MEASUREMENTS
     Read the layout here, never in the frame loop.
  ═══════════════════════════════════════════ */
  var viewH = window.innerHeight;
  var maxScroll = 0;
  var sectionTops = [];
  var parallaxItems = [];
  // Hero box in DOCUMENT space, so the tilt can work out where the
  // pointer is relative to it without reading layout every frame.
  var heroBox = { left: 0, top: 0, w: 0, h: 0 };

  function measure() {
    viewH = window.innerHeight;
    maxScroll = Math.max(0, document.documentElement.scrollHeight - viewH);

    sectionTops = [];
    document.querySelectorAll('section[id]').forEach(function (sec) {
      sectionTops.push({ id: sec.id, top: sec.offsetTop });
    });

    var hero = document.getElementById('hero');
    if (hero) {
      var hr = hero.getBoundingClientRect();
      heroBox = { left: hr.left, top: hr.top + window.scrollY, w: hr.width, h: hr.height };
    }

    for (var i = 0; i < parallaxItems.length; i++) {
      var it = parallaxItems[i];
      // offsetParent is null for display:none (the avatar on mobile).
      it.enabled = it.el.offsetParent !== null;
      if (!it.enabled) { it.el.style.transform = ''; continue; }
      // Subtract the shift already applied, or the resting position
      // would drift a little further every time we re-measure.
      var rect = it.el.getBoundingClientRect();
      it.top = rect.top + window.scrollY - it.y;
      it.height = rect.height;
    }
  }

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measure, 150);
  });

  /* ═══════════════════════════════════════════
     EASED SCROLL
     The wheel no longer moves the page directly: it moves a target,
     and the page glides toward it. Native scrolling stays intact —
     the scrollbar, keyboard, find-in-page and anchors all still work,
     and anything that scrolls us from outside resyncs the target.
  ═══════════════════════════════════════════ */
  var scrollTarget = window.scrollY;
  var scrollCurrent = scrollTarget;
  // Armed by the first wheel event, for the same reason as the pointer
  // above: a wheel means a mouse or a trackpad, and touch scrolling
  // never produces one. No guessing, and nothing to get wrong.
  var smoothOn = false;
  var lastApplied = -1;

  function menuIsOpen() {
    return document.body.style.overflow === 'hidden';
  }

  function applyScroll(y) {
    lastApplied = y;
    window.scrollTo(0, y);
  }

  function wheelDelta(e) {
    var d = e.deltaY;
    if (e.deltaMode === 1) d *= 16;         // lines
    else if (e.deltaMode === 2) d *= viewH; // pages
    return d;
  }

  window.addEventListener('wheel', function (e) {
    if (prefersReduced || e.ctrlKey || menuIsOpen()) return;
    // A long message in the textarea scrolls itself; swallowing the
    // wheel there would trap the visitor's text out of reach.
    var t = e.target;
    if (t && t.tagName === 'TEXTAREA' && t.scrollHeight > t.clientHeight) return;

    if (!smoothOn) {
      smoothOn = true;
      root.classList.add('has-eased-scroll');
      scrollTarget = scrollCurrent = window.scrollY;
    }

    e.preventDefault();
    scrollTarget = clamp(scrollTarget + wheelDelta(e), 0, maxScroll);
  }, { passive: false });

  var KEY_STEP = 90;
  window.addEventListener('keydown', function (e) {
    if (!smoothOn || menuIsOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;

    var next = null;
    switch (e.key) {
      case 'ArrowDown': next = scrollTarget + KEY_STEP; break;
      case 'ArrowUp': next = scrollTarget - KEY_STEP; break;
      case 'PageDown': next = scrollTarget + viewH * 0.9; break;
      case 'PageUp': next = scrollTarget - viewH * 0.9; break;
      case 'Home': next = 0; break;
      case 'End': next = maxScroll; break;
      case ' ': next = scrollTarget + (e.shiftKey ? -1 : 1) * viewH * 0.9; break;
      default: return;
    }
    e.preventDefault();
    scrollTarget = clamp(next, 0, maxScroll);
  });

  /* Anything that scrolls the page without going through the target —
     a scrollbar drag, find-in-page, a focus jump — resyncs it, so the
     glide never fights the browser. */
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    if (!smoothOn || Math.abs(y - lastApplied) > 2) {
      scrollTarget = y;
      scrollCurrent = y;
    }
    if (!smoothOn) onScroll(y);
  }, { passive: true });

  addTask(function (dt) {
    if (!smoothOn) return;
    var d = scrollTarget - scrollCurrent;
    if (Math.abs(d) < 0.06) {
      if (scrollCurrent !== scrollTarget) {
        scrollCurrent = scrollTarget;
        applyScroll(scrollCurrent);
        onScroll(scrollCurrent);
      }
      return;
    }
    scrollCurrent = damp(scrollCurrent, scrollTarget, 7.4, dt);
    applyScroll(scrollCurrent);
    onScroll(scrollCurrent);
  });

  function scrollToY(y) {
    y = clamp(y, 0, maxScroll);
    if (smoothOn) scrollTarget = y;
    else window.scrollTo({ top: y, behavior: prefersReduced ? 'auto' : 'smooth' });
  }

  /* ─── SCROLL VELOCITY ───
     Pixels per second, smoothed. Registered before anything that
     reads it, because tasks run in the order they were added. */
  var scrollVel = 0;
  var prevScrollY = scrollTarget;

  addTask(function (dt) {
    if (dt <= 0) return;
    var y = smoothOn ? scrollCurrent : window.scrollY;
    scrollVel = damp(scrollVel, (y - prevScrollY) / dt, 10, dt);
    prevScrollY = y;
  });

  /* ─── ANCHORS ─── */
  var NAV_H = 64;
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var id = this.getAttribute('href');
      if (id === '#') return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      scrollToY(el.getBoundingClientRect().top + window.scrollY - NAV_H - 24);
    });
  });

  /* ═══════════════════════════════════════════
     SCROLL-DRIVEN CHROME
     Progress bar, navbar state, active link. Driven from the eased
     position so they move with the page rather than a frame behind it.
  ═══════════════════════════════════════════ */
  var progressBar = document.getElementById('progressBar');
  var navbar = document.getElementById('navbar');
  var navAnchors = document.querySelectorAll('.nav-links a');
  var lastActive = '';
  var navScrolled = false;

  function onScroll(y) {
    // scaleX instead of width: a transform is composited, a width
    // change relayouts the bar on every frame.
    if (progressBar) {
      progressBar.style.transform = 'scaleX(' + (maxScroll > 0 ? y / maxScroll : 0) + ')';
    }

    if (navbar) {
      var scrolled = y > 40;
      if (scrolled !== navScrolled) {
        navScrolled = scrolled;
        navbar.classList.toggle('scrolled', scrolled);
      }
    }

    var current = '';
    for (var i = 0; i < sectionTops.length; i++) {
      if (y >= sectionTops[i].top - 120) current = sectionTops[i].id;
    }
    if (current !== lastActive) {
      lastActive = current;
      navAnchors.forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('href') === '#' + current);
      });
    }

    // Sweep for sections a jump carried past the viewport. Throttled,
    // and it switches itself off for good once nothing is left hidden.
    if (revealPending || wordPending) {
      var now = performance.now();
      if (now - lastSweep > 400) {
        lastSweep = now;
        revealPassed();
      }
      // The throttle can swallow the very last scroll event, and no
      // further one is coming — so always finish with one more pass
      // once the page has come to rest.
      clearTimeout(sweepTimer);
      sweepTimer = setTimeout(revealPassed, 260);
    }
  }

  /* ═══════════════════════════════════════════
     PARALLAX
     Two slow layers only — the oversized section numerals and the
     hero schematic. Enough to give the page depth as it scrolls,
     not enough to read as an effect.
  ═══════════════════════════════════════════ */
  function registerParallax(selector, range) {
    document.querySelectorAll(selector).forEach(function (el) {
      parallaxItems.push({ el: el, range: range, top: 0, height: 0, y: 0, enabled: true });
    });
  }

  if (!prefersReduced) {
    registerParallax('.section-bg-num', 90);
    // The schematic, not its wrapper: the wrapper's transform is the
    // entrance animation, and an inline one would overwrite it.
    registerParallax('.hero-avatar', -34);
  }

  addTask(function (dt) {
    if (!parallaxItems.length) return;
    var y = smoothOn ? scrollCurrent : window.scrollY;
    for (var i = 0; i < parallaxItems.length; i++) {
      var it = parallaxItems[i];
      if (!it.enabled) continue;
      // 0 when the element's bottom enters the viewport, 1 when its
      // top leaves it — so the shift is symmetrical around centre.
      var span = viewH + it.height;
      var progress = span > 0 ? (y + viewH - it.top) / span : 0.5;
      var target = (clamp(progress, 0, 1) - 0.5) * it.range;
      it.y = damp(it.y, target, 12, dt);
      it.el.style.transform = 'translate3d(0, ' + it.y.toFixed(2) + 'px, 0)';
    }
  });

  /* ═══════════════════════════════════════════
     HERO EXIT
     The opening copy drifts up and fades as the page leaves it, so
     the first section arrives over something that has already
     stepped back instead of over a wall of text sliding away.
  ═══════════════════════════════════════════ */
  var heroContent = document.querySelector('.hero-content');

  if (heroContent && !prefersReduced) {
    var heroP = -1;

    addTask(function () {
      var y = smoothOn ? scrollCurrent : window.scrollY;
      var p = clamp(y / (viewH * 0.85), 0, 1);
      if (Math.abs(p - heroP) < 0.0015) return;
      heroP = p;
      heroContent.style.transform = 'translate3d(0, ' + (p * 80).toFixed(1) + 'px, 0)';
      heroContent.style.opacity = (1 - p * 0.95).toFixed(3);
    });
  }

  /* ═══════════════════════════════════════════
     HERO CARD TILT
     The card answers the pointer anywhere in the hero, not only
     over itself — you steer it from across the section, which is
     what makes it feel like an object in the room rather than a
     hover state.

     No listener of its own and no layout read per frame: the
     pointer position is already tracked for the cursor, and the
     hero's box is cached in measure().
  ═══════════════════════════════════════════ */
  var avatar3d = document.getElementById('avatar3d');

  if (avatar3d && !prefersReduced) {
    var tilt = { rx: 0, ry: 0, targetRx: 0, targetRy: 0 };

    addTask(function (dt) {
      if (pointerFine && heroBox.h > 0) {
        var y = smoothOn ? scrollCurrent : window.scrollY;
        var cx = heroBox.left + heroBox.w / 2;
        var cy = heroBox.top - y + heroBox.h / 2;
        tilt.targetRy = clamp((mouseX - cx) / (heroBox.w / 2), -1, 1) * 13;
        tilt.targetRx = -clamp((mouseY - cy) / (heroBox.h / 2), -1, 1) * 9;
      } else {
        tilt.targetRx = 0;
        tilt.targetRy = 0;
      }

      tilt.rx = damp(tilt.rx, tilt.targetRx, 5.5, dt);
      tilt.ry = damp(tilt.ry, tilt.targetRy, 5.5, dt);
      avatar3d.style.transform =
        'rotateX(' + tilt.rx.toFixed(2) + 'deg) rotateY(' + tilt.ry.toFixed(2) + 'deg)';
    });
  }

  /* ═══════════════════════════════════════════
     MARQUEE
     Driven here rather than by keyframes so the strip can carry the
     page's scroll velocity and turn around with it. At rest it
     still creeps along on its own.
  ═══════════════════════════════════════════ */
  (function initMarquee() {
    var content = document.querySelector('.marquee-content');
    var wrap = document.querySelector('.marquee-wrap');
    if (!content || prefersReduced) return;

    var BASE = 38;        // px/s at rest
    var VEL_GAIN = 0.34;  // how much of the scroll speed it borrows
    var VEL_CAP = 820;

    var x = 0;
    var half = 0;
    var dir = 1;
    var speed = BASE;
    var paused = false;

    // The list is duplicated in the markup, so one copy is half the
    // track: wrapping at that point is seamless.
    function measureTrack() { half = content.scrollWidth / 2; }

    if (wrap) {
      wrap.addEventListener('mouseenter', function () { paused = true; });
      wrap.addEventListener('mouseleave', function () { paused = false; });
    }

    addTask(function (dt) {
      if (!half) return;
      if (scrollVel > 6) dir = 1;
      else if (scrollVel < -6) dir = -1;

      var target = paused ? 0 : BASE + Math.min(Math.abs(scrollVel) * VEL_GAIN, VEL_CAP);
      speed = damp(speed, target, 5, dt);

      x -= dir * speed * dt;
      if (x <= -half) x += half;
      else if (x >= 0) x -= half;

      content.style.transform = 'translate3d(' + x.toFixed(2) + 'px, 0, 0)';
    });

    measureTrack();
    window.addEventListener('load', measureTrack);
    window.addEventListener('resize', function () { setTimeout(measureTrack, 160); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureTrack);
  })();

  /* ═══════════════════════════════════════════
     LOADER
  ═══════════════════════════════════════════ */
  var readyCallbacks = [];
  var isReady = false;

  function markReady() {
    if (isReady) return;
    isReady = true;
    root.classList.add('is-ready');
    readyCallbacks.forEach(function (fn) { fn(); });
    readyCallbacks.length = 0;
  }

  function whenReady(fn) {
    if (isReady) fn();
    else readyCallbacks.push(fn);
  }

  (function initLoader() {
    var loader = document.getElementById('loader');
    var fill = document.getElementById('loaderFill');
    var pct = document.getElementById('loaderPct');

    if (!loader) { markReady(); return; }

    var DURATION = 1400;
    var start = performance.now();
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      loader.classList.add('done');
      // The hero rises as the loader lifts, so the two movements read
      // as one gesture instead of a cut.
      markReady();
      loader.addEventListener('transitionend', function () {
        loader.remove();
      }, { once: true });
      // transitionend never fires on a page that was backgrounded
      // mid-transition, and a loader left in the DOM covers the site.
      setTimeout(function () {
        if (loader.parentNode) loader.remove();
      }, 1500);
    }

    // The progress bar is driven by rAF, which a background tab stops
    // dead. This timer does not care, so the loader always lifts.
    setTimeout(finish, 2600);

    function tick(now) {
      if (finished) return;
      var elapsed = Math.min(now - start, DURATION);
      var progress = Math.round((elapsed / DURATION) * 100);
      if (fill) fill.style.width = progress + '%';
      if (pct) pct.textContent = progress + '%';
      if (elapsed < DURATION) requestAnimationFrame(tick);
      else setTimeout(finish, 180);
    }

    requestAnimationFrame(tick);
  })();

  /* ═══════════════════════════════════════════
     BLUEPRINT SELF-DRAW

     The schematic draws itself, line by line, in the order the
     drawing is built: frame, then brackets, then the circles, then
     the dimensions. Every stroke is turned into a dashed line whose
     single dash is exactly as long as the stroke, offset out of
     sight — pulling the offset back to zero walks the dash into
     view, which reads as a pen travelling along the line.

     Elements inside <defs> are skipped: the grid pattern is stamped
     hundreds of times and would animate as one impossible stroke.
  ═══════════════════════════════════════════ */
  (function initBlueprintDraw() {
    var svg = document.querySelector('.avatar-schematic');
    if (!svg || prefersReduced) return;

    var drawable = [];

    svg.querySelectorAll('rect, circle, line, path').forEach(function (el) {
      if (el.closest('defs')) return;
      if (el.classList.contains('schem-scan') || el.classList.contains('schem-scan-glow')) return;

      var stroke = el.getAttribute('stroke');
      if (!stroke || stroke === 'none') return;

      var len;
      try { len = el.getTotalLength(); } catch (e) { return; }
      if (!len || !isFinite(len)) return;

      el.style.strokeDasharray = len;
      el.style.strokeDashoffset = len;
      drawable.push(el);
    });

    whenReady(function () {
      drawable.forEach(function (el, i) {
        el.style.transition = 'stroke-dashoffset 1s var(--ease-expo) ' + (260 + i * 40) + 'ms';
        el.style.strokeDashoffset = '0';
      });
    });
  })();

  /* ═══════════════════════════════════════════
     CANVAS — DEPTH SPHERES + PARTICLE NETWORK

     Two layers in one canvas, behind everything, folded into the
     shared loop and paused when the tab is hidden.

     The spheres are drawn as radial gradients rather than blurred
     DOM elements. A blurred div is a separate composited layer the
     GPU re-blurs whenever anything above it moves; nine of them cost
     more than the rest of the page put together. A gradient costs
     one fill and blurs for free, because a gradient IS the blur.

     Each sphere carries a `depth`: near ones are bigger, more
     opaque, and slide further as the page scrolls. That difference
     in rate is the whole illusion — size alone reads as flat.
  ═══════════════════════════════════════════ */
  (function initCanvas() {
    var canvas = document.getElementById('bgCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W, H, particles, spheres;
    var mouse = { x: -999, y: -999 };
    var MAX_DIST = 140;
    var MOUSE_RADIUS = 180;

    // Sand and terracotta, the two accents of the palette.
    var TINTS = [
      { r: 198, g: 164, b: 102 },
      { r: 164, g: 85, b: 47 }
    ];

    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    }

    function makeParticles() {
      var count = Math.max(30, Math.min(70, Math.floor(W * H / 16000)));
      particles = Array.from({ length: count }, function () {
        return {
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: Math.random() * 1.2 + 0.4
        };
      });
    }

    function makeSpheres() {
      // Few and large beats many and small: these are meant to read
      // as out-of-focus mass, not as confetti.
      var count = W < 700 ? 5 : 8;
      spheres = [];
      for (var i = 0; i < count; i++) {
        var depth = 0.18 + Math.random() * 0.82;
        spheres.push({
          x: Math.random(),                       // fraction of width
          y: Math.random() * 2.2,                 // in viewport heights
          depth: depth,
          radius: (46 + Math.random() * 120) * (0.5 + depth),
          tint: TINTS[i % TINTS.length],
          phase: Math.random() * Math.PI * 2,
          speed: 0.12 + Math.random() * 0.22
        });
      }
    }

    function drawSpheres(now, scrollY) {
      for (var i = 0; i < spheres.length; i++) {
        var s = spheres[i];
        var t = now / 1000;

        // Nearer spheres travel further against the scroll.
        var band = H * 2.2 + s.radius * 2;
        var y = s.y * H - scrollY * s.depth * 0.45 + Math.sin(t * s.speed + s.phase) * 18;
        y = ((y + s.radius) % band + band) % band - s.radius;

        var x = s.x * W + Math.cos(t * s.speed * 0.8 + s.phase) * 26;
        var r = s.radius;
        if (y + r < 0 || y - r > H) continue;

        var c = s.tint;
        var a = 0.085 + s.depth * 0.085;

        // Body. The alpha is held most of the way out and only
        // dropped near the rim: fade it evenly from the centre and
        // the shape reads as a cloud, not as a ball.
        var body = ctx.createRadialGradient(x - r * 0.22, y - r * 0.26, r * 0.05, x, y, r);
        body.addColorStop(0, 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a.toFixed(3) + ')');
        body.addColorStop(0.72, 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + (a * 0.72).toFixed(3) + ')');
        body.addColorStop(0.92, 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + (a * 0.26).toFixed(3) + ')');
        body.addColorStop(1, 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',0)');
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        // Highlight up and to the left: this is what turns a soft
        // disc into something the eye reads as a lit sphere.
        var hr = r * 0.5;
        var hx = x - r * 0.3;
        var hy = y - r * 0.34;
        var hi = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
        hi.addColorStop(0, 'rgba(255,255,255,' + (0.40 + s.depth * 0.26).toFixed(3) + ')');
        hi.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hi;
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function draw(dt, now) {
      if (document.hidden) return;
      // Normalised to a 60fps step so the drift speed is the same on
      // a 144Hz screen as it is on a 60Hz one.
      var step = Math.min(dt * 60, 3);
      ctx.clearRect(0, 0, W, H);

      if (!prefersReduced) {
        drawSpheres(now, smoothOn ? scrollCurrent : window.scrollY);
      }

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];

        var mdx = p.x - mouse.x;
        var mdy = p.y - mouse.y;
        var md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < MOUSE_RADIUS && md > 0) {
          var force = (1 - md / MOUSE_RADIUS) * 0.4;
          p.vx += (mdx / md) * force * 0.015 * step;
          p.vy += (mdy / md) * force * 0.015 * step;
        }

        p.x += p.vx * step;
        p.y += p.vy * step;
        p.vx *= Math.pow(0.994, step);
        p.vy *= Math.pow(0.994, step);

        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(164, 85, 47, 0.26)';
        ctx.fill();

        for (var j = i + 1; j < particles.length; j++) {
          var q = particles[j];
          var dx = p.x - q.x;
          var dy = p.y - q.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < MAX_DIST) {
            var alpha = (1 - d / MAX_DIST) * 0.16;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = 'rgba(164, 85, 47, ' + alpha + ')';
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
    }

    window.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });

    window.addEventListener('resize', function () {
      resize();
      makeParticles();
      makeSpheres();
    });

    resize();
    makeParticles();
    makeSpheres();
    addTask(draw);
  })();

  /* ═══════════════════════════════════════════
     CUSTOM CURSOR
  ═══════════════════════════════════════════ */
  var cursor = document.getElementById('cursor');
  var cursorRing = document.getElementById('cursorRing');
  var mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
  var dotX = mouseX, dotY = mouseY;
  var ringX = mouseX, ringY = mouseY;

  document.addEventListener('mousemove', function (e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  if (cursor || cursorRing) {
    addTask(function (dt) {
      if (!pointerFine) return;
      // Two chase speeds: the dot all but keeps up with the pointer,
      // the ring drifts in behind it.
      dotX = damp(dotX, mouseX, 34, dt);
      dotY = damp(dotY, mouseY, 34, dt);
      ringX = damp(ringX, mouseX, 9, dt);
      ringY = damp(ringY, mouseY, 9, dt);
      if (cursor) {
        cursor.style.transform = 'translate3d(' + dotX.toFixed(2) + 'px, ' + dotY.toFixed(2) + 'px, 0) translate(-50%, -50%)';
      }
      if (cursorRing) {
        cursorRing.style.transform = 'translate3d(' + ringX.toFixed(2) + 'px, ' + ringY.toFixed(2) + 'px, 0) translate(-50%, -50%)';
      }
    });
  }

  document.querySelectorAll('a, button, .project-card, .skill-category, .skill-tag').forEach(function (el) {
    el.addEventListener('mouseenter', function () {
      if (cursor) cursor.classList.add('hover');
      if (cursorRing) cursorRing.classList.add('hover');
    });
    el.addEventListener('mouseleave', function () {
      if (cursor) cursor.classList.remove('hover');
      if (cursorRing) cursorRing.classList.remove('hover');
    });
  });

  /* ═══════════════════════════════════════════
     NAVBAR
  ═══════════════════════════════════════════ */
  var navToggle = document.getElementById('navToggle');
  var navLinks = document.getElementById('navLinks');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    navLinks.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* ═══════════════════════════════════════════
     SCROLL REVEAL
     Elements that come into view together are staggered by their
     order in the batch, so a row of cards arrives as a cascade.
     An authored .reveal-delay-* class wins over the automatic one.
  ═══════════════════════════════════════════ */
  var STAGGER = 90;
  var revealEls = [];
  var revealPending = 0;
  var lastSweep = 0;
  var sweepTimer = null;

  function showReveal(el, delay) {
    if (el.classList.contains('visible')) return;
    revealPending--;
    if (delay && !/reveal-delay-/.test(el.className)) {
      el.style.transitionDelay = delay + 'ms';
    }
    el.classList.add('visible');

    // will-change is a promise to the compositor, not a decoration —
    // holding it after the animation wastes a layer per element.
    el.addEventListener('transitionend', function () {
      el.style.willChange = 'auto';
      el.style.transitionDelay = '';
    }, { once: true });

    if (el.closest('#about')) {
      document.querySelectorAll('.lang-fill').forEach(function (fill) {
        fill.style.width = fill.getAttribute('data-width') + '%';
      });
    }
    revealObserver.unobserve(el);
  }

  var revealObserver = new IntersectionObserver(function (entries) {
    var batch = entries.filter(function (e) { return e.isIntersecting; });

    batch.sort(function (a, b) {
      return a.boundingClientRect.top - b.boundingClientRect.top;
    });

    batch.forEach(function (entry, i) {
      showReveal(entry.target, i * STAGGER);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -12% 0px' });

  /* Jumping to an anchor can carry whole sections past the viewport
     without the observers ever sampling them as visible, which would
     leave them blank on the way back — and a split heading left
     behind stays hidden behind its own masks. Anything now above the
     fold has been "seen" by definition, so show it outright. */
  /* A couple of pixels of slack, because sub-pixel layout is real:
     an element can come to rest with its bottom edge 0.24px below the
     fold — far too thin for the observer's threshold to fire, and not
     quite "past" either. Nothing arriving from below is ever within
     2px of the top, so the slack costs nothing. */
  var EDGE = 2;

  function revealPassed() {
    var i, el;

    for (i = 0; i < revealEls.length; i++) {
      el = revealEls[i];
      if (el.classList.contains('visible')) continue;
      if (el.getBoundingClientRect().bottom <= EDGE) showReveal(el, 0);
    }

    for (i = 0; i < wordEls.length; i++) {
      el = wordEls[i];
      if (el.classList.contains('words-in')) continue;
      if (el.getBoundingClientRect().bottom <= EDGE) showWords(el);
    }
  }

  // Held back until the loader lifts, so nothing animates in behind it.
  whenReady(function () {
    revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    revealPending = revealEls.length;
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  });

  /* ═══════════════════════════════════════════
     MASKED WORD REVEAL

     Display headings are rebuilt word by word, each word inside its
     own overflow box, then raised in reading order as the heading
     comes into view.

     Only TEXT NODES are replaced, so inline markup survives intact —
     the <br> in the contact headline still breaks the line, and the
     <span> around "Build" keeps its colour.
  ═══════════════════════════════════════════ */
  var wordEls = [];
  var wordPending = 0;
  var wordObserver = null;

  function splitWords(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    textNodes.forEach(function (node) {
      if (!node.nodeValue.trim()) return;
      var frag = document.createDocumentFragment();
      // Keeping the whitespace as its own node is what lets the
      // heading wrap normally — words in inline-blocks otherwise run
      // together into one unbreakable string.
      node.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (!part.trim()) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        var mask = document.createElement('span');
        mask.className = 'wmask';
        var inner = document.createElement('span');
        inner.className = 'winner';
        inner.textContent = part;
        mask.appendChild(inner);
        frag.appendChild(mask);
      });
      node.parentNode.replaceChild(frag, node);
    });

    // Stagger by line, then by position within the line, so a
    // three-line headline arrives line after line rather than as one
    // flat sweep. Lines are read off the laid-out boxes.
    var words = el.querySelectorAll('.wmask');
    var line = -1;
    var lineTop = null;
    var indexInLine = 0;

    for (var i = 0; i < words.length; i++) {
      var top = Math.round(words[i].getBoundingClientRect().top);
      if (lineTop === null || Math.abs(top - lineTop) > 4) {
        lineTop = top;
        line++;
        indexInLine = 0;
      }
      var inner = words[i].firstChild;
      inner.style.transitionDelay = (line * 110 + indexInLine * 34) + 'ms';
      indexInLine++;
    }
  }

  function showWords(el) {
    if (el.classList.contains('words-in')) return;
    wordPending--;
    el.classList.add('words-in');
    if (wordObserver) wordObserver.unobserve(el);
  }

  if (!prefersReduced) {
    wordObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) showWords(entry.target);
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });

    whenReady(function () {
      wordEls = Array.prototype.slice.call(
        document.querySelectorAll('.section-title, .contact-headline')
      );
      wordPending = wordEls.length;
      wordEls.forEach(function (el) {
        splitWords(el);
        wordObserver.observe(el);
      });
    });
  }

  /* ═══════════════════════════════════════════
     NAV LINK WIPE
     Each label gets a copy of itself stacked directly below, inside
     a one-line window. Hover slides the pair up.
  ═══════════════════════════════════════════ */
  document.querySelectorAll('.nav-links a:not(.nav-cta)').forEach(function (a) {
    var text = a.textContent.trim();
    if (!text) return;
    var wipe = document.createElement('span');
    wipe.className = 'wipe';
    var inner = document.createElement('span');
    inner.className = 'wipe-i';
    // The copy is drawn by CSS from this attribute, so the duplicated
    // text is never read out twice by a screen reader.
    inner.setAttribute('data-t', text);
    inner.textContent = text;
    wipe.appendChild(inner);
    a.textContent = '';
    a.appendChild(wipe);
  });

  /* ═══════════════════════════════════════════
     COUNT-UP STATS
  ═══════════════════════════════════════════ */
  var statsObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      var target = parseFloat(el.getAttribute('data-count'));
      var isDecimal = el.getAttribute('data-decimal') === 'true';
      var suffix = el.getAttribute('data-suffix') || '';
      var duration = 1800;
      var startTime = null;

      function step(now) {
        if (!startTime) startTime = now;
        var elapsed = Math.min(now - startTime, duration);
        // Quintic ease-out: a long, slow landing on the final figure.
        var eased = 1 - Math.pow(1 - elapsed / duration, 5);
        var current = target * eased;
        el.textContent = isDecimal ? current.toFixed(1) : Math.floor(current) + suffix;
        if (elapsed < duration) {
          requestAnimationFrame(step);
        } else {
          el.textContent = isDecimal ? target.toFixed(1) : target + suffix;
        }
      }

      requestAnimationFrame(step);
      statsObserver.unobserve(el);
    });
  }, { threshold: 0.5 });

  whenReady(function () {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      statsObserver.observe(el);
    });
  });

  /* ═══════════════════════════════════════════
     3D CARD TILT
     The angles are eased in the shared loop rather than written
     straight from the mouse event — the pointer sets a target, the
     card catches up. A CSS transition cannot do this: it restarts on
     every mousemove and stutters.
  ═══════════════════════════════════════════ */
  if (!prefersReduced) {
    document.querySelectorAll('.tilt-card').forEach(function (card) {
      var st = { rx: 0, ry: 0, z: 0, targetRx: 0, targetRy: 0, targetZ: 0, live: false };

      card.addEventListener('mousemove', function (e) {
        if (!pointerFine) return;
        var rect = card.getBoundingClientRect();
        var cx = rect.width / 2;
        var cy = rect.height / 2;
        st.targetRy = ((e.clientX - rect.left - cx) / cx) * 5.5;
        st.targetRx = -((e.clientY - rect.top - cy) / cy) * 5.5;
        st.targetZ = 10;
        st.live = true;
      });

      card.addEventListener('mouseleave', function () {
        st.targetRx = 0;
        st.targetRy = 0;
        st.targetZ = 0;
      });

      addTask(function (dt) {
        if (!st.live) return;
        st.rx = damp(st.rx, st.targetRx, 11, dt);
        st.ry = damp(st.ry, st.targetRy, 11, dt);
        st.z = damp(st.z, st.targetZ, 11, dt);

        var settled = Math.abs(st.rx - st.targetRx) < 0.004 &&
                      Math.abs(st.ry - st.targetRy) < 0.004 &&
                      Math.abs(st.z - st.targetZ) < 0.004;
        if (settled) {
          st.rx = st.targetRx;
          st.ry = st.targetRy;
          st.z = st.targetZ;
          st.live = st.targetZ !== 0;
          if (!st.live) { card.style.transform = ''; return; }
        }

        card.style.transform = 'perspective(1200px) rotateX(' + st.rx.toFixed(3) +
          'deg) rotateY(' + st.ry.toFixed(3) + 'deg) translateZ(' + st.z.toFixed(2) + 'px)';
      });
    });
  }

  /* ═══════════════════════════════════════════
     MAGNETIC BUTTONS
  ═══════════════════════════════════════════ */
  if (!prefersReduced) {
    document.querySelectorAll('.magnetic').forEach(function (btn) {
      var st = { x: 0, y: 0, tx: 0, ty: 0, live: false };

      btn.addEventListener('mousemove', function (e) {
        if (!pointerFine) return;
        var rect = btn.getBoundingClientRect();
        st.tx = (e.clientX - rect.left - rect.width / 2) * 0.28;
        st.ty = (e.clientY - rect.top - rect.height / 2) * 0.32;
        st.live = true;
      });

      btn.addEventListener('mouseleave', function () {
        st.tx = 0;
        st.ty = 0;
      });

      addTask(function (dt) {
        if (!st.live) return;
        // Slower on the way back than on the way in, which is what
        // makes the button feel weighted rather than springy.
        var lambda = (st.tx === 0 && st.ty === 0) ? 8 : 16;
        st.x = damp(st.x, st.tx, lambda, dt);
        st.y = damp(st.y, st.ty, lambda, dt);

        if (Math.abs(st.x - st.tx) < 0.05 && Math.abs(st.y - st.ty) < 0.05) {
          st.x = st.tx;
          st.y = st.ty;
          st.live = st.tx !== 0 || st.ty !== 0;
          if (!st.live) { btn.style.transform = ''; return; }
        }

        btn.style.transform = 'translate3d(' + st.x.toFixed(2) + 'px, ' + st.y.toFixed(2) + 'px, 0)';
      });
    });
  }

  /* ═══════════════════════════════════════════
     PHOTO REVEAL ARMING
     The class goes on the FIGURE, not the image: the frame's clip
     and the photograph's scale both key off it (see styles.css).
     Until the bytes are decoded there is nothing worth uncovering.
  ═══════════════════════════════════════════ */
  document.querySelectorAll('.render-shot img').forEach(function (img) {
    var shot = img.closest('.render-shot') || img;
    function arm() { shot.classList.add('is-loaded'); }
    if (img.complete) arm();
    else {
      img.addEventListener('load', arm, { once: true });
      // A broken image must still arm, or the frame stays clipped shut.
      img.addEventListener('error', arm, { once: true });
    }
  });

  /* ═══════════════════════════════════════════
     GLITCH EFFECT
  ═══════════════════════════════════════════ */
  var glitchEl = document.getElementById('heroNameAccent');
  if (glitchEl && !prefersReduced) {
    var scheduleGlitch = function () {
      setTimeout(function () {
        glitchEl.classList.add('glitch');
        setTimeout(function () { glitchEl.classList.remove('glitch'); }, 280);
        scheduleGlitch();
      }, 3500 + Math.random() * 6000);
    };
    whenReady(function () { setTimeout(scheduleGlitch, 1200); });
  }

  /* ═══════════════════════════════════════════
     TYPING EFFECT
  ═══════════════════════════════════════════ */
  var titles = [
    'Mechanical Engineer',
    'CAD Specialist',
    'Field Engineer',
    'Bilingual EN / FR',
    'uOttawa Motorsports'
  ];

  var titleIdx = 0;
  var charIdx = 0;
  var isDeleting = false;
  var typingEl = document.getElementById('typingText');
  var TYPING_SPEED = 65;
  var DELETING_SPEED = 32;
  var PAUSE_AFTER = 2200;
  var PAUSE_BEFORE = 400;

  function typeEffect() {
    if (!typingEl) return;
    var current = titles[titleIdx];
    if (!isDeleting) {
      typingEl.textContent = current.substring(0, charIdx + 1);
      charIdx++;
      if (charIdx === current.length) {
        isDeleting = true;
        setTimeout(typeEffect, PAUSE_AFTER);
        return;
      }
      setTimeout(typeEffect, TYPING_SPEED);
    } else {
      typingEl.textContent = current.substring(0, charIdx - 1);
      charIdx--;
      if (charIdx === 0) {
        isDeleting = false;
        titleIdx = (titleIdx + 1) % titles.length;
        setTimeout(typeEffect, PAUSE_BEFORE);
        return;
      }
      setTimeout(typeEffect, DELETING_SPEED);
    }
  }

  whenReady(function () { setTimeout(typeEffect, 500); });

  /* ═══════════════════════════════════════════
     CONTACT FORM
     The old markup used action="mailto:" method="GET", which Chrome
     and most browsers silently drop — the visitor saw nothing happen
     and the message was lost. Two working paths now:
       · data-endpoint set   → POST as JSON (Formspree and friends)
       · data-endpoint empty → open the visitor's mail client, filled in
     Either way the address stays on screen, so the message is never
     a dead end.
  ═══════════════════════════════════════════ */
  (function initContactForm() {
    var form = document.getElementById('contactForm');
    var status = document.getElementById('formStatus');
    if (!form) return;

    var ADDRESS = 'hissa035@uottawa.ca';

    function say(msg, kind) {
      if (!status) return;
      status.textContent = msg;
      status.className = 'form-status' + (kind ? ' is-' + kind : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (!form.reportValidity()) return;

      var name = form.querySelector('#contact-name').value.trim();
      var email = form.querySelector('#contact-email').value.trim();
      var message = form.querySelector('#contact-message').value.trim();
      var endpoint = (form.getAttribute('data-endpoint') || '').trim();

      if (endpoint) {
        say('Sending…');
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ name: name, email: email, message: message })
        }).then(function (res) {
          if (res.ok) {
            form.reset();
            say('Thanks — your message was sent. I’ll get back to you shortly.', 'ok');
          } else {
            say('That didn’t go through. Please email me directly at ' + ADDRESS + '.', 'err');
          }
        }).catch(function () {
          say('That didn’t go through. Please email me directly at ' + ADDRESS + '.', 'err');
        });
        return;
      }

      var subject = 'Portfolio enquiry' + (name ? ' from ' + name : '');
      var body = message + '\n\n—\n' + name + (email ? '\n' + email : '');
      var href = 'mailto:' + ADDRESS +
                 '?subject=' + encodeURIComponent(subject) +
                 '&body=' + encodeURIComponent(body);

      say('Opening your email app… If nothing happens, write to ' + ADDRESS + '.');
      window.location.href = href;
    });
  })();

  /* ═══════════════════════════════════════════
     FOOTER YEAR
     Static 2026 in the HTML so it is correct with JS disabled;
     refreshed here so the site never shows a stale year on its own.
  ═══════════════════════════════════════════ */
  (function initFooterYear() {
    var el = document.getElementById('footerYear');
    if (el) el.textContent = new Date().getFullYear();
  })();

  /* ═══════════════════════════════════════════
     INIT
  ═══════════════════════════════════════════ */
  measure();
  onScroll(window.scrollY);

  // Late web fonts and images change the page height; a stale
  // maxScroll would clamp the eased scroll short of the footer.
  window.addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  reduceQuery.addEventListener('change', function (e) {
    prefersReduced = e.matches;
    if (prefersReduced && smoothOn) {
      smoothOn = false;
      root.classList.remove('has-eased-scroll');
    }
  });

})();
