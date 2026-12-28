/**
 * =====================================================================
 *  MAIN PORTFOLIO INTERACTIONS
 *  - Live EN <-> বাংলা language toggle (persisted in localStorage)
 *  - Config hydration (email, links, status, counters)
 *  - 3D card tilt + specular cursor sheen
 *  - Hero parallax + magnetic buttons
 *  - Scroll reveal + animated count-up metrics
 *  - Project detail modal + FAQ accordion + Contact form mailto
 * =====================================================================
 */
(function () {
  const cfg = window.PORTFOLIO_CONFIG || {};
  const dict = window.TRANSLATIONS || {};
  const projects = window.PROJECT_DETAILS || {};

  let currentLang = localStorage.getItem('rafi_portfolio_lang') || cfg.defaultLang || 'en';
  if (!dict[currentLang]) currentLang = 'en';

  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  /* -------------------------------------------------------------------
     1. CONFIG HYDRATION
     ------------------------------------------------------------------- */
  function hydrateConfig() {
    const email = cfg.email || 'hello@rafiportfolio.com';
    const emailBtn = document.getElementById('emailCtaBtn');
    if (emailBtn) emailBtn.href = `mailto:${email}`;

    // Social & venture links
    document.querySelectorAll('[data-link]').forEach((el) => {
      const key = el.getAttribute('data-link');
      if (cfg.links && cfg.links[key]) {
        el.href = cfg.links[key];
      }
    });

    // Status pill
    const pill = document.getElementById('statusPill');
    const statusText = document.getElementById('statusText');
    if (pill && statusText) {
      if (cfg.availableForWork === false) {
        pill.classList.add('busy');
        statusText.setAttribute('data-i18n', 'nav.busy');
      } else {
        pill.classList.remove('busy');
        statusText.setAttribute('data-i18n', 'nav.available');
      }
    }

    // Counters from config
    if (cfg.stats) {
      const heroFounded = document.getElementById('heroFounded');
      const heroVentures = document.getElementById('heroVentures');
      const heroSkills = document.getElementById('heroSkills');
      if (heroFounded) heroFounded.textContent = cfg.stats.foundedYear;
      if (heroVentures) heroVentures.textContent = `${cfg.stats.activeVentures}+`;
      if (heroSkills) heroSkills.textContent = `${cfg.stats.coreSkills}+`;

      const counters = document.querySelectorAll('.counter');
      const values = [
        cfg.stats.foundedYear,
        cfg.stats.activeVentures,
        cfg.stats.coreSkills,
        cfg.stats.servicesCount,
      ];
      counters.forEach((c, idx) => {
        if (values[idx] !== undefined) c.setAttribute('data-target', values[idx]);
      });
    }
  }

  /* -------------------------------------------------------------------
     2. BILINGUAL LANGUAGE SWITCH (EN <-> বাংলা)
     ------------------------------------------------------------------- */
  function toBengaliDigits(str) {
    const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return String(str).replace(/\d/g, (d) => map[Number(d)]);
  }

  function applyLanguage(lang) {
    currentLang = dict[lang] ? lang : 'en';
    localStorage.setItem('rafi_portfolio_lang', currentLang);
    document.documentElement.lang = currentLang;

    const t = Object.assign({}, dict.en || {}, dict[currentLang] || {});

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (t[key] !== undefined) el.textContent = t[key];
    });

    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (t[key] !== undefined) el.innerHTML = t[key];
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (t[key] !== undefined) el.setAttribute('placeholder', t[key]);
    });

    // Update toggle buttons active state
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      const active = btn.getAttribute('data-lang') === currentLang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // Update location badge in About card
    const aboutLoc = document.getElementById('aboutLocation');
    if (aboutLoc) {
      aboutLoc.textContent = currentLang === 'bn' ? 'ফেনী, বাংলাদেশ' : 'Feni, BD';
    }

    // Format hero mini metric numbers for Bengali
    if (cfg.stats) {
      const fmt = (n) => (currentLang === 'bn' ? toBengaliDigits(n) : String(n));
      const heroFounded = document.getElementById('heroFounded');
      const heroVentures = document.getElementById('heroVentures');
      const heroSkills = document.getElementById('heroSkills');
      if (heroFounded) heroFounded.textContent = fmt(cfg.stats.foundedYear);
      if (heroVentures) heroVentures.textContent = `${fmt(cfg.stats.activeVentures)}+`;
      if (heroSkills) heroSkills.textContent = `${fmt(cfg.stats.coreSkills)}+`;
    }

    // Update already-animated counters
    document.querySelectorAll('.counter[data-done="true"]').forEach((el) => {
      const val = el.getAttribute('data-target');
      el.textContent = currentLang === 'bn' ? toBengaliDigits(val) : val;
    });

    // Update modal content if open
    if (activeProjectKey) renderModal(activeProjectKey);
  }

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-lang');
      if (next !== currentLang) applyLanguage(next);
    });
  });

  /* -------------------------------------------------------------------
     3. NAVBAR SCROLL, PROGRESS BAR & MOBILE MENU
     ------------------------------------------------------------------- */
  const navbar = document.getElementById('navbar');
  const progress = document.getElementById('scrollProgress');
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  const sections = document.querySelectorAll('main section[id]');
  const navAnchors = document.querySelectorAll('.nav-links a');

  function updateScrollUI() {
    const sy = window.scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progress) progress.style.width = `${Math.min(100, (sy / max) * 100)}%`;
    if (navbar) navbar.classList.toggle('scrolled', sy > 48);

    // Highlight active section in navbar
    let currentId = 'home';
    sections.forEach((sec) => {
      const top = sec.offsetTop - 160;
      if (sy >= top) currentId = sec.id;
    });
    navAnchors.forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === `#${currentId}`);
    });
  }
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const open = mobileMenu.classList.toggle('open');
      menuToggle.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    mobileMenu.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        mobileMenu.classList.remove('open');
        menuToggle.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* -------------------------------------------------------------------
     4. SCROLL REVEAL & ANIMATED COUNTERS
     ------------------------------------------------------------------- */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.05, rootMargin: '0px 0px 40px 0px' }
  );
  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

  function animateCounter(el) {
    const target = Number(el.getAttribute('data-target') || 0);
    const start = target > 100 ? target - 30 : 0;
    const duration = 1200;
    const t0 = performance.now();

    function step(now) {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(start + (target - start) * eased);
      el.textContent = currentLang === 'bn' ? toBengaliDigits(val) : String(val);
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        el.setAttribute('data-done', 'true');
      }
    }
    requestAnimationFrame(step);
  }

  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.4 }
  );
  document.querySelectorAll('.counter').forEach((el) => counterObserver.observe(el));

  /* -------------------------------------------------------------------
     5. CURSOR GLOW, HERO PARALLAX, 3D CARD TILT & MAGNETIC BUTTONS
     ------------------------------------------------------------------- */
  const cursorGlow = document.getElementById('cursorGlow');
  const heroParallax = document.getElementById('heroPhotoParallax');
  const supportsHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (supportsHover) {
    document.addEventListener('pointermove', (e) => {
      document.body.classList.add('cursor-active');
      if (cursorGlow) {
        cursorGlow.style.left = `${e.clientX}px`;
        cursorGlow.style.top = `${e.clientY}px`;
      }
      if (heroParallax && window.scrollY < window.innerHeight * 1.1) {
        const dx = (e.clientX / window.innerWidth - 0.5) * -18;
        const dy = (e.clientY / window.innerHeight - 0.5) * -12;
        heroParallax.style.setProperty('--hero-x', `${dx}px`);
        heroParallax.style.setProperty('--hero-y', `${dy}px`);
      }
    }, { passive: true });

    // 3D tilt cards
    document.querySelectorAll('.tilt-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 7.5;
        const ry = (px - 0.5) * 9;
        card.style.setProperty('--mx', `${px * 100}%`);
        card.style.setProperty('--my', `${py * 100}%`);
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });

    // Subtle magnetic buttons
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.16;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.18;
        btn.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* -------------------------------------------------------------------
     6. FAQ ACCORDION
     ------------------------------------------------------------------- */
  document.querySelectorAll('.faq-item').forEach((item) => {
    const q = item.querySelector('.faq-q');
    if (!q) return;
    q.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach((other) => {
        if (other !== item) {
          other.classList.remove('open');
          const b = other.querySelector('.faq-q');
          if (b) b.setAttribute('aria-expanded', 'false');
        }
      });
      item.classList.toggle('open', !isOpen);
      q.setAttribute('aria-expanded', String(!isOpen));
    });
  });

  /* -------------------------------------------------------------------
     7. PROJECT DETAIL MODAL
     ------------------------------------------------------------------- */
  const modal = document.getElementById('projectModal');
  const modalClose = document.getElementById('modalClose');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  let activeProjectKey = null;

  function renderModal(key) {
    const item = projects[key];
    if (!item) return;
    const data = item[currentLang] || item.en;
    document.getElementById('modalCategory').textContent = data.category;
    document.getElementById('modalYear').textContent = item.year;
    document.getElementById('modalTitle').textContent = data.title;
    document.getElementById('modalRole').textContent = data.role;
    document.getElementById('modalSummary').textContent = data.summary;

    const ul = document.getElementById('modalHighlights');
    ul.innerHTML = '';
    data.highlights.forEach((h) => {
      const li = document.createElement('li');
      li.textContent = h;
      ul.appendChild(li);
    });

    const tagsEl = document.getElementById('modalTags');
    tagsEl.innerHTML = '';
    data.tags.forEach((tg) => {
      const span = document.createElement('span');
      span.className = 'skill-pill';
      span.textContent = tg;
      tagsEl.appendChild(span);
    });

    const linkBtn = document.getElementById('modalLink');
    const url = (cfg.projectLinks && cfg.projectLinks[item.linkKey]) || '#';
    linkBtn.href = url;
  }

  function openModal(key) {
    activeProjectKey = key;
    renderModal(key);
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    activeProjectKey = null;
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-project]').forEach((card) => {
    card.addEventListener('click', () => openModal(card.getAttribute('data-project')));
  });
  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('open')) closeModal();
  });

  /* -------------------------------------------------------------------
     8. COPY EMAIL & CONTACT FORM
     ------------------------------------------------------------------- */
  const copyBtn = document.getElementById('copyEmailBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = cfg.email || 'hello@rafiportfolio.com';
      try {
        await navigator.clipboard.writeText(email);
      } catch (_err) {
        const tmp = document.createElement('input');
        tmp.value = email;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      showToast((dict[currentLang] && dict[currentLang]['cta.copied']) || 'Email copied!');
    });
  }

  const form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cName').value.trim();
      const email = document.getElementById('cEmail').value.trim();
      const topic = document.getElementById('cSubject').value.trim() || 'Portfolio Inquiry';
      const msg = document.getElementById('cMessage').value.trim();
      const to = cfg.email || 'hello@rafiportfolio.com';

      const body = `Name: ${name}\nEmail: ${email}\n\n${msg}`;
      window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(body)}`;
      showToast((dict[currentLang] && dict[currentLang]['form.sentToast']) || 'Opening your email app!');
    });
  }

  // Scroll-synchronized frame sequence: ZIP video frames are rendered on a canvas
  const heroCanvas = document.getElementById('heroFrameCanvas');
  if (heroCanvas) {
    const ctx = heroCanvas.getContext('2d', { alpha: false });
    const frameCount = 192;
    const frames = new Array(frameCount);
    let firstFrameLoaded = false;
    let pendingFrame = -1;

    const drawFrame = (index) => {
      const frame = frames[index];
      if (!frame || !frame.complete) return;
      ctx.drawImage(frame, 0, 0, heroCanvas.width, heroCanvas.height);
    };

    const loadFrame = (index) => {
      if (frames[index]) return frames[index];
      const image = new Image();
      const number = String(index + 1).padStart(3, '0');
      image.src = `assets/rafi-video-frames-jpg/ezgif-frame-${number}.jpg`;
      image.onload = () => {
        if (!firstFrameLoaded) {
          firstFrameLoaded = true;
          drawFrame(index);
        }
        if (pendingFrame === index) drawFrame(index);
      };
      frames[index] = image;
      return image;
    };

    // Prioritize the opening frame, then preload nearby frames as scrolling happens.
    loadFrame(0);
    for (let i = 1; i < Math.min(frameCount, 24); i += 1) loadFrame(i);

    const syncHeroFrames = () => {
      const hero = document.getElementById('home');
      if (!hero) return;
      const rect = hero.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - window.innerHeight)));
        const index = Math.min(frameCount - 1, Math.round(progress * (frameCount - 1)));
        pendingFrame = index;
        loadFrame(index);
        drawFrame(index);

        // Preload one small neighborhood around the current frame.
        for (let offset = -2; offset <= 5; offset += 1) {
          const nearby = index + offset;
          if (nearby >= 0 && nearby < frameCount) loadFrame(nearby);
        }

        const scale = 1 + progress * 0.42;
        heroCanvas.parentElement.style.setProperty('--hero-scale', scale.toFixed(3));
      }
    };
    window.addEventListener('scroll', syncHeroFrames, { passive: true });
    window.addEventListener('resize', syncHeroFrames, { passive: true });
    syncHeroFrames();
  }


  // Initialize!
  hydrateConfig();
  applyLanguage(currentLang);

  document.querySelectorAll('.nav-dropdown').forEach((dropdown) => {
    const button = dropdown.querySelector('.nav-drop-btn');
    if (!button) return;
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const willOpen = !dropdown.classList.contains('open');
      document.querySelectorAll('.nav-dropdown.open').forEach((other) => {
        other.classList.remove('open');
        const otherButton = other.querySelector('.nav-drop-btn');
        if (otherButton) otherButton.setAttribute('aria-expanded', 'false');
      });
      dropdown.classList.toggle('open', willOpen);
      button.setAttribute('aria-expanded', String(willOpen));
    });
  });

  document.querySelectorAll('.mobile-nav-parent').forEach((parent) => {
    parent.addEventListener('click', () => {
      const group = parent.closest('.mobile-nav-group');
      const willOpen = !group.classList.contains('open');
      document.querySelectorAll('.mobile-nav-group.open').forEach((openGroup) => {
        if (openGroup !== group) {
          openGroup.classList.remove('open');
          openGroup.querySelector('.mobile-nav-parent')?.setAttribute('aria-expanded', 'false');
        }
      });
      group.classList.toggle('open', willOpen);
      parent.setAttribute('aria-expanded', String(willOpen));
    });
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.nav-dropdown')) {
      document.querySelectorAll('.nav-dropdown.open').forEach((dropdown) => {
        dropdown.classList.remove('open');
        const button = dropdown.querySelector('.nav-drop-btn');
        if (button) button.setAttribute('aria-expanded', 'false');
      });
    }
  });
})();
