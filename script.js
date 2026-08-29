/* ═══════════════════════════════════════════
   ISSAKA HAMDAN — PORTFOLIO SCRIPT
═══════════════════════════════════════════ */

(function () {
  'use strict';

  /* ─── LOADER ─── */
  (function initLoader() {
    const loader = document.getElementById('loader');
    const fill = document.getElementById('loaderFill');
    const pct = document.getElementById('loaderPct');
    if (!loader) return;

    let progress = 0;
    const DURATION = 1400;
    const start = performance.now();

    function tick(now) {
      const elapsed = Math.min(now - start, DURATION);
      progress = Math.round((elapsed / DURATION) * 100);
      if (fill) fill.style.width = progress + '%';
      if (pct) pct.textContent = progress + '%';
      if (elapsed < DURATION) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(function () {
          loader.classList.add('done');
          loader.addEventListener('transitionend', function () {
            loader.remove();
          }, { once: true });
        }, 200);
      }
    }

    requestAnimationFrame(tick);
  })();

  /* ─── CANVAS PARTICLE NETWORK ─── */
  (function initCanvas() {
    var canvas = document.getElementById('bgCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W, H, particles;
    var mouse = { x: -999, y: -999 };
    var MAX_DIST = 140;
    var MOUSE_RADIUS = 180;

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

    function draw() {
      ctx.clearRect(0, 0, W, H);

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];

        // Mouse repulsion
        var mdx = p.x - mouse.x;
        var mdy = p.y - mouse.y;
        var md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < MOUSE_RADIUS && md > 0) {
          var force = (1 - md / MOUSE_RADIUS) * 0.4;
          p.vx += (mdx / md) * force * 0.015;
          p.vy += (mdy / md) * force * 0.015;
        }

        // Move + dampen
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.994;
        p.vy *= 0.994;

        // Wrap
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;

        // Dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(120, 175, 255, 0.20)';
        ctx.fill();

        // Connections
        for (var j = i + 1; j < particles.length; j++) {
          var q = particles[j];
          var dx = p.x - q.x;
          var dy = p.y - q.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < MAX_DIST) {
            var alpha = (1 - d / MAX_DIST) * 0.1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = 'rgba(120, 175, 255, ' + alpha + ')';
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(draw);
    }

    window.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });

    window.addEventListener('resize', function () {
      resize();
      makeParticles();
    });

    resize();
    makeParticles();
    draw();
  })();

  /* ─── PROGRESS BAR ─── */
  var progressBar = document.getElementById('progressBar');
  function updateProgress() {
    var scrollTop = window.scrollY;
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docH > 0 ? (scrollTop / docH) * 100 : 0;
    if (progressBar) progressBar.style.width = pct + '%';
  }

  /* ─── CUSTOM CURSOR ─── */
  var cursor = document.getElementById('cursor');
  var cursorRing = document.getElementById('cursorRing');
  var mouseX = 0, mouseY = 0;
  var ringX = 0, ringY = 0;

  function lerp(a, b, t) { return a + (b - a) * t; }

  function animateCursor() {
    ringX = lerp(ringX, mouseX, 0.1);
    ringY = lerp(ringY, mouseY, 0.1);
    if (cursor) {
      cursor.style.left = mouseX + 'px';
      cursor.style.top = mouseY + 'px';
    }
    if (cursorRing) {
      cursorRing.style.left = ringX + 'px';
      cursorRing.style.top = ringY + 'px';
    }
    requestAnimationFrame(animateCursor);
  }

  document.addEventListener('mousemove', function (e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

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

  animateCursor();

  /* ─── NAVBAR ─── */
  var navbar = document.getElementById('navbar');
  var navToggle = document.getElementById('navToggle');
  var navLinks = document.getElementById('navLinks');

  function updateNav() {
    if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 40);
  }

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

  /* ─── ACTIVE NAV LINKS ─── */
  var sections = document.querySelectorAll('section[id]');
  var navAnchors = document.querySelectorAll('.nav-links a');

  function updateActiveNav() {
    var current = '';
    sections.forEach(function (sec) {
      if (window.scrollY >= sec.offsetTop - 120) current = sec.id;
    });
    navAnchors.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  }

  /* ─── SCROLL REVEAL ─── */
  var revealEls = document.querySelectorAll('.reveal');

  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        if (entry.target.closest('#about')) {
          document.querySelectorAll('.lang-fill').forEach(function (fill) {
            fill.style.width = fill.getAttribute('data-width') + '%';
          });
        }
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  revealEls.forEach(function (el) { revealObserver.observe(el); });

  /* ─── COUNT-UP STATS ─── */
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
        var eased = 1 - Math.pow(1 - elapsed / duration, 3);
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

  document.querySelectorAll('[data-count]').forEach(function (el) {
    statsObserver.observe(el);
  });

  /* ─── 3D CARD TILT ─── */
  document.querySelectorAll('.tilt-card').forEach(function (card) {
    var ticking = false;

    card.addEventListener('mousemove', function (e) {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var cx = rect.width / 2;
        var cy = rect.height / 2;
        var rotY = ((x - cx) / cx) * 6;
        var rotX = -((y - cy) / cy) * 6;
        card.style.transition = 'border-color 0.3s, box-shadow 0.3s';
        card.style.transform = 'perspective(1200px) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg) translateZ(8px)';
        ticking = false;
      });
    });

    card.addEventListener('mouseleave', function () {
      card.style.transition = 'border-color 0.3s, box-shadow 0.3s, transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
      card.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0)';
    });
  });

  /* ─── MAGNETIC BUTTONS ─── */
  document.querySelectorAll('.magnetic').forEach(function (btn) {
    btn.addEventListener('mousemove', function (e) {
      var rect = btn.getBoundingClientRect();
      var x = e.clientX - rect.left - rect.width / 2;
      var y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = 'translate(' + (x * 0.25) + 'px, ' + (y * 0.25) + 'px)';
    });

    btn.addEventListener('mouseleave', function () {
      btn.style.transition = 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1), background 0.3s, box-shadow 0.3s';
      btn.style.transform = 'translate(0, 0)';
    });

    btn.addEventListener('mouseenter', function () {
      btn.style.transition = 'transform 0.1s linear, background 0.3s, box-shadow 0.3s';
    });
  });

  /* ─── GLITCH EFFECT ─── */
  var glitchEl = document.getElementById('heroNameAccent');
  if (glitchEl) {
    function triggerGlitch() {
      glitchEl.classList.add('glitch');
      setTimeout(function () {
        glitchEl.classList.remove('glitch');
      }, 280);
      scheduleGlitch();
    }

    function scheduleGlitch() {
      var delay = 3500 + Math.random() * 6000;
      setTimeout(triggerGlitch, delay);
    }

    setTimeout(scheduleGlitch, 2500);
  }

  /* ─── TYPING EFFECT ─── */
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

  setTimeout(typeEffect, 1800);

  /* ─── THROTTLED SCROLL ─── */
  var ticking = false;

  window.addEventListener('scroll', function () {
    if (!ticking) {
      requestAnimationFrame(function () {
        updateProgress();
        updateNav();
        updateActiveNav();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });

  /* ─── SMOOTH SCROLL ─── */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* ─── CONTACT FORM ───
     The old markup used action="mailto:" method="GET", which Chrome and
     most browsers silently drop — the visitor saw nothing happen and the
     message was lost. Two working paths now:
       · data-endpoint set  → POST as JSON (Formspree and friends)
       · data-endpoint empty → open the visitor's mail client, pre-filled
     Either way the address is shown as a fallback, so the message is
     never a dead end. */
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

      // No backend configured — hand off to the visitor's mail client.
      var subject = 'Portfolio enquiry' + (name ? ' from ' + name : '');
      var body = message + '\n\n—\n' + name + (email ? '\n' + email : '');
      var href = 'mailto:' + ADDRESS +
                 '?subject=' + encodeURIComponent(subject) +
                 '&body=' + encodeURIComponent(body);

      // A blocked or missing mail client fails silently, so always leave
      // the address on screen rather than claiming success.
      say('Opening your email app… If nothing happens, write to ' + ADDRESS + '.');
      window.location.href = href;
    });
  })();

  /* ─── FOOTER YEAR ───
     Static 2026 in the HTML so it is correct with JS disabled; refreshed
     here so the site never shows a stale year on its own. */
  (function initFooterYear() {
    var el = document.getElementById('footerYear');
    if (el) el.textContent = new Date().getFullYear();
  })();

  /* ─── INIT ─── */
  updateNav();
  updateProgress();
  updateActiveNav();

})();
