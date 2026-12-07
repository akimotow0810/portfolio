/* ==========================================================================
   AKIMOTO PORTFOLIO — KINETIC ENGINE (Three.js + GSAP + Lenis)
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

  let lenis = null;
  let scrollVelocity = 0;

  /* ========================================================================
     1. TEXT SPLITTER & SCRAMBLE UTILITY
     ======================================================================== */
  function prepareSplitChars() {
    document.querySelectorAll('.split-chars').forEach((el) => {
      const text = el.textContent;
      el.textContent = '';
      [...text].forEach((ch) => {
        const span = document.createElement('span');
        span.className = 'split-char';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        el.appendChild(span);
      });
    });
  }

  const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*';
  function scrambleText(el, targetText, duration = 480) {
    if (prefersReducedMotion || !el) return;
    const finalText = targetText || el.dataset.text || el.textContent;
    const length = finalText.length;
    const startTime = performance.now();

    if (el._scrambleRaf) cancelAnimationFrame(el._scrambleRaf);

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const revealed = Math.floor(progress * length);
      let output = '';
      for (let i = 0; i < length; i++) {
        if (finalText[i] === ' ' || finalText[i] === '&' || finalText[i] === '/') {
          output += finalText[i];
        } else if (i < revealed) {
          output += finalText[i];
        } else {
          output += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
      }
      el.textContent = output;
      if (progress < 1) {
        el._scrambleRaf = requestAnimationFrame(step);
      } else {
        el.textContent = finalText;
      }
    };
    el._scrambleRaf = requestAnimationFrame(step);
  }

  /* ========================================================================
     2. THREE.JS INTERACTIVE 3D PARTICLE TERRAIN & WIREFRAME CORE
     ======================================================================== */
  function initHeroWebGL() {
    const canvas = document.getElementById('hero-webgl');
    if (!canvas || typeof THREE === 'undefined' || prefersReducedMotion) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: !isTouchDevice,
        powerPreference: 'high-performance',
      });
    } catch (e) {
      return; // WebGL unsupported fallback
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 2.2, 11.5);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    // 1) 3D Topographic Particle Wave Field
    const cols = isTouchDevice ? 38 : 68;
    const rows = isTouchDevice ? 28 : 48;
    const count = cols * rows;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const baseXZ = new Float32Array(count * 2);

    const colorBlue = new THREE.Color('#2563eb');
    const colorCyan = new THREE.Color('#22d3ee');
    const colorIndigo = new THREE.Color('#6366f1');

    let idx = 0;
    const spacing = 0.56;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - cols / 2) * spacing;
        const z = (r - rows / 2) * spacing - 3.5;
        positions[idx * 3] = x;
        positions[idx * 3 + 1] = -2.4;
        positions[idx * 3 + 2] = z;

        baseXZ[idx * 2] = x;
        baseXZ[idx * 2 + 1] = z;

        const mixRatio = c / cols;
        const col = colorBlue.clone().lerp(mixRatio > 0.5 ? colorCyan : colorIndigo, Math.abs(mixRatio - 0.5) * 2);
        colors[idx * 3] = col.r;
        colors[idx * 3 + 1] = col.g;
        colors[idx * 3 + 2] = col.b;
        idx++;
      }
    }

    const waveGeo = new THREE.BufferGeometry();
    waveGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    waveGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const waveMat = new THREE.PointsMaterial({
      size: isTouchDevice ? 0.075 : 0.068,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wavePoints = new THREE.Points(waveGeo, waveMat);
    scene.add(wavePoints);

    // 2) Architectural Wireframe Core (Right-background orbital object)
    const coreGroup = new THREE.Group();
    coreGroup.position.set(4.2, 0.9, -2.5);

    const icoGeo = new THREE.IcosahedronGeometry(2.35, 1);
    const wireGeo = new THREE.WireframeGeometry(icoGeo);
    const wireMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
    });
    const coreWire = new THREE.LineSegments(wireGeo, wireMat);
    coreGroup.add(coreWire);

    const ringGeo = new THREE.TorusGeometry(3.3, 0.018, 12, 80);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.34,
    });
    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = Math.PI * 0.38;
    coreGroup.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(4.0, 0.012, 12, 90),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.22 })
    );
    ring2.rotation.y = Math.PI * 0.32;
    ring2.rotation.x = -Math.PI * 0.25;
    coreGroup.add(ring2);

    scene.add(coreGroup);

    // 3) Floating Ambient Stardust
    const dustCount = isTouchDevice ? 90 : 180;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 28;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 14 + 1;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 18 - 4;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 0.055,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // Mouse & visibility tracking
    let targetMX = 0;
    let targetMY = 0;
    let curMX = 0;
    let curMY = 0;
    let isHeroVisible = true;

    const heroEl = document.getElementById('hero');
    if (heroEl && 'IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          isHeroVisible = entries[0].isIntersecting;
        },
        { threshold: 0.01 }
      );
      obs.observe(heroEl);
    }

    if (!isTouchDevice) {
      window.addEventListener(
        'mousemove',
        (e) => {
          targetMX = (e.clientX / window.innerWidth - 0.5) * 2;
          targetMY = (e.clientY / window.innerHeight - 0.5) * 2;
        },
        { passive: true }
      );
    }

    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      coreGroup.position.x = w < 960 ? 0.5 : 4.2;
    });
    if (window.innerWidth < 960) coreGroup.position.x = 0.5;

    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      if (!isHeroVisible) return;

      const t = clock.getElapsedTime();
      curMX += (targetMX - curMX) * 0.045;
      curMY += (targetMY - curMY) * 0.045;

      // Update terrain wave
      const posAttr = waveGeo.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < count; i++) {
        const x = baseXZ[i * 2];
        const z = baseXZ[i * 2 + 1];
        const dist = Math.sqrt(x * x + (z + 3.5) * (z + 3.5));
        const y =
          Math.sin(x * 0.38 + t * 0.9) * 0.65 +
          Math.cos(z * 0.36 + t * 0.7) * 0.55 +
          Math.sin(dist * 0.45 - t * 1.1) * 0.32 -
          2.6;
        arr[i * 3 + 1] = y;
      }
      posAttr.needsUpdate = true;

      // Rotate geometric core
      coreWire.rotation.y = t * 0.16 + curMX * 0.5;
      coreWire.rotation.x = t * 0.1 + curMY * 0.35;
      ring1.rotation.z = t * 0.24;
      ring2.rotation.z = -t * 0.18;

      dustPoints.rotation.y = t * 0.03;

      // Subtle camera parallax + scroll depth
      const scrollRatio = Math.min(window.scrollY / window.innerHeight, 1.2);
      camera.position.x = curMX * 1.15;
      camera.position.y = 2.2 - curMY * 0.65 - scrollRatio * 1.4;
      camera.position.z = 11.5 - scrollRatio * 2.2;
      camera.lookAt(0, -0.3, -2.5);

      renderer.render(scene, camera);
    }

    animate();
  }

  /* ========================================================================
     3. LENIS SMOOTH SCROLL + GSAP SCROLLTRIGGER SYNC
     ======================================================================== */
  function initSmoothScroll() {
    if (typeof Lenis === 'undefined' || prefersReducedMotion) return;

    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    lenis.on('scroll', (e) => {
      scrollVelocity = e.velocity || 0;
      if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.update();
      }
    });

    if (typeof gsap !== 'undefined') {
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }

    // Smooth anchor links
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (target && lenis) {
          e.preventDefault();
          lenis.scrollTo(target, { offset: -72 });
        }
      });
    });
  }

  /* ========================================================================
     4. CINEMATIC PRELOADER & HERO ENTRANCE
     ======================================================================== */
  function initPreloaderAndHero() {
    const preloader = document.getElementById('preloader');
    const plPercent = document.getElementById('plPercent');
    const plFill = document.getElementById('plFill');

    let finished = false;

    function launchHeroEntrance() {
      document.body.classList.remove('is-loading');

      if (typeof gsap !== 'undefined' && !prefersReducedMotion) {
        const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

        tl.fromTo(
          '.hero-title .split-char',
          { yPercent: 115, rotateX: -55, opacity: 0 },
          { yPercent: 0, rotateX: 0, opacity: 1, duration: 0.95, stagger: 0.045 }
        )
          .fromTo(
            '.hero-anim',
            { y: 34, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.85, stagger: 0.09 },
            '-=0.55'
          );
      }

      // Scramble hero tag
      const heroTagText = document.querySelector('.hero-tag .scramble-text');
      if (heroTagText) scrambleText(heroTagText, heroTagText.dataset.text, 700);

      // Start hero counters
      document.querySelectorAll('.hero-stat-num[data-target]').forEach(animateCounter);
    }

    function finishPreloader() {
      if (finished) return;
      finished = true;
      if (plPercent) plPercent.textContent = '100%';
      if (plFill) plFill.style.width = '100%';

      if (preloader) {
        preloader.classList.add('opening');
        setTimeout(() => {
          launchHeroEntrance();
        }, 220);
        setTimeout(() => {
          preloader.classList.add('done');
        }, 1050);
      } else {
        launchHeroEntrance();
      }
    }

    if (prefersReducedMotion || !preloader) {
      if (preloader) preloader.classList.add('done');
      launchHeroEntrance();
      return;
    }

    // Fast smooth percentage counter (~1.1s)
    const duration = 1100;
    const start = performance.now();

    function tick(now) {
      if (finished) return;
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const pct = Math.round(eased * 100);
      if (plPercent) plPercent.textContent = String(pct).padStart(2, '0') + '%';
      if (plFill) plFill.style.width = pct + '%';

      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(finishPreloader, 120);
      }
    }
    requestAnimationFrame(tick);

    // Failsafe guarantee
    setTimeout(finishPreloader, 2400);
  }

  function animateCounter(el) {
    const target = parseInt(el.dataset.target, 10);
    if (isNaN(target)) return;
    if (prefersReducedMotion) {
      el.textContent = target;
      return;
    }
    const duration = 1400;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.floor(ease * target);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = target;
    };
    requestAnimationFrame(tick);
  }

  /* ========================================================================
     5. INTELLIGENT CUSTOM CURSOR + CLICK RIPPLE
     ======================================================================== */
  function initCustomCursor() {
    const dot = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    const labelEl = document.getElementById('cursor-label');
    if (!dot || !ring || isTouchDevice || prefersReducedMotion) return;

    let mx = -100, my = -100;
    let rx = -100, ry = -100;
    let visible = false;

    document.addEventListener('mousemove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!visible) {
        dot.style.opacity = '1';
        ring.style.opacity = '1';
        rx = mx;
        ry = my;
        visible = true;
      }
      dot.style.left = mx + 'px';
      dot.style.top = my + 'px';
    });

    (function loop() {
      rx += (mx - rx) * 0.14;
      ry += (my - ry) * 0.14;
      ring.style.left = rx + 'px';
      ring.style.top = ry + 'px';
      requestAnimationFrame(loop);
    })();

    document.addEventListener('mouseover', (e) => {
      const textInput = e.target.closest('input, textarea, select');
      if (textInput) {
        document.body.classList.add('cur-text');
        document.body.classList.remove('cur-hover', 'cur-labeled');
        return;
      }
      document.body.classList.remove('cur-text');

      const labeledTarget = e.target.closest('[data-cursor]');
      if (labeledTarget && labelEl) {
        labelEl.textContent = labeledTarget.dataset.cursor;
        document.body.classList.add('cur-labeled');
        document.body.classList.remove('cur-hover');
        return;
      }

      if (e.target.closest('a, button, [role="button"]')) {
        document.body.classList.add('cur-hover');
        document.body.classList.remove('cur-labeled');
      }
    });

    document.addEventListener('mouseout', (e) => {
      if (e.target.closest('[data-cursor]')) {
        document.body.classList.remove('cur-labeled');
      }
      if (e.target.closest('a, button, [role="button"]')) {
        document.body.classList.remove('cur-hover');
      }
      if (e.target.closest('input, textarea, select')) {
        document.body.classList.remove('cur-text');
      }
    });

    document.addEventListener('mousedown', (e) => {
      document.body.classList.add('cur-click');
      setTimeout(() => document.body.classList.remove('cur-click'), 160);

      // Spawn click ripple
      const ripple = document.createElement('span');
      ripple.className = 'cursor-ripple';
      ripple.style.left = e.clientX + 'px';
      ripple.style.top = e.clientY + 'px';
      document.body.appendChild(ripple);
      setTimeout(() => ripple.remove(), 620);
    });

    document.addEventListener('mouseleave', () => {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
      if (!visible) return;
      dot.style.opacity = '1';
      ring.style.opacity = '1';
    });
  }

  /* ========================================================================
     6. MAGNETIC BUTTONS, 3D TILT CARDS, SPOTLIGHT & PARALLAX BADGES
     ======================================================================== */
  function initPointerInteractions() {
    if (isTouchDevice || prefersReducedMotion) return;

    // Magnetic buttons
    document.querySelectorAll('.magnetic').forEach((el) => {
      const strength = parseFloat(el.dataset.strength || '0.28');
      el.addEventListener('mousemove', (e) => {
        const rect = el.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = 'translate3d(0, 0, 0)';
      });
    });

    // Spotlight & Hologram glow coordinate tracking
    document.querySelectorAll('.spotlight-card, .holo-card, .hero-stage').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', x + '%');
        card.style.setProperty('--my', y + '%');
      });
    });

    // 3D Tilt Cards
    document.querySelectorAll('.tilt-card').forEach((card) => {
      const maxTilt = parseFloat(card.dataset.tiltMax || '7');
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        const rotY = px * maxTilt * 2;
        const rotX = -py * maxTilt * 2;
        card.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.01, 1.01, 1.01)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      });
    });

    // Hero Floating Badges mouse parallax
    const heroSection = document.getElementById('hero');
    const parallaxBadges = document.querySelectorAll('[data-parallax]');
    if (heroSection && parallaxBadges.length) {
      heroSection.addEventListener('mousemove', (e) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        parallaxBadges.forEach((b) => {
          const depth = parseFloat(b.dataset.parallax || '16');
          b.style.translate = `${(nx * depth).toFixed(1)}px ${(ny * depth).toFixed(1)}px`;
        });
      });
    }

    // Nav link hover scramble
    document.querySelectorAll('.nav-link[data-scramble]').forEach((link) => {
      link.addEventListener('mouseenter', () => {
        scrambleText(link, link.dataset.scramble, 320);
      });
    });
  }

  /* ========================================================================
     7. HERO INTERACTIVE SHOWCASE SLIDESHOW
     ======================================================================== */
  function initHeroSlideshow() {
    const slides = document.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.slide-dot');
    const urlEl = document.getElementById('heroMockupUrl');
    const labelEl = document.getElementById('heroSlideLabel');
    if (!slides.length) return;

    let current = 0;
    let timer = null;

    function goTo(index) {
      slides[current].classList.remove('active');
      if (dots[current]) dots[current].classList.remove('active');

      current = (index + slides.length) % slides.length;

      const activeSlide = slides[current];
      activeSlide.classList.add('active');
      if (dots[current]) dots[current].classList.add('active');
      if (urlEl && activeSlide.dataset.url) urlEl.textContent = activeSlide.dataset.url;
      if (labelEl && activeSlide.dataset.label) labelEl.textContent = activeSlide.dataset.label;
    }

    function startAuto() {
      if (timer) clearInterval(timer);
      timer = setInterval(() => goTo(current + 1), 4200);
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = parseInt(dot.dataset.slide, 10);
        if (!isNaN(idx)) {
          goTo(idx);
          startAuto();
        }
      });
    });

    startAuto();
  }

  /* ========================================================================
     8. VELOCITY-REACTIVE MARQUEE
     ======================================================================== */
  function initVelocityMarquee() {
    const track = document.querySelector('.marquee-track');
    if (!track || prefersReducedMotion) return;

    let offset = 0;
    let baseSpeed = 0.75;
    let currentSpeed = baseSpeed;

    function animate() {
      const groupWidth = track.scrollWidth / 2;
      if (groupWidth > 0) {
        const targetSpeed = baseSpeed + Math.min(Math.abs(scrollVelocity) * 0.25, 6);
        currentSpeed += (targetSpeed - currentSpeed) * 0.08;
        const dir = scrollVelocity < -2 ? -1 : 1;
        offset -= currentSpeed * dir;

        if (offset <= -groupWidth) offset += groupWidth;
        if (offset > 0) offset -= groupWidth;

        track.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`;
      }
      // Decay velocity when native scroll is used
      scrollVelocity *= 0.92;
      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  }

  /* ========================================================================
     9. GSAP SCROLLTRIGGER CHOREOGRAPHY
     ======================================================================== */
  function initScrollAnimations() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || prefersReducedMotion) {
      // Fallback: ensure skill meters fill & statement lines light up
      document.querySelectorAll('.skill-meter-fill').forEach((bar) => {
        bar.style.width = (bar.dataset.level || 90) + '%';
      });
      document.querySelectorAll('.statement-line').forEach((l) => l.classList.add('lit'));
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    // 1) Kinetic Outline -> Fill Section Titles
    document.querySelectorAll('.kinetic-fill').forEach((title) => {
      title.style.setProperty('--fill', '0%');
      gsap.to(title, {
        '--fill': '100%',
        ease: 'none',
        scrollTrigger: {
          trigger: title,
          start: 'top 88%',
          end: 'top 42%',
          scrub: 0.6,
        },
      });
    });

    // 2) Section code scramble on enter
    document.querySelectorAll('.section-code').forEach((codeEl) => {
      const original = codeEl.textContent;
      ScrollTrigger.create({
        trigger: codeEl,
        start: 'top 90%',
        once: true,
        onEnter: () => scrambleText(codeEl, original, 560),
      });
    });

    // 3) Background large numbers parallax
    document.querySelectorAll('.section-bg-num').forEach((num) => {
      gsap.to(num, {
        y: -44,
        ease: 'none',
        scrollTrigger: {
          trigger: num.closest('section'),
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });
    });

    // 4) Skill cards stagger + meter bar fill
    gsap.from('.skill-card', {
      y: 44,
      opacity: 0,
      duration: 0.75,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.skills-grid',
        start: 'top 84%',
        once: true,
        onEnter: () => {
          document.querySelectorAll('.skill-meter-fill').forEach((bar, i) => {
            setTimeout(() => {
              bar.style.width = (bar.dataset.level || 90) + '%';
            }, i * 120 + 200);
          });
        },
      },
    });

    // 5) Service items slide-in
    gsap.from('.service-item', {
      x: -36,
      opacity: 0,
      duration: 0.7,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.services-list',
        start: 'top 85%',
        once: true,
      },
    });

    // 6) Certifications featured + grid
    gsap.from('.cert-featured', {
      y: 40,
      scale: 0.97,
      opacity: 0,
      duration: 0.85,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.cert-featured',
        start: 'top 85%',
        once: true,
      },
    });

    gsap.from('.cert-card', {
      y: 34,
      opacity: 0,
      duration: 0.65,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.certs-grid',
        start: 'top 86%',
        once: true,
      },
    });

    // 7) Own Service Feature + Curtain Reveal on Works images
    gsap.from('.service-feature', {
      y: 48,
      opacity: 0,
      duration: 0.9,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.service-feature',
        start: 'top 84%',
        once: true,
      },
    });

    document.querySelectorAll('.curtain-reveal').forEach((el) => {
      el.classList.add('curtain-pending');
      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          setTimeout(() => el.classList.remove('curtain-pending'), 80);
        },
      });
    });

    // 8) About Scroll-Lit Statement Lines
    const statementLines = document.querySelectorAll('.statement-line');
    statementLines.forEach((line, idx) => {
      ScrollTrigger.create({
        trigger: line,
        start: `top ${82 - idx * 4}%`,
        end: 'bottom 20%',
        onEnter: () => line.classList.add('lit'),
        onLeaveBack: () => line.classList.remove('lit'),
      });
    });

    // 9) Glowing Career Timeline Progress
    const timeline = document.getElementById('careerTimeline');
    const timelineProgress = document.getElementById('timelineProgress');
    const timelineItems = document.querySelectorAll('.timeline-item');
    if (timeline && timelineProgress) {
      gsap.to(timelineProgress, {
        height: '100%',
        ease: 'none',
        scrollTrigger: {
          trigger: timeline,
          start: 'top 76%',
          end: 'bottom 68%',
          scrub: 0.4,
          onUpdate: (self) => {
            timelineItems.forEach((item, i) => {
              const threshold = i / Math.max(timelineItems.length - 1, 1);
              item.classList.toggle('reached', self.progress >= threshold - 0.08);
            });
          },
        },
      });
    }

    // 10) Process SVG Connector & Cards
    const connector = document.getElementById('processConnectorLine');
    if (connector) {
      gsap.to(connector, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '.process-stage',
          start: 'top 78%',
          end: 'top 38%',
          scrub: 0.6,
        },
      });
    }

    gsap.from('.process-step-card', {
      y: 42,
      opacity: 0,
      duration: 0.72,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.process-grid',
        start: 'top 84%',
        once: true,
      },
    });

    // 11) FAQ, Hearing, Contact entrance
    gsap.from('.faq-item', {
      y: 26,
      opacity: 0,
      duration: 0.6,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.faq-list',
        start: 'top 86%',
        once: true,
      },
    });

    gsap.from('.hearing-card', {
      y: 40,
      scale: 0.98,
      opacity: 0,
      duration: 0.8,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.hearing-card',
        start: 'top 86%',
        once: true,
      },
    });
  }

  /* ========================================================================
     10. WORKS CATEGORY FILTER (Sliding Pill + Animated Layout)
     ======================================================================== */
  function initWorksFilter() {
    const tabsWrap = document.querySelector('.works-tabs');
    const pill = document.getElementById('worksTabPill');
    const tabs = document.querySelectorAll('.works-tab');
    const cards = document.querySelectorAll('#worksGrid .work-card');
    if (!tabsWrap || !tabs.length || !cards.length) return;

    function movePill(activeTab) {
      if (!pill || !activeTab) return;
      const wrapRect = tabsWrap.getBoundingClientRect();
      const tabRect = activeTab.getBoundingClientRect();
      const left = tabRect.left - wrapRect.left + tabsWrap.scrollLeft - 6;
      pill.style.width = tabRect.width + 'px';
      pill.style.transform = `translateX(${left}px)`;
    }

    // Position pill initially
    const initialActive = tabsWrap.querySelector('.works-tab.active');
    requestAnimationFrame(() => movePill(initialActive));
    window.addEventListener('resize', () => {
      const current = tabsWrap.querySelector('.works-tab.active');
      movePill(current);
    });

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const filter = tab.dataset.filter;
        tabs.forEach((t) => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        movePill(tab);

        const visibleCards = [];
        cards.forEach((card) => {
          const match = filter === 'all' || card.dataset.category === filter;
          if (match) {
            card.classList.remove('is-hidden');
            // Make sure curtain is open on newly filtered items
            card.querySelectorAll('.curtain-reveal').forEach((c) => c.classList.remove('curtain-pending'));
            visibleCards.push(card);
          } else {
            card.classList.add('is-hidden');
          }
        });

        if (typeof gsap !== 'undefined' && !prefersReducedMotion) {
          gsap.fromTo(
            visibleCards,
            { opacity: 0, y: 24, scale: 0.96 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.48,
              stagger: 0.045,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        }

        if (typeof ScrollTrigger !== 'undefined') {
          setTimeout(() => ScrollTrigger.refresh(), 120);
        }
      });
    });
  }

  /* ========================================================================
     11. NAVIGATION, SCROLL PROGRESS, ACTIVE SECTION & BACK-TO-TOP
     ======================================================================== */
  function initNavAndScrollUI() {
    const toggle = document.querySelector('.nav-toggle');
    const navLinksWrap = document.querySelector('.nav-links');
    const navLinks = document.querySelectorAll('.nav-link');
    const navbar = document.getElementById('navbar');
    const progress = document.getElementById('scrollProgress');
    const toTop = document.getElementById('toTop');
    const toTopCircle = document.getElementById('toTopProgress');
    const circumference = 2 * Math.PI * 21; // r = 21 => ~131.95

    if (toTopCircle) {
      toTopCircle.style.strokeDasharray = String(circumference);
      toTopCircle.style.strokeDashoffset = String(circumference);
    }

    if (toggle && navLinksWrap) {
      toggle.addEventListener('click', () => {
        const isOpen = navLinksWrap.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(isOpen));
      });
      navLinksWrap.querySelectorAll('a').forEach((a) => {
        a.addEventListener('click', () => {
          navLinksWrap.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }

    const sections = document.querySelectorAll('section[id]');

    function onScroll() {
      const h = document.documentElement;
      const maxScroll = Math.max(h.scrollHeight - h.clientHeight, 1);
      const ratio = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);

      if (progress) progress.style.width = ratio * 100 + '%';
      if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 24);
      if (toTop) toTop.classList.toggle('visible', window.scrollY > 520);
      if (toTopCircle) {
        toTopCircle.style.strokeDashoffset = String(circumference * (1 - ratio));
      }

      // Active section highlight
      let currentId = '';
      const scrollPos = window.scrollY + 180;
      sections.forEach((sec) => {
        if (scrollPos >= sec.offsetTop && scrollPos < sec.offsetTop + sec.offsetHeight) {
          currentId = sec.id;
        }
      });
      navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + currentId);
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (toTop) {
      toTop.addEventListener('click', () => {
        if (lenis) lenis.scrollTo(0);
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  /* ========================================================================
     12. FAQ ACCORDION
     ======================================================================== */
  function initFaqAccordion() {
    const items = document.querySelectorAll('.faq-item');
    items.forEach((item) => {
      const trigger = item.querySelector('.faq-trigger');
      if (!trigger) return;
      trigger.addEventListener('click', () => {
        const wasOpen = item.classList.contains('open');
        // Close others for crisp focus
        items.forEach((other) => {
          other.classList.remove('open');
          const t = other.querySelector('.faq-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          item.classList.add('open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ========================================================================
     13. WORKS MODALS
     ======================================================================== */
  function initWorksModals() {
    const modalButtons = document.querySelectorAll('[data-modal]');
    const modals = document.querySelectorAll('.works-modal');
    const modalCloses = document.querySelectorAll('.modal-close');

    function openModal(modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
      if (lenis) lenis.stop();
    }

    function closeModal(modal) {
      modal.classList.remove('active');
      if (!document.querySelector('.works-modal.active')) {
        document.body.style.overflow = '';
        if (lenis) lenis.start();
      }
    }

    modalButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = document.getElementById(btn.dataset.modal);
        if (modal) openModal(modal);
      });
    });

    modalCloses.forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = btn.closest('.works-modal');
        if (modal) closeModal(modal);
      });
    });

    modals.forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const activeModal = document.querySelector('.works-modal.active');
        if (activeModal) closeModal(activeModal);
      }
    });
  }

  /* ========================================================================
     14. CONTACT FORM VALIDATION (Web3Forms Preserved)
     ======================================================================== */
  function initContactForm() {
    const form = document.getElementById('contactForm');
    const status = document.getElementById('formStatus');
    if (!form || !status) return;

    const submitBtn = form.querySelector('button[type="submit"]');

    if (new URLSearchParams(window.location.search).get('sent') === '1') {
      status.style.color = '#34d399';
      status.textContent = '✓ お問い合わせを送信しました。ありがとうございます。';
      history.replaceState({}, '', window.location.pathname + window.location.hash);
    }

    form.addEventListener('submit', (e) => {
      const name = form.name.value.trim();
      const email = form.email.value.trim();
      const message = form.message.value.trim();

      if (!name || !email || !message) {
        e.preventDefault();
        status.textContent = '※ すべての項目を入力してください。';
        status.style.color = '#fb7185';
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        e.preventDefault();
        status.textContent = '※ 正しいメールアドレスを入力してください。';
        status.style.color = '#fb7185';
        return;
      }

      status.style.color = '#22d3ee';
      status.textContent = '送信中...';
      if (submitBtn) submitBtn.disabled = true;
    });
  }

  /* ========================================================================
     BOOTSTRAP ALL MODULES
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    prepareSplitChars();
    initHeroWebGL();
    initSmoothScroll();
    initPreloaderAndHero();
    initCustomCursor();
    initPointerInteractions();
    initHeroSlideshow();
    initVelocityMarquee();
    initScrollAnimations();
    initWorksFilter();
    initNavAndScrollUI();
    initFaqAccordion();
    initWorksModals();
    initContactForm();
  });
})();
