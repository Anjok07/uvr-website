/* ==========================================================================
   ULTIMATE VOCAL REMOVER 6: INTERACTIVE ENGINE
   - Flowing Emerald -> Teal -> Cobalt acoustic ribbon waves + bokeh particles
   - Theme picker with the app's own twelve themes, six dark and their light matches
   - Interactive CLI console tabs & UVR6 progress bar
   - Accessible Audio Tools Help-Guide accordion
   - Subtle card spotlight & scroll reveals
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. THEME SYSTEM (Synced with top-right pill + Themes Bento Card)
     ------------------------------------------------------------------------ */
  // Every theme here is one of the app's own (themes.js is made from uvr6/ui/theme.py).
  const THEMES = window.UVR_THEMES || {};
  const DEFAULT_THEME = 'dark';
  const THEME_KEYS = Object.keys(THEMES);
  const DARK_KEYS = THEME_KEYS.filter((k) => THEMES[k].dark);

  let activeTheme = DEFAULT_THEME;

  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const swatchBox = document.getElementById('themeSwatches');
  const heroLogo = document.getElementById('heroLogo');
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');

  // The picker shows the six themes of the family in use: the dark ones, or their light matches.
  function renderSwatches() {
    if (!swatchBox) return;
    const light = !THEMES[activeTheme].dark;
    swatchBox.innerHTML = '';
    DARK_KEYS.forEach((darkKey) => {
      const key = light ? THEMES[darkKey].pair : darkKey;
      const t = THEMES[key];
      if (!t) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-swatch' + (key === activeTheme ? ' is-active' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(key === activeTheme));
      btn.title = t.name;
      const dot = document.createElement('span');
      dot.className = 'swatch-dot';
      dot.style.background = 'linear-gradient(135deg, ' + t.swatch[0] + ', ' + t.swatch[1] + ')';
      const name = document.createElement('span');
      name.className = 'swatch-name';
      name.textContent = t.name.replace('UVR ', '');
      btn.appendChild(dot);
      btn.appendChild(name);
      btn.addEventListener('click', () => applyTheme(key));
      swatchBox.appendChild(btn);
    });
  }

  function applyTheme(themeName, persist = true) {
    if (!THEMES[themeName]) themeName = DEFAULT_THEME;
    const t = THEMES[themeName];
    if (!t) return;
    activeTheme = themeName;

    htmlEl.setAttribute('data-theme', themeName);
    htmlEl.setAttribute('data-mode', t.dark ? 'dark' : 'light');
    htmlEl.toggleAttribute('data-classic', !!t.classic);

    if (heroLogo && heroLogo.getAttribute('src') !== t.logo) {
      heroLogo.setAttribute('src', t.logo);
    }
    const iconSrc = './media/icon_' + themeName + '.png';
    document.querySelectorAll('.brand-app-icon').forEach((img) => {
      if (img.getAttribute('src') !== iconSrc) img.setAttribute('src', iconSrc);
    });
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', t.metaColor);
    }
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-checked', String(t.dark));
    }
    renderSwatches();

    if (persist) {
      try {
        localStorage.setItem('uvr6-theme', themeName);
      } catch (_) {
        /* ignore storage restrictions */
      }
    }
  }

  // Restore the saved theme if there is one
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem('uvr6-theme');
  } catch (_) {
    /* ignore */
  }
  applyTheme(savedTheme && THEMES[savedTheme] ? savedTheme : DEFAULT_THEME, false);

  // Like the sun and moon switch in the app: from a theme to its light or dark match, and back
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      applyTheme(THEMES[activeTheme].pair);
    });
  }

  /* ------------------------------------------------------------------------
     2. ACOUSTIC SILK WAVE RIBBON CANVAS (Matches UVR6 Splash & App Banner)
     ------------------------------------------------------------------------ */
  function initWaveCanvas(canvasId, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ribbonCount = options.ribbons || 7;
    const particleCount = options.particles || 46;
    const verticalCenterRatio = options.centerY || 0.44;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isVisible = true;
    let pointerX = 0.5;
    let smoothPointerX = 0.5;
    let time = options.seed || 0;

    // Generate subtle bokeh dust particles like UVR6 header background
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.9,
      alpha: 0.15 + Math.random() * 0.55,
      vx: (Math.random() - 0.5) * 0.00018,
      vy: (Math.random() - 0.5) * 0.00012,
      phase: Math.random() * Math.PI * 2
    }));

    // Ribbon harmonic definitions
    const ribbons = Array.from({ length: ribbonCount }, (_, i) => {
      const ratio = i / (ribbonCount - 1);
      return {
        amp: (22 + (i % 3) * 14 + Math.sin(i * 1.4) * 10) * (options.ampScale || 1),
        freq: 0.0022 + i * 0.00042,
        speed: 0.0065 + i * 0.0014,
        phase: i * 0.92 + (options.seed || 0),
        yOffset: (ratio - 0.5) * 34,
        lineWidth: i === 2 || i === 4 ? 1.8 : 1.15,
        opacity: i === 2 || i === 4 ? 0.62 : 0.28 + (i % 2) * 0.14
      };
    });

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    canvas.parentElement.addEventListener(
      'pointermove',
      (e) => {
        const rect = canvas.parentElement.getBoundingClientRect();
        pointerX = (e.clientX - rect.left) / Math.max(1, rect.width);
      },
      { passive: true }
    );

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0].isIntersecting;
        },
        { threshold: 0.02 }
      );
      io.observe(canvas);
    }

    function drawFrame() {
      if (isVisible) {
        ctx.clearRect(0, 0, width, height);

        const palette = THEMES[activeTheme] || THEMES[DEFAULT_THEME];
        const waveAlpha = (palette.waveAlpha || 0.95) / 0.95;
        const lineBoost = palette.dark ? 1 : 1.35;
        smoothPointerX += (pointerX - smoothPointerX) * 0.04;
        const shift = (smoothPointerX - 0.5) * 1.1;

        // Soft ambient glow behind wave crest
        const centerY = height * verticalCenterRatio;
        const ambientGrad = ctx.createRadialGradient(
          width * (0.5 + shift * 0.12),
          centerY,
          20,
          width * 0.5,
          centerY,
          Math.max(width * 0.48, 320)
        );
        ambientGrad.addColorStop(0, palette.stops[1] + '26');
        ambientGrad.addColorStop(0.55, palette.stops[2] + '10');
        ambientGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = ambientGrad;
        ctx.fillRect(0, 0, width, height);

        // Subtle drifting bokeh dust particles
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (!prefersReducedMotion) {
            p.x = (p.x + p.vx + 1) % 1;
            p.y = (p.y + p.vy + 1) % 1;
          }
          const twinkle = 0.65 + 0.35 * Math.sin(time * 0.025 + p.phase);
          ctx.beginPath();
          ctx.arc(p.x * width, p.y * height, p.r, 0, Math.PI * 2);
          ctx.fillStyle = palette.particle;
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Horizontal emerald -> teal -> cobalt gradient for ribbons
        const ribbonGrad = ctx.createLinearGradient(0, 0, width, 0);
        ribbonGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
        ribbonGrad.addColorStop(0.14, palette.stops[0]);
        ribbonGrad.addColorStop(0.42, palette.stops[1]);
        ribbonGrad.addColorStop(0.72, palette.stops[2]);
        ribbonGrad.addColorStop(0.88, palette.stops[3]);
        ribbonGrad.addColorStop(1.0, 'rgba(0,0,0,0)');

        const step = width > 900 ? 12 : 16;

        for (let r = 0; r < ribbons.length; r++) {
          const rb = ribbons[r];
          ctx.beginPath();
          ctx.strokeStyle = ribbonGrad;
          ctx.lineWidth = rb.lineWidth * lineBoost;
          ctx.globalAlpha = Math.min(1, rb.opacity * waveAlpha * lineBoost);

          for (let x = 0; x <= width + step; x += step) {
            const normX = x / Math.max(1, width);
            // Pinch smoothly at left and right edges just like the UVR6 splash screen
            const envelope = Math.sin(normX * Math.PI);
            const envSmooth = Math.pow(Math.max(0, envelope), 1.35);

            const wave1 = Math.sin(x * rb.freq + time * rb.speed + rb.phase + shift);
            const wave2 = Math.cos(x * rb.freq * 0.58 - time * rb.speed * 0.72 + rb.phase * 1.3);
            const y = centerY + rb.yOffset * envSmooth + (wave1 * 0.68 + wave2 * 0.32) * rb.amp * envSmooth;

            if (x === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        if (!prefersReducedMotion) {
          time += 1;
        }
      }

      if (!prefersReducedMotion) {
        requestAnimationFrame(drawFrame);
      }
    }

    drawFrame();
  }

  initWaveCanvas('heroWaveCanvas', { ribbons: 8, particles: 52, centerY: 0.36, ampScale: 1.15, seed: 1.2 });
  initWaveCanvas('supportWaveCanvas', { ribbons: 7, particles: 40, centerY: 0.5, ampScale: 1.3, seed: 4.7 });

  /* ------------------------------------------------------------------------
     3. INTERACTIVE CLI CONSOLE TABS
     ------------------------------------------------------------------------ */
  const cliConsoleBody = document.getElementById('cliConsoleBody');
  const cliProgressBar = document.getElementById('cliProgressBar');
  const cliStatusLabel = document.getElementById('cliStatusLabel');
  const cliPct = document.getElementById('cliPct');
  const cliTabs = document.querySelectorAll('[data-cli-tab]');

  const CLI_SCENARIOS = {
    batch: {
      status: 'PROCESS COMPLETE',
      pct: '100%',
      lines: [
        { type: 'head', text: 'A whole folder of songs with one model' },
        { type: 'cmd', text: 'UVR_CLI separate --method mdx --model "UVR-MDX-NET Inst HQ 5" --output "D:\\Stems" "D:\\Songs"' },
        { type: 'dim', text: 'Process complete' },
        { type: 'dim', text: 'Written:' },
        { type: 'ok', text: '  D:\\Stems\\1_My Song_(Vocals).wav' },
        { type: 'ok', text: '  D:\\Stems\\1_My Song_(Instrumental).wav' },
        { type: 'dim', text: 'The command line guide on GitHub has every command.' }
      ]
    },
    script: {
      status: 'PROCESS COMPLETE',
      pct: '100%',
      lines: [
        { type: 'head', text: 'A batch file that checks how the run ended' },
        { type: 'cmd', text: 'UVR_CLI separate --method mdx --model "UVR-MDX-NET Inst HQ 5" --defaults --output "D:\\Stems" "D:\\Songs"' },
        { type: 'cmd', text: 'if %errorlevel%==0 (echo All done) else (echo UVR stopped with code %errorlevel%)' },
        { type: 'ok', text: 'All done' },
        { type: 'dim', text: 'The command line guide on GitHub has every command.' }
      ]
    },
    ensemble: {
      status: 'PROCESS COMPLETE',
      pct: '100%',
      lines: [
        { type: 'head', text: 'Two models on one song, blended into one result' },
        { type: 'cmd', text: 'UVR_CLI separate --method ensemble --model "MDX-Net: UVR-MDX-NET Inst HQ 5" --model "VR Arc: 2_HP-UVR" --output "D:\\Stems" "D:\\Songs\\My Song.wav"' },
        { type: 'dim', text: 'Process complete' },
        { type: 'dim', text: 'Written:' },
        { type: 'ok', text: '  D:\\Stems\\1_My Song_(Vocals).wav' },
        { type: 'ok', text: '  D:\\Stems\\1_My Song_(Instrumental).wav' },
        { type: 'dim', text: 'The command line guide on GitHub has every command.' }
      ]
    }
  };

  function renderCliScenario(key) {
    const scenario = CLI_SCENARIOS[key];
    if (!scenario || !cliConsoleBody) return;

    cliConsoleBody.innerHTML = '';
    scenario.lines.forEach((line) => {
      const span = document.createElement('span');
      span.className = 'console-line is-' + line.type;
      if (line.type === 'cmd') {
        const prompt = document.createElement('span');
        prompt.className = 'prompt';
        prompt.textContent = '>';
        span.appendChild(prompt);
        span.appendChild(document.createTextNode(line.text));
      } else {
        span.textContent = line.text;
      }
      cliConsoleBody.appendChild(span);
    });

    if (cliProgressBar && cliStatusLabel && cliPct) {
      cliProgressBar.style.transition = 'none';
      cliProgressBar.style.width = '18%';
      cliStatusLabel.textContent = 'GETTING THINGS READY';
      cliPct.textContent = '18%';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          cliProgressBar.style.transition = 'width 0.7s cubic-bezier(0.22, 1, 0.36, 1)';
          cliProgressBar.style.width = '100%';
          cliStatusLabel.textContent = scenario.status;
          cliPct.textContent = scenario.pct;
        });
      });
    }
  }

  cliTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      cliTabs.forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      renderCliScenario(tab.getAttribute('data-cli-tab'));
    });
  });

  renderCliScenario('batch');

  /* ------------------------------------------------------------------------
     4. AUDIO TOOLS ACCORDION + EXPAND/COLLAPSE ALL
     ------------------------------------------------------------------------ */
  const accordionItems = document.querySelectorAll('#toolsAccordion .accordion-item');
  const toggleAllBtn = document.getElementById('toggleAllToolsBtn');

  function syncToggleAllLabel() {
    if (!toggleAllBtn) return;
    const allOpen = Array.from(accordionItems).every((item) => item.classList.contains('is-open'));
    toggleAllBtn.textContent = allOpen ? 'Collapse all groups' : 'Expand all groups';
  }

  accordionItems.forEach((item) => {
    const trigger = item.querySelector('.accordion-trigger');
    if (!trigger) return;

    trigger.addEventListener('click', () => {
      const isOpen = item.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(isOpen));
      syncToggleAllLabel();
    });
  });

  if (toggleAllBtn) {
    toggleAllBtn.addEventListener('click', () => {
      const allOpen = Array.from(accordionItems).every((item) => item.classList.contains('is-open'));
      const nextState = !allOpen;
      accordionItems.forEach((item) => {
        item.classList.toggle('is-open', nextState);
        const trigger = item.querySelector('.accordion-trigger');
        if (trigger) trigger.setAttribute('aria-expanded', String(nextState));
      });
      syncToggleAllLabel();
    });
    syncToggleAllLabel();
  }

  /* ------------------------------------------------------------------------
     5. FEATURE CARD POINTER SPOTLIGHT
     ------------------------------------------------------------------------ */
  const featureCards = document.querySelectorAll('.feature-card');
  featureCards.forEach((card) => {
    card.addEventListener(
      'pointermove',
      (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      },
      { passive: true }
    );
  });

  /* ------------------------------------------------------------------------
     6. MOBILE MENU DRAWER
     ------------------------------------------------------------------------ */
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');

  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('is-open');
      mobileMenuBtn.classList.toggle('is-open', open);
      mobileMenuBtn.setAttribute('aria-expanded', String(open));
      mobileNav.setAttribute('aria-hidden', String(!open));
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileNav.classList.remove('is-open');
        mobileMenuBtn.classList.remove('is-open');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileNav.setAttribute('aria-hidden', 'true');
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. SCROLL REVEAL
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll('.reveal');
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: '0px 0px 40px 0px' }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
})();
