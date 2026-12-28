/* ==========================================================================
   Webora Quantum Field — Interactive Scripts
   ========================================================================== */

(function () {
  'use strict';

  const motionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  let prefersReduced = Boolean(motionQuery && motionQuery.matches);

  if (motionQuery && typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', (event) => {
      prefersReduced = event.matches;
    });
  }

  /* ------------------------------------------------------------------------
     0. Light / Dark Color Scheme Toggle & System Sync
     ------------------------------------------------------------------------ */
  function initThemeController(onThemeChange) {
    const toggleBtn = document.getElementById('themeToggleBtn');
    const schemeMeta = document.querySelector('meta[name="color-scheme"]');
    const themeColorMeta = document.getElementById('themeColorMeta');
    const schemeQuery = window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

    function getSystemScheme() {
      return schemeQuery && schemeQuery.matches ? 'dark' : 'light';
    }

    function getStoredScheme() {
      try {
        const val = localStorage.getItem('color-scheme');
        return val === 'light' || val === 'dark' ? val : null;
      } catch (_) {
        return null;
      }
    }

    function getEffectiveScheme() {
      return getStoredScheme() || 'light';
    }

    function applyTheme() {
      const effective = getEffectiveScheme();

      if (schemeMeta) {
        schemeMeta.setAttribute('content', effective);
      }
      if (themeColorMeta) {
        themeColorMeta.setAttribute('content', effective === 'dark' ? '#07142C' : '#FFFFFF');
      }
      if (typeof onThemeChange === 'function') {
        onThemeChange(effective === 'dark');
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const target = getEffectiveScheme() === 'dark' ? 'light' : 'dark';
        try {
          if (target === 'light') {
            localStorage.removeItem('color-scheme');
          } else {
            localStorage.setItem('color-scheme', target);
          }
        } catch (_) {}
        applyTheme();
      });
    }

    if (schemeQuery && typeof schemeQuery.addEventListener === 'function') {
      schemeQuery.addEventListener('change', applyTheme);
    }

    window.addEventListener('storage', (event) => {
      if (event.key === 'color-scheme' || event.key === null) {
        applyTheme();
      }
    });

    applyTheme();
  }

  /* ------------------------------------------------------------------------
     1. Navbar Active Section Indicator (Static, No Animations)
     ------------------------------------------------------------------------ */
  function initNavbar() {
    const navLinks = Array.from(document.querySelectorAll('#primaryNavList .nav-link'));
    const brandHomeLink = document.querySelector('#siteHeader a[href="#home"]');
    if (!navLinks.length) return;

    let activeNavLink = navLinks[0];
    let clickLockTimer = null;
    let isClickScrolling = false;

    function setActiveLink(el) {
      if (!el) return;
      activeNavLink = el;
      navLinks.forEach((link) => {
        const isCurrent = link === el;
        link.classList.toggle('text-on-surface', isCurrent);
        link.classList.toggle('text-on-surface-variant', !isCurrent);
        if (isCurrent) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    function lockDuringSmoothScroll(targetEl) {
      setActiveLink(targetEl);
      isClickScrolling = true;
      clearTimeout(clickLockTimer);
      // Keep active underline pinned to clicked destination until scroll settles
      clickLockTimer = setTimeout(() => {
        isClickScrolling = false;
      }, 950);
    }

    navLinks.forEach((link) => {
      link.addEventListener('click', () => lockDuringSmoothScroll(link));
    });

    if (brandHomeLink) {
      brandHomeLink.addEventListener('click', () => lockDuringSmoothScroll(navLinks[0]));
    }

    function updateHeader() {
      if (isClickScrolling) {
        clearTimeout(clickLockTimer);
        clickLockTimer = setTimeout(() => {
          isClickScrolling = false;
        }, 160);
        return;
      }

      const scrollMid = window.scrollY + window.innerHeight * 0.35;
      let currentLink = navLinks[0];
      navLinks.forEach((link) => {
        const targetId = link.getAttribute('data-nav-target');
        const section = targetId ? document.getElementById(targetId) : null;
        if (section && section.offsetTop <= scrollMid) {
          currentLink = link;
        }
      });

      if (currentLink && currentLink !== activeNavLink) {
        setActiveLink(currentLink);
      }
    }

    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();
  }

  /* ------------------------------------------------------------------------
     2. Dialog Light-Dismiss Fallback & Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function attachLightDismissFallback(dialog) {
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const insideDialog =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;

      if (!insideDialog) {
        dialog.close();
      }
    });
  }

  function initMobileDrawer() {
    const drawer = document.getElementById('mobileDrawer');
    const drawerOpen = document.getElementById('drawerOpen');
    const drawerClose = document.getElementById('drawerClose');

    if (!drawer || !drawerOpen || !drawerClose) return;

    attachLightDismissFallback(drawer);

    drawerOpen.addEventListener('click', () => {
      drawer.showModal();
      drawerOpen.setAttribute('aria-expanded', 'true');
    });

    drawerClose.addEventListener('click', () => {
      drawer.close();
    });

    drawer.addEventListener('close', () => {
      drawerOpen.setAttribute('aria-expanded', 'false');
    });

    drawer.querySelectorAll('.drawer-nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.close();
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Unified Scroll-Triggered Reveals
     ------------------------------------------------------------------------ */
  function initScrollReveals() {
    const revealEls = document.querySelectorAll('.reveal-item');
    if (!revealEls.length) return;

    const isScrollableViewport =
      window.innerHeight < document.documentElement.scrollHeight - 100;

    if (prefersReduced || !isScrollableViewport || !('IntersectionObserver' in window)) {
      return;
    }

    revealEls.forEach((el) => {
      const parent = el.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter((child) =>
          child.classList.contains('reveal-item')
        );
        const idx = siblings.indexOf(el);
        if (idx > 0) {
          el.style.setProperty('--reveal-delay', `${Math.min(idx * 90, 360)}ms`);
        }
      }

      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.92) {
        el.classList.add('will-animate');
      }
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('will-animate');
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     3a. Bidirectional Sequential Scroll Reveal for Why Webora Right Items
     ------------------------------------------------------------------------ */
  function initWhySectionReveals() {
    const whyItems = Array.from(document.querySelectorAll('#why-webora .why-reveal-item'));
    if (!whyItems.length) return;

    const isScrollableViewport =
      window.innerHeight < document.documentElement.scrollHeight - 100;

    if (prefersReduced || !isScrollableViewport || !('IntersectionObserver' in window)) {
      return;
    }

    whyItems.forEach((el) => {
      el.classList.add('will-animate-why');
      const rect = el.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight * 0.94) {
        el.classList.add('is-why-visible');
      }
    });

    let lastScrollY = window.scrollY;

    const observer = new IntersectionObserver(
      (entries) => {
        const scrollingUp = window.scrollY < lastScrollY;
        lastScrollY = window.scrollY;

        const entering = [];
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            if (!el.classList.contains('is-why-visible')) {
              entering.push(el);
            }
          } else if (entry.intersectionRatio === 0) {
            const rect = entry.boundingClientRect;
            if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
              el.style.setProperty('--why-delay', '0ms');
              el.classList.remove('is-why-visible');
            }
          }
        });

        if (scrollingUp && entering.length > 1) {
          entering.reverse();
        }
        entering.forEach((el, idx) => {
          el.style.setProperty('--why-delay', `${Math.min(idx * 75, 375)}ms`);
          el.classList.add('is-why-visible');
        });
      },
      { threshold: [0, 0.14], rootMargin: '0px 0px -4% 0px' }
    );

    whyItems.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     3b. 3D Kinetic Typography for Hero & Major Section Headings
     ------------------------------------------------------------------------ */
  function initKineticTypography() {
    const kineticHeadings = Array.from(
      document.querySelectorAll('#home h1, main section h2:not([data-no-kinetic])')
    );
    if (prefersReduced || !kineticHeadings.length) return;

    function splitHeadingToKineticChars(heading) {
      const fullText = heading.textContent.replace(/\s+/g, ' ').trim();
      heading.setAttribute('aria-label', fullText);
      heading.classList.add('kinetic-3d');
      let charIndex = 0;

      function processNode(node) {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent;
          if (!text || !text.trim()) return document.createTextNode(text);
          const frag = document.createDocumentFragment();
          const parts = text.split(/(\s+)/);
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(' '));
            } else {
              const wordSpan = document.createElement('span');
              wordSpan.className = 'kinetic-word';
              wordSpan.setAttribute('aria-hidden', 'true');
              for (const ch of part) {
                const charSpan = document.createElement('span');
                charSpan.className = 'kinetic-char';
                charSpan.textContent = ch;
                charSpan.style.setProperty('--char-delay', `${Math.min(charIndex * 14, 320)}ms`);
                wordSpan.appendChild(charSpan);
                charIndex++;
              }
              frag.appendChild(wordSpan);
            }
          });
          return frag;
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.tagName === 'BR') return node.cloneNode(false);
          if (node.classList && node.classList.contains('webora-italic-gradient')) {
            const phraseEl = document.createElement('span');
            phraseEl.className = node.classList.contains('hero-space-accent')
              ? 'kinetic-char webora-italic-gradient hero-space-accent'
              : 'kinetic-char webora-italic-gradient';
            phraseEl.setAttribute('aria-hidden', 'true');
            phraseEl.textContent = node.textContent;
            phraseEl.style.setProperty('--char-delay', `${Math.min(charIndex * 14, 320)}ms`);
            charIndex += Math.min(Math.max(node.textContent.trim().length, 1), 6);
            return phraseEl;
          }
          const clone = node.cloneNode(false);
          Array.from(node.childNodes).forEach((child) => {
            clone.appendChild(processNode(child));
          });
          return clone;
        }
        return node.cloneNode(true);
      }

      const newChildren = Array.from(heading.childNodes).map((child) => processNode(child));
      heading.textContent = '';
      newChildren.forEach((child) => heading.appendChild(child));
    }

    kineticHeadings.forEach((heading) => splitHeadingToKineticChars(heading));
    const heroH1 = document.querySelector('#home h1');
    if (heroH1) {
      heroH1.classList.add('is-kinetic-hero');
    }

    const isScrollableViewport =
      window.innerHeight < document.documentElement.scrollHeight - 100;
    if (isScrollableViewport && 'IntersectionObserver' in window) {
      const kio = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-kinetic-visible');
              kio.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15 }
      );
      kineticHeadings.forEach((heading) => {
        if (heading !== heroH1) kio.observe(heading);
      });
    } else {
      kineticHeadings.forEach((heading) => {
        if (heading !== heroH1) heading.classList.add('is-kinetic-visible');
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Project Case Study Modal
     ------------------------------------------------------------------------ */
  function initProjectModal() {
    const projectData = {
      ecg: {
        category: 'Corporate Website · 01',
        title: 'ECG (Elevate Consulting Group)',
        summary:
          'A corporate advisory website presenting recruitment services, sector hiring expertise, and employee wellness programs.',
        highlights: [
          'Executive typography & tailored advisory visual identity',
          'Dedicated sections for Recruitment, Wellness & Offerings',
          'Responsive layout with clean mobile & contact navigation'
        ],
        linkLabel: 'View Source on GitHub',
        linkHref: 'https://github.com/aksit6682/elevate-consulting-website'
      },
      medchat: {
        category: 'Healthcare Web Application · 02',
        title: 'MedChat',
        summary:
          'A conversational web app that explains thyroid blood test markers via a custom Python model and answers patient questions clearly.',
        highlights: [
          'Conversational UI powered by a trained T1 thyroid model',
          'Multilingual support: English, Hindi, Assamese & Bengali',
          'Lab report image upload & Clinician Mode for batch triage'
        ],
        linkLabel: 'Open Live App',
        linkHref: 'https://medchat-hoii.onrender.com/'
      },
      silver: {
        category: 'Community Eldercare Concept · 03',
        title: 'Silver Guardian (Xhojag Bondhu)',
        summary:
          'An eldercare emergency readiness prototype (Xhojag Bondhu) designed for seniors living alone in Guwahati.',
        highlights: [
          'High-contrast 1-tap Assam 108 / 112 / 1090 emergency access',
          'Rehearsed readiness protocol & 5-Line Life Script dispatch guide',
          'GPS landmark sharing & Youth Volunteer Buddy coordination'
        ],
        linkLabel: 'Request Walkthrough',
        linkHref: '#contact'
      }
    };

    const projectDialog = document.getElementById('projectDialog');
    const dialogCategory = document.getElementById('dialogCategory');
    const dialogTitle = document.getElementById('dialogTitle');
    const dialogBody = document.getElementById('dialogBody');

    if (!projectDialog || !dialogCategory || !dialogTitle || !dialogBody) return;

    attachLightDismissFallback(projectDialog);

    function renderDialogBody(item) {
      const fragment = document.createDocumentFragment();

      const summaryP = document.createElement('p');
      summaryP.className = 'text-on-surface-variant';
      summaryP.textContent = item.summary;
      fragment.appendChild(summaryP);

      const list = document.createElement('ul');
      list.className = 'flex flex-col gap-2';
      item.highlights.forEach((highlight) => {
        const li = document.createElement('li');
        li.className = 'flex items-start gap-2';

        const bullet = document.createElement('span');
        bullet.className = 'text-secondary';
        bullet.setAttribute('aria-hidden', 'true');
        bullet.textContent = '·';

        const text = document.createElement('span');
        text.textContent = highlight;

        li.append(bullet, text);
        list.appendChild(li);
      });
      fragment.appendChild(list);

      const actionWrap = document.createElement('div');
      actionWrap.className = 'pt-2';

      const actionLink = document.createElement('a');
      actionLink.href = item.linkHref;
      actionLink.className =
        'inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-inverse-surface text-inverse-on-surface font-body text-label-lg';
      actionLink.textContent = item.linkLabel;

      if (item.linkHref.startsWith('http')) {
        actionLink.target = '_blank';
        actionLink.rel = 'noopener noreferrer';
      } else if (item.linkHref === '#contact') {
        actionLink.addEventListener('click', () => projectDialog.close());
      }

      actionWrap.appendChild(actionLink);
      fragment.appendChild(actionWrap);

      dialogBody.replaceChildren(fragment);
    }

    document.querySelectorAll('[data-project-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-project-modal');
        const item = projectData[key];
        if (!item) return;

        dialogCategory.textContent = item.category;
        dialogTitle.textContent = item.title;
        renderDialogBody(item);
        projectDialog.showModal();
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Contact Form Validation (After Interaction) & Submission
     ------------------------------------------------------------------------ */
  function initContactForm() {
    const contactForm = document.getElementById('contactForm');
    const nameInput = document.getElementById('clientName');
    const emailInput = document.getElementById('clientEmail');
    const typeInput = document.getElementById('projectType');
    const reqInput = document.getElementById('clientRequirements');
    const formConfirmation = document.getElementById('formConfirmation');
    const whatsappFallbackBtn = document.getElementById('whatsappFallbackBtn');
    const copyEnquiryBtn = document.getElementById('copyEnquiryBtn');

    if (!contactForm || !nameInput || !emailInput || !typeInput || !reqInput) return;

    let lastEnquiryText = '';
    const supportsUserInvalid = CSS.supports && CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();
    const announced = new WeakSet();
    let announceTimer = null;
    let announcedField = null;

    // Polite live region to announce validation errors on blur/change without alert spam
    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.className = 'visually-hidden';
    document.body.append(announcer);

    const strictEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function validateCustomRules(field) {
      if (field === nameInput) {
        field.setCustomValidity(field.value.trim() ? '' : 'Please enter your name.');
      } else if (field === emailInput) {
        const val = field.value.trim();
        if (!val || !strictEmailPattern.test(val)) {
          field.setCustomValidity('Please enter a valid email address.');
        } else {
          field.setCustomValidity('');
        }
      } else if (field === reqInput) {
        const val = field.value.trim();
        field.setCustomValidity(
          val.length >= 10
            ? ''
            : 'Please share a few details about your project (at least 10 characters).'
        );
      }
    }

    function linkError(el, shown) {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const errorEl = document.getElementById(errorId);
      if (errorEl) {
        errorEl.hidden = !shown;
      }
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) {
        el.setAttribute('aria-describedby', ids.join(' '));
      } else {
        el.removeAttribute('aria-describedby');
      }
    }

    function announceError(el) {
      const errorEl = el.dataset.error ? document.getElementById(el.dataset.error) : null;
      if (!errorEl) return;
      const labelSpan = el.labels?.[0]?.querySelector('span');
      const labelPrefix = labelSpan ? `${labelSpan.textContent.trim()}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = `${labelPrefix}${errorEl.textContent.trim()}`;
      }, 450);
    }

    function isFieldInvalidAfterInteraction(el, forceShow = false) {
      validateCustomRules(el);
      if (supportsUserInvalid && !forceShow) {
        return el.matches(':user-invalid');
      }
      const state = dirtyState.get(el);
      if (!forceShow && !(state && state.hasBlurred && state.hasInteracted)) {
        return false;
      }
      return !el.validity.valid;
    }

    function syncFieldState(el, { announce = false, forceShow = false } = {}) {
      if (!el || !el.matches || !el.matches('input, textarea')) return;

      const invalid = isFieldInvalidAfterInteraction(el, forceShow);

      if (!supportsUserInvalid) {
        const state = dirtyState.get(el);
        const interacted = forceShow || (state && state.hasBlurred && state.hasInteracted);
        el.classList.toggle('user-invalid-fallback', Boolean(interacted && invalid));
        el.classList.toggle('user-valid-fallback', Boolean(interacted && !invalid));
      }

      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
      } else {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    }

    const validatedFields = [nameInput, emailInput, reqInput];
    validatedFields.forEach((field) => {
      syncFieldState(field);

      field.addEventListener('input', () => {
        const state = dirtyState.get(field) || { hasInteracted: false, hasBlurred: false };
        state.hasInteracted = true;
        dirtyState.set(field, state);
        syncFieldState(field);
      });

      field.addEventListener('blur', () => {
        const state = dirtyState.get(field) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(field, state);
        syncFieldState(field, { announce: true });
      });
    });

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      let firstInvalid = null;
      validatedFields.forEach((field) => {
        dirtyState.set(field, { hasInteracted: true, hasBlurred: true });
        announced.add(field);
        syncFieldState(field, { forceShow: true });
        if (!field.validity.valid && !firstInvalid) {
          firstInvalid = field;
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const nameVal = nameInput.value.trim();
      const emailVal = emailInput.value.trim();
      const reqVal = reqInput.value.trim();

      lastEnquiryText =
        `Hello Webora,\n\nName: ${nameVal}` +
        `\nEmail: ${emailVal}` +
        `\nProject Type: ${typeInput.value}` +
        `\nRequirements: ${reqVal}`;

      if (whatsappFallbackBtn) {
        const waUrl = `https://wa.me/919282998111?text=${encodeURIComponent(lastEnquiryText)}`;
        whatsappFallbackBtn.setAttribute('href', waUrl);
      }

      if (formConfirmation) {
        formConfirmation.hidden = false;
      }

      const mailtoUrl =
        `mailto:webora54@gmail.com?subject=${encodeURIComponent(`Website Project Enquiry - ${typeInput.value}`)}` +
        `&body=${encodeURIComponent(lastEnquiryText)}`;
      window.location.href = mailtoUrl;
    });

    if (copyEnquiryBtn) {
      copyEnquiryBtn.addEventListener('click', async () => {
        if (!lastEnquiryText) return;
        try {
          await navigator.clipboard.writeText(lastEnquiryText);
          copyEnquiryBtn.textContent = 'Copied!';
          setTimeout(() => {
            copyEnquiryBtn.textContent = 'Copy Message';
          }, 2000);
        } catch (_) {
          copyEnquiryBtn.textContent = 'Copy Ready';
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. Magnetic CTA Hover & Hero Scroll Exit Fallback
     ------------------------------------------------------------------------ */
  function initMagneticButtons() {
    const finePointer =
      window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    if (prefersReduced || !finePointer) return;

    const buttons = document.querySelectorAll('[data-magnetic]');
    buttons.forEach((btn) => {
      const strength = 7;

      btn.addEventListener('pointermove', (event) => {
        const rect = btn.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        btn.style.setProperty('--mag-x', `${(relX * strength).toFixed(2)}px`);
        btn.style.setProperty('--mag-y', `${(relY * strength).toFixed(2)}px`);
      });

      const resetMagnet = () => {
        btn.style.setProperty('--mag-x', '0px');
        btn.style.setProperty('--mag-y', '0px');
      };

      btn.addEventListener('pointerleave', resetMagnet);
      btn.addEventListener('blur', resetMagnet);
    });
  }

  function initHeroWorkspaceParallax() {
    const stage = document.querySelector('#heroWorkspace .ws-stage');
    const heroSection = document.getElementById('home');
    const finePointer =
      window.matchMedia && window.matchMedia('(pointer: fine)').matches;

    if (prefersReduced || !finePointer || !stage || !heroSection) return;

    const baseRx = 3;
    const baseRy = -8;
    let targetNx = 0;
    let targetNy = 0;
    let curNx = 0;
    let curNy = 0;
    let rafId = null;

    function tickParallax() {
      rafId = null;
      curNx += (targetNx - curNx) * 0.09;
      curNy += (targetNy - curNy) * 0.09;

      stage.style.setProperty('--ws-rx', `${(baseRx - curNy * 3.8).toFixed(2)}deg`);
      stage.style.setProperty('--ws-ry', `${(baseRy + curNx * 4.6).toFixed(2)}deg`);
      stage.style.setProperty('--ws-px', `${(curNx * 7).toFixed(2)}px`);
      stage.style.setProperty('--ws-py', `${(curNy * 5).toFixed(2)}px`);

      if (Math.abs(targetNx - curNx) > 0.004 || Math.abs(targetNy - curNy) > 0.004) {
        rafId = requestAnimationFrame(tickParallax);
      }
    }

    function scheduleTick() {
      if (rafId === null) {
        rafId = requestAnimationFrame(tickParallax);
      }
    }

    heroSection.addEventListener(
      'pointermove',
      (event) => {
        if (prefersReduced) return;
        const rect = heroSection.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        targetNx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
        targetNy = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
        scheduleTick();
      },
      { passive: true }
    );

    const resetParallax = () => {
      targetNx = 0;
      targetNy = 0;
      scheduleTick();
    };

    heroSection.addEventListener('pointerleave', resetParallax);
    window.addEventListener('blur', resetParallax);
  }

  function initHeroScrollFallback() {
    const supportsViewTimeline =
      CSS.supports &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
    const heroStage = document.querySelector('.hero-scroll-stage');
    const heroSection = document.getElementById('home');

    if (prefersReduced || supportsViewTimeline || !heroStage || !heroSection) return;

    let ticking = false;
    function syncHeroExit() {
      ticking = false;
      const height = Math.max(heroSection.offsetHeight, 1);
      const progress = Math.min(Math.max(window.scrollY / (height * 0.85), 0), 1);
      heroStage.style.opacity = String((1 - progress * 0.85).toFixed(3));
      heroStage.style.transform = `translate3d(0, ${(-progress * 32).toFixed(1)}px, 0) scale(${(1 - progress * 0.035).toFixed(4)})`;
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(syncHeroExit);
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     7. Real-Time 3D Interactive Water Surface (FBO Wave Solver + Refraction, Caustics & Fresnel Optics)
     ------------------------------------------------------------------------ */
  const WATER_PACK_GLSL = `
    vec2 encode16(float v) {
      float u = clamp(v * 0.5 + 0.5, 0.0, 0.99998);
      float s = u * 65535.0;
      float hi = floor(s / 256.0);
      float lo = floor(s - hi * 256.0);
      return vec2(hi / 255.0, lo / 255.0);
    }

    float decode16(vec2 rg) {
      float hi = floor(rg.x * 255.0 + 0.5);
      float lo = floor(rg.y * 255.0 + 0.5);
      float u = (hi * 256.0 + lo) / 65535.0;
      return u * 2.0 - 1.0;
    }

    // Smooth cubic Hermite interpolation over nearest-sampled 16-bit FBO heightfield
    float sampleWaterHeight(sampler2D map, vec2 uv, vec2 texel) {
      vec2 grid = uv / texel - 0.5;
      vec2 iGrid = floor(grid);
      vec2 f = clamp(grid - iGrid, 0.0, 1.0);
      vec2 s = f * f * (3.0 - 2.0 * f);
      vec2 uv00 = (iGrid + 0.5) * texel;
      vec2 uv10 = uv00 + vec2(texel.x, 0.0);
      vec2 uv01 = uv00 + vec2(0.0, texel.y);
      vec2 uv11 = uv00 + texel;

      float h00 = decode16(texture2D(map, clamp(uv00, 0.0, 1.0)).rg);
      float h10 = decode16(texture2D(map, clamp(uv10, 0.0, 1.0)).rg);
      float h01 = decode16(texture2D(map, clamp(uv01, 0.0, 1.0)).rg);
      float h11 = decode16(texture2D(map, clamp(uv11, 0.0, 1.0)).rg);

      return mix(mix(h00, h10, s.x), mix(h01, h11, s.x), s.y);
    }
  `;

  const WATER_SIM_VERTEX_SHADER = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
    }
  `;

  const WATER_SIM_FRAGMENT_SHADER = `
    precision highp float;

    uniform sampler2D uPrevTex;
    uniform vec2 uTexel;
    uniform float uAspect;
    uniform float uReset;
    uniform vec2 uBrushA;
    uniform vec2 uBrushB;
    uniform vec4 uBrushParams;

    varying vec2 vUv;

    ${WATER_PACK_GLSL}

    void main() {
      if (uReset > 0.5) {
        gl_FragColor = vec4(encode16(0.0), encode16(0.0));
        return;
      }

      vec4 centerSample = texture2D(uPrevTex, vUv);
      float h = decode16(centerSample.rg);
      float vel = decode16(centerSample.ba);

      // Isotropic 9-point Laplacian for clean circular wave fronts without grid anisotropy
      float hL = decode16(texture2D(uPrevTex, vUv - vec2(uTexel.x, 0.0)).rg);
      float hR = decode16(texture2D(uPrevTex, vUv + vec2(uTexel.x, 0.0)).rg);
      float hD = decode16(texture2D(uPrevTex, vUv - vec2(0.0, uTexel.y)).rg);
      float hU = decode16(texture2D(uPrevTex, vUv + vec2(0.0, uTexel.y)).rg);

      float hLD = decode16(texture2D(uPrevTex, vUv + vec2(-uTexel.x, -uTexel.y)).rg);
      float hRD = decode16(texture2D(uPrevTex, vUv + vec2( uTexel.x, -uTexel.y)).rg);
      float hLU = decode16(texture2D(uPrevTex, vUv + vec2(-uTexel.x,  uTexel.y)).rg);
      float hRU = decode16(texture2D(uPrevTex, vUv + vec2( uTexel.x,  uTexel.y)).rg);

      float avg = 0.20 * (hL + hR + hD + hU) + 0.05 * (hLD + hRD + hLU + hRU);

      float tensionMod = 1.0 + 0.03 * sin(vUv.x * 19.0 + vUv.y * 15.0 + uBrushParams.w * 1.1);
      vel += (avg - h) * 0.45 * tensionMod;
      vel *= 0.982;
      h += vel;

      // Soft absorbing boundary (PML-style sponge) so ripples exit cleanly off-screen
      float edgeX = smoothstep(0.0, 0.055, vUv.x) * smoothstep(1.0, 0.945, vUv.x);
      float edgeY = smoothstep(0.0, 0.055, vUv.y) * smoothstep(1.0, 0.945, vUv.y);
      float sponge = mix(0.86, 1.0, edgeX * edgeY);
      h *= sponge;
      vel *= sponge;

      // Velocity-coupled capsule wake & crisp circular splash impulses
      if (uBrushParams.x > 0.001 || uBrushParams.z > 0.001) {
        vec2 p = vUv * vec2(uAspect, 1.0);
        vec2 a = uBrushA * vec2(uAspect, 1.0);
        vec2 b = uBrushB * vec2(uAspect, 1.0);
        vec2 ab = b - a;
        float abLenSq = dot(ab, ab);
        float proj = abLenSq > 0.000001 ? clamp(dot(p - a, ab) / abLenSq, 0.0, 1.0) : 0.0;
        vec2 closest = a + ab * proj;
        vec2 toTex = p - closest;
        float d = length(toTex);

        if (uBrushParams.x > 0.001) {
          float r = 0.021 + clamp(uBrushParams.y * 0.011, 0.0, 0.016);
          float core = exp(-(d * d) / (r * r));
          float moveDirFactor = 1.0;
          if (abLenSq > 0.000001) {
            vec2 moveDir = normalize(ab);
            moveDirFactor = 0.58 + 0.55 * dot(toTex / max(d, 0.001), moveDir);
          }
          // Subtle displaced trough inside + surrounding capillary crest for realistic ring wake
          float ring = exp(-pow((d - r * 1.15) / (r * 0.65), 2.0));
          vel -= core * uBrushParams.x * (0.28 + 0.16 * moveDirFactor);
          vel += ring * uBrushParams.x * 0.11;
        }

        if (uBrushParams.z > 0.001) {
          float splashR = 0.032;
          float splashCore = exp(-(d * d) / (splashR * splashR));
          float splashRim = exp(-pow((d - splashR * 1.25) / (splashR * 0.55), 2.0));
          vel -= splashCore * uBrushParams.z * 0.42;
          vel += splashRim * uBrushParams.z * 0.15;
        }
      }

      h = clamp(h, -0.96, 0.96);
      vel = clamp(vel, -0.96, 0.96);

      gl_FragColor = vec4(encode16(h), encode16(vel));
    }
  `;

  const WATER_VERTEX_SHADER = `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
    }
  `;

  const WATER_FRAGMENT_SHADER = `
    precision highp float;

    uniform sampler2D uWaterMap;
    uniform vec2 uWaterTexel;
    uniform float uIsDark;
    uniform float uTime;
    uniform float uAspect;
    uniform vec2 uScrollOffset;

    varying vec2 vUv;

    ${WATER_PACK_GLSL}

    // Continuous 3D analytical swell height & partial derivatives (perspective-foreshortened)
    vec3 evalAmbientWaves(vec2 wp, float t) {
      vec2 p1 = vec2(wp.x * 2.25, wp.y * 2.75);
      vec2 p2 = vec2(wp.x * -1.75 + wp.y * 2.10, wp.y * 2.55);
      vec2 p3 = vec2(wp.x * 3.40 - wp.y * 2.65, wp.y * 3.90);
      vec2 p4 = vec2(wp.x * -2.90 - wp.y * 3.10, wp.y * 4.40);

      float ph1 = p1.x * 1.4 + p1.y * 0.9 - t * 0.58;
      float ph2 = p2.x * 1.6 + p2.y * 1.1 + t * 0.44;
      float ph3 = p3.x * 1.9 + p3.y * 1.5 - t * 0.82;
      float ph4 = p4.x * 2.1 + p4.y * 1.4 + t * 0.67;

      float h =
        sin(ph1) * 0.015 +
        sin(ph2) * 0.011 +
        sin(ph3) * 0.006 +
        sin(ph4) * 0.004;

      float dx =
        cos(ph1) * (0.015 * 2.25 * 1.4) +
        cos(ph2) * (0.011 * -1.75 * 1.6) +
        cos(ph3) * (0.006 * 3.40 * 1.9) +
        cos(ph4) * (0.004 * -2.90 * 2.1);

      float dy =
        cos(ph1) * (0.015 * 2.75 * 0.9) +
        cos(ph2) * (0.011 * 2.55 * 1.1) +
        cos(ph3) * (0.006 * 3.90 * 1.5) +
        cos(ph4) * (0.004 * 4.40 * 1.4);

      return vec3(h, dx, dy);
    }

    // Harmonic underwater refracted light caustics pattern
    float evalCaustics(vec2 ruv, float t) {
      vec2 q = ruv * vec2(uAspect, 1.0) * 5.2;
      float c1 = sin(q.x * 1.35 + sin(q.y * 1.45 + t * 0.62)) * cos(q.y * 1.30 - sin(q.x * 1.15 - t * 0.48));
      float c2 = sin(q.x * 2.15 - cos(q.y * 1.95 - t * 0.54)) * cos(q.y * 2.20 + sin(q.x * 1.85 + t * 0.71));
      float ridge = pow(max(0.0, 1.0 - abs(c1 + c2 * 0.65) * 0.85), 3.6);
      return ridge;
    }

    void main() {
      float hC = sampleWaterHeight(uWaterMap, vUv, uWaterTexel);
      float hL = sampleWaterHeight(uWaterMap, vUv - vec2(uWaterTexel.x, 0.0), uWaterTexel);
      float hR = sampleWaterHeight(uWaterMap, vUv + vec2(uWaterTexel.x, 0.0), uWaterTexel);
      float hD = sampleWaterHeight(uWaterMap, vUv - vec2(0.0, uWaterTexel.y), uWaterTexel);
      float hU = sampleWaterHeight(uWaterMap, vUv + vec2(0.0, uWaterTexel.y), uWaterTexel);

      vec2 fboGrad = vec2(hR - hL, hU - hD);

      // Perspective-scaled world coordinates coupled cleanly to scroll
      float perspY = mix(1.38, 0.86, clamp(vUv.y, 0.0, 1.0));
      vec2 worldP = vec2((vUv.x - 0.5) * uAspect, (vUv.y - 0.5) * perspY) + vec2(0.0, -uScrollOffset.y);
      vec3 amb = evalAmbientWaves(worldP, uTime);

      // Combined 3D surface slope (interactive circular waves + ambient fluid swell)
      vec2 grad = fboGrad * 1.65 + vec2(amb.y, amb.z) * 0.14;
      float totalH = hC + amb.x;
      float rippleStrength = length(fboGrad);
      float slopeMag = length(grad);

      // True 3D tangent-space surface normal & view vector
      vec3 N = normalize(vec3(-grad.x * 7.8, -grad.y * 7.8, 1.0));
      vec3 V = normalize(vec3((0.5 - vUv.x) * 0.18, (0.5 - vUv.y) * 0.22, 1.0));

      // Snell's Law refraction index n_air / n_water = 1.0 / 1.333 = 0.75
      vec3 R = reflect(-V, N);
      vec3 refrVec = refract(-V, N, 0.75);
      vec2 refractedUv = vUv + refrVec.xy * 0.042 + vec2(0.0, -uScrollOffset.y * 0.35);

      // Schlick Fresnel sky/studio reflection + water absorption gradient
      float ndv = max(dot(N, V), 0.0);
      float fresnel = clamp(0.025 + 0.975 * pow(1.0 - ndv, 4.2), 0.0, 1.0);

      // Dual-lobe Blinn-Phong specular reflections for crisp sunlit/studio glints
      vec3 keyDir = normalize(vec3(-0.46, 0.70, 0.54));
      vec3 rimDir = normalize(vec3(0.58, -0.32, 0.74));
      vec3 Hkey = normalize(keyDir + V);
      vec3 Hrim = normalize(rimDir + V);
      float specSharp = pow(max(dot(N, Hkey), 0.0), 84.0);
      float specBroad = pow(max(dot(N, Hkey), 0.0), 14.0);
      float specRim = pow(max(dot(N, Hrim), 0.0), 28.0);

      float caustic = evalCaustics(refractedUv, uTime);
      float rippleCausticBoost = clamp(rippleStrength * 8.5, 0.0, 0.65);
      float depthTint = clamp(0.5 - totalH * 1.45, 0.0, 1.0);

      vec3 deepWaterCol = uIsDark > 0.5
        ? vec3(0.045, 0.220, 0.560)
        : vec3(0.280, 0.620, 0.960);
      vec3 shallowWaterCol = uIsDark > 0.5
        ? vec3(0.090, 0.480, 0.920)
        : vec3(0.760, 0.920, 1.000);
      vec3 skyReflCol = uIsDark > 0.5
        ? vec3(0.240, 0.740, 1.000)
        : vec3(0.950, 0.990, 1.000);
      vec3 crestSpecCol = uIsDark > 0.5
        ? vec3(0.540, 0.920, 1.000)
        : vec3(1.000, 1.000, 1.000);

      vec3 bodyCol = mix(shallowWaterCol, deepWaterCol, depthTint * 0.62);
      bodyCol += (uIsDark > 0.5 ? vec3(0.07, 0.36, 0.62) : vec3(0.18, 0.46, 0.88)) * caustic * (0.28 + rippleCausticBoost);
      vec3 skyMix = mix(bodyCol, skyReflCol, clamp(fresnel * 1.85 + max(R.y, 0.0) * 0.14, 0.0, 0.82));

      vec3 finalCol = skyMix
        + crestSpecCol * (specSharp * 0.72 + specBroad * 0.16)
        + vec3(0.03, 0.78, 0.95) * (specRim * 0.22);

      // Balanced translucency: calm water preserves crisp text legibility; ripples & swells glow organically
      float ambientVis = smoothstep(0.008, 0.14, slopeMag + caustic * 0.06);
      float rippleVis = smoothstep(0.0018, 0.055, rippleStrength);

      float alphaDark = clamp(
        0.045 * ambientVis +
        caustic * 0.052 +
        fresnel * 0.16 +
        (specSharp * 0.22 + specBroad * 0.05) +
        rippleVis * (0.14 + rippleStrength * 0.28),
        0.0,
        0.34
      );

      float alphaLight = clamp(
        0.040 * ambientVis +
        caustic * 0.042 +
        fresnel * 0.15 +
        (specSharp * 0.20 + specBroad * 0.045) +
        rippleVis * (0.15 + rippleStrength * 0.30),
        0.0,
        0.32
      );

      gl_FragColor = vec4(finalCol, uIsDark > 0.5 ? alphaDark : alphaLight);
    }
  `;

  function createWaterSimulation(metrics, renderer, simW, simH) {
    const rtOpts = {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false
    };

    let readTarget = new THREE.WebGLRenderTarget(simW, simH, rtOpts);
    let writeTarget = readTarget.clone();

    const simScene = new THREE.Scene();
    const simCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const simQuadGeom = new THREE.PlaneGeometry(1, 1);

    const simMaterial = new THREE.ShaderMaterial({
      vertexShader: WATER_SIM_VERTEX_SHADER,
      fragmentShader: WATER_SIM_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uPrevTex: { value: readTarget.texture },
        uTexel: { value: new THREE.Vector2(1 / simW, 1 / simH) },
        uAspect: { value: metrics.w / Math.max(metrics.h, 1) },
        uReset: { value: 1.0 },
        uBrushA: { value: new THREE.Vector2(0.5, 0.5) },
        uBrushB: { value: new THREE.Vector2(0.5, 0.5) },
        uBrushParams: { value: new THREE.Vector4(0, 0, 0, 0) }
      }
    });

    const simQuad = new THREE.Mesh(simQuadGeom, simMaterial);
    simScene.add(simQuad);

    const emptyTex = new THREE.DataTexture(new Uint8Array([128, 0, 128, 0]), 1, 1, THREE.RGBAFormat);
    emptyTex.needsUpdate = true;

    const prevTarget = renderer.getRenderTarget();
    simMaterial.uniforms.uPrevTex.value = emptyTex;
    renderer.setRenderTarget(readTarget);
    renderer.render(simScene, simCamera);
    renderer.setRenderTarget(writeTarget);
    renderer.render(simScene, simCamera);
    renderer.setRenderTarget(prevTarget);
    emptyTex.dispose();
    simMaterial.uniforms.uPrevTex.value = readTarget.texture;
    simMaterial.uniforms.uReset.value = 0.0;

    const renderMaterial = new THREE.ShaderMaterial({
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uWaterMap: { value: readTarget.texture },
        uWaterTexel: { value: new THREE.Vector2(1 / simW, 1 / simH) },
        uIsDark: { value: 0.0 },
        uTime: { value: 0.0 },
        uAspect: { value: metrics.w / Math.max(metrics.h, 1) },
        uScrollOffset: { value: new THREE.Vector2(0, 0) }
      }
    });

    const waterMesh = new THREE.Mesh(simQuadGeom, renderMaterial);
    waterMesh.frustumCulled = false;
    waterMesh.visible = !prefersReduced;

    return {
      waterMesh,
      renderMaterial,
      simMaterial,
      simScene,
      simCamera,
      get readTarget() {
        return readTarget;
      },
      get writeTarget() {
        return writeTarget;
      },
      swap() {
        const tmp = readTarget;
        readTarget = writeTarget;
        writeTarget = tmp;
        simMaterial.uniforms.uPrevTex.value = readTarget.texture;
        renderMaterial.uniforms.uWaterMap.value = readTarget.texture;
      }
    };
  }

  function initWaterCursor() {
    const canvas = document.getElementById('webora-webgl-canvas');
    const backdrop = canvas ? canvas.closest('.ambient-nebula') : null;

    function enableFallback() {
      if (backdrop) backdrop.classList.add('water-fallback-active');
    }

    if (!canvas || typeof THREE === 'undefined' || prefersReduced) {
      enableFallback();
      return null;
    }

    function getMetrics() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(rect.width || window.innerWidth, 1);
      const h = Math.max(rect.height || window.innerHeight, 1);
      const isCompact = w < 768;
      const isSmallPhone = w < 540;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, isSmallPhone ? 1.15 : (isCompact ? 1.25 : 1.5));
      return {
        left: rect.left || 0,
        top: rect.top || 0,
        w,
        h,
        isCompact,
        isSmallPhone,
        pixelRatio
      };
    }

    try {
      let metrics = getMetrics();
      const simW = metrics.isSmallPhone ? 128 : (metrics.isCompact ? 160 : 288);
      const simH = metrics.isSmallPhone ? 84 : (metrics.isCompact ? 104 : 168);
      const isLowPower = metrics.isCompact && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'default'
      });
      renderer.setPixelRatio(metrics.pixelRatio);
      renderer.setSize(metrics.w, metrics.h, false);

      const waterSim = createWaterSimulation(metrics, renderer, simW, simH);
      scene.add(waterSim.waterMesh);

      const pointer = {
        active: false,
        ndcX: 0,
        ndcY: 0,
        waterUvX: 0.5,
        waterUvY: 0.5,
        prevWaterUvX: 0.5,
        prevWaterUvY: 0.5,
        pendingSplashU: 0.5,
        pendingSplashV: 0.5,
        pendingSplashStrength: 0
      };

      const clock = new THREE.Clock();
      let rafId = null;
      let contextLost = false;
      let nextIdleDrop = 1.6;
      let prevScrollY = window.scrollY || 0;
      let compactAcc = 0;

      function queueSplash(ndcX, ndcY, strength) {
        if (prefersReduced || contextLost) return;
        pointer.pendingSplashU = ndcX * 0.5 + 0.5;
        pointer.pendingSplashV = ndcY * 0.5 + 0.5;
        pointer.pendingSplashStrength = Math.max(pointer.pendingSplashStrength, strength);
      }

      // Gentle initial surface droplet so visitors see living fluid ripples right on load
      queueSplash(0.18, -0.08, 0.34);

      function renderFrame() {
        if (contextLost) return;
        const dt = Math.min(clock.getDelta(), 0.04) || 0.016;
        const elapsed = clock.elapsedTime;

        // Throttle mobile frame cadence gently to prevent overheating while preserving smooth water motion
        if (metrics.isCompact) {
          compactAcc += dt;
          if (compactAcc < 0.026 && pointer.pendingSplashStrength <= 0.01) {
            return;
          }
          compactAcc = 0;
        }

        if (!waterSim.waterMesh.visible) {
          renderer.clear();
          return;
        }

        const prevTarget = renderer.getRenderTarget();
        const targetWaterU = pointer.ndcX * 0.5 + 0.5;
        const targetWaterV = pointer.ndcY * 0.5 + 0.5;

        pointer.prevWaterUvX = pointer.waterUvX;
        pointer.prevWaterUvY = pointer.waterUvY;
        pointer.waterUvX += (targetWaterU - pointer.waterUvX) * 0.65;
        pointer.waterUvY += (targetWaterV - pointer.waterUvY) * 0.65;

        const aspect = metrics.w / Math.max(metrics.h, 1);
        const moveUvDist = Math.hypot(
          (pointer.waterUvX - pointer.prevWaterUvX) * aspect,
          pointer.waterUvY - pointer.prevWaterUvY
        );

        // Occasional subtle surface raindrop when cursor is idle so the 3D water stays naturally alive
        if (!pointer.active && pointer.pendingSplashStrength <= 0.01 && elapsed >= nextIdleDrop) {
          nextIdleDrop = elapsed + 3.2 + (Math.sin(elapsed * 1.7) * 0.5 + 0.5) * 1.4;
          const rx = Math.sin(elapsed * 0.93) * 0.56;
          const ry = Math.cos(elapsed * 0.71) * 0.48;
          pointer.pendingSplashU = rx * 0.5 + 0.5;
          pointer.pendingSplashV = ry * 0.5 + 0.5;
          pointer.pendingSplashStrength = 0.22;
        }

        const simU = waterSim.simMaterial.uniforms;
        if (pointer.pendingSplashStrength > 0.01) {
          simU.uBrushA.value.set(pointer.pendingSplashU, pointer.pendingSplashV);
          simU.uBrushB.value.set(pointer.pendingSplashU, pointer.pendingSplashV);
          simU.uBrushParams.value.set(0, 0, pointer.pendingSplashStrength, elapsed);
          pointer.pendingSplashStrength = 0;
        } else if (pointer.active && moveUvDist > 0.00045) {
          const brushStrength = THREE.MathUtils.clamp(moveUvDist * 24.0, 0.20, 0.78);
          const uvSpeed = THREE.MathUtils.clamp(moveUvDist / dt, 0, 2.6);
          simU.uBrushA.value.set(pointer.prevWaterUvX, pointer.prevWaterUvY);
          simU.uBrushB.value.set(pointer.waterUvX, pointer.waterUvY);
          simU.uBrushParams.value.set(brushStrength, uvSpeed, 0, elapsed);
        } else {
          simU.uBrushParams.value.set(0, 0, 0, elapsed);
        }

        // Substep 1: Inject stroke + propagate wave field
        renderer.setRenderTarget(waterSim.writeTarget);
        renderer.render(waterSim.simScene, waterSim.simCamera);
        waterSim.swap();

        // Substep 2: Smooth propagation step on capable hardware
        if (!isLowPower) {
          simU.uBrushParams.value.set(0, 0, 0, elapsed);
          renderer.setRenderTarget(waterSim.writeTarget);
          renderer.render(waterSim.simScene, waterSim.simCamera);
          waterSim.swap();
        }

        const rendU = waterSim.renderMaterial.uniforms;
        rendU.uTime.value = elapsed;
        rendU.uAspect.value = aspect;
        rendU.uScrollOffset.value.set(0, (window.scrollY || 0) / Math.max(metrics.h, 1) * 0.45);

        renderer.setRenderTarget(prevTarget);
        renderer.render(scene, camera);
      }

      function animate() {
        renderFrame();
        if (!prefersReduced && !contextLost && document.visibilityState !== 'hidden') {
          rafId = requestAnimationFrame(animate);
        } else {
          rafId = null;
        }
      }

      function handleResize() {
        metrics = getMetrics();
        renderer.setPixelRatio(metrics.pixelRatio);
        renderer.setSize(metrics.w, metrics.h, false);
        const aspect = metrics.w / Math.max(metrics.h, 1);
        waterSim.simMaterial.uniforms.uAspect.value = aspect;
        waterSim.renderMaterial.uniforms.uAspect.value = aspect;
        waterSim.waterMesh.visible = !prefersReduced;
      }

      function handleMove(clientX, clientY) {
        const ndcX = ((clientX - metrics.left) / Math.max(metrics.w, 1)) * 2 - 1;
        const ndcY = -((clientY - metrics.top) / Math.max(metrics.h, 1)) * 2 + 1;
        pointer.ndcX = ndcX;
        pointer.ndcY = ndcY;

        if (!pointer.active) {
          pointer.active = true;
          const u = ndcX * 0.5 + 0.5;
          const v = ndcY * 0.5 + 0.5;
          pointer.waterUvX = u;
          pointer.waterUvY = v;
          pointer.prevWaterUvX = u;
          pointer.prevWaterUvY = v;
          queueSplash(ndcX, ndcY, 0.42);
        }
      }

      if (!prefersReduced) {
        if ('PointerEvent' in window) {
          window.addEventListener(
            'pointermove',
            (event) => {
              handleMove(event.clientX, event.clientY);
            },
            { passive: true }
          );

          window.addEventListener(
            'pointerdown',
            (event) => {
              const ndcX = ((event.clientX - metrics.left) / Math.max(metrics.w, 1)) * 2 - 1;
              const ndcY = -((event.clientY - metrics.top) / Math.max(metrics.h, 1)) * 2 + 1;
              pointer.ndcX = ndcX;
              pointer.ndcY = ndcY;
              const u = ndcX * 0.5 + 0.5;
              const v = ndcY * 0.5 + 0.5;
              pointer.waterUvX = u;
              pointer.waterUvY = v;
              pointer.prevWaterUvX = u;
              pointer.prevWaterUvY = v;
              pointer.active = true;
              queueSplash(ndcX, ndcY, 0.92);
            },
            { passive: true }
          );
        } else {
          window.addEventListener('mousemove', (e) => handleMove(e.clientX, e.clientY), { passive: true });
        }

        // Native passive touch wake & splash so mobile water responds directly to finger taps and swipes
        window.addEventListener(
          'touchstart',
          (event) => {
            const touch = event.touches && event.touches[0];
            if (!touch) return;
            const ndcX = ((touch.clientX - metrics.left) / Math.max(metrics.w, 1)) * 2 - 1;
            const ndcY = -((touch.clientY - metrics.top) / Math.max(metrics.h, 1)) * 2 + 1;
            pointer.ndcX = ndcX;
            pointer.ndcY = ndcY;
            const u = ndcX * 0.5 + 0.5;
            const v = ndcY * 0.5 + 0.5;
            pointer.waterUvX = u;
            pointer.waterUvY = v;
            pointer.prevWaterUvX = u;
            pointer.prevWaterUvY = v;
            pointer.active = true;
            queueSplash(ndcX, ndcY, 0.85);
          },
          { passive: true }
        );

        window.addEventListener(
          'touchmove',
          (event) => {
            const touch = event.touches && event.touches[0];
            if (!touch) return;
            handleMove(touch.clientX, touch.clientY);
          },
          { passive: true }
        );

        window.addEventListener('touchend', () => { pointer.active = false; }, { passive: true });
        window.addEventListener('touchcancel', () => { pointer.active = false; }, { passive: true });

        // Subtle fluid response when scrolling fast across sections
        window.addEventListener(
          'scroll',
          () => {
            const curY = window.scrollY || 0;
            const deltaY = Math.abs(curY - prevScrollY);
            prevScrollY = curY;
            if (deltaY > 42 && !pointer.active) {
              nextIdleDrop = Math.min(nextIdleDrop, clock.elapsedTime + 0.08);
            }
          },
          { passive: true }
        );

        document.addEventListener('mouseleave', () => { pointer.active = false; }, { passive: true });
        window.addEventListener('blur', () => { pointer.active = false; }, { passive: true });
      }

      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        contextLost = true;
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        enableFallback();
      });

      canvas.addEventListener('webglcontextrestored', () => {
        contextLost = false;
        if (backdrop) backdrop.classList.remove('water-fallback-active');
        waterSim.simMaterial.uniforms.uReset.value = 1.0;
        if (!prefersReduced && rafId === null) {
          clock.getDelta();
          animate();
        }
      });

      if ('ResizeObserver' in window) {
        new ResizeObserver(handleResize).observe(canvas);
      } else {
        window.addEventListener('resize', handleResize);
      }

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        } else if (!prefersReduced && !contextLost && rafId === null) {
          clock.getDelta();
          animate();
        }
      });

      animate();

      return (isDark) => {
        waterSim.renderMaterial.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
      };
    } catch (_) {
      enableFallback();
      return null;
    }
  }

  function initLiquidGlassReflections() {
    if (prefersReduced) return;

    let activePanel = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = null;

    function tickReflection() {
      if (!activePanel) {
        rafId = null;
        return;
      }

      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.32;
      currentY += dy * 0.32;

      activePanel.style.setProperty('--lg-x', `${currentX.toFixed(1)}px`);
      activePanel.style.setProperty('--lg-y', `${currentY.toFixed(1)}px`);

      if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) {
        rafId = requestAnimationFrame(tickReflection);
      } else {
        rafId = null;
      }
    }

    document.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch') return;
        const target = event.target;
        const panel =
          target && typeof target.closest === 'function'
            ? target.closest('.glass-panel')
            : null;
        if (!panel || panel.closest('#siteHeader')) {
          activePanel = null;
          return;
        }

        const rect = panel.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const nextX = event.clientX - rect.left;
        const nextY = event.clientY - rect.top;

        if (panel !== activePanel) {
          activePanel = panel;
          currentX = nextX;
          currentY = nextY;
          targetX = nextX;
          targetY = nextY;
          activePanel.style.setProperty('--lg-x', `${currentX.toFixed(1)}px`);
          activePanel.style.setProperty('--lg-y', `${currentY.toFixed(1)}px`);
          return;
        }

        targetX = nextX;
        targetY = nextY;
        if (rafId === null) {
          rafId = requestAnimationFrame(tickReflection);
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     9. Spatial Services Explorer, Process Pathway, Project Tilt & 3D Sculptures
     ------------------------------------------------------------------------ */
  function initSpatialServicesExplorer(onServiceSelect) {
    const items = Array.from(document.querySelectorAll('#serviceExplorerList .service-item'));
    const counterEl = document.getElementById('serviceStageCounter');
    const photoSlides = Array.from(document.querySelectorAll('#servicePhotoPortal [data-photo-index]'));

    if (!items.length) return;
    let activeIdx = 0;

    function activateService(idx) {
      if (idx < 0 || idx >= items.length) return;
      activeIdx = idx;

      items.forEach((item, i) => {
        const isCurrent = i === idx;
        item.setAttribute('data-active', isCurrent ? 'true' : 'false');
        const btn = item.querySelector('button');
        if (btn) btn.setAttribute('aria-expanded', isCurrent ? 'true' : 'false');
      });

      photoSlides.forEach((slide, i) => {
        slide.setAttribute('data-slide-active', i === idx ? 'true' : 'false');
      });

      if (counterEl) counterEl.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;

      if (typeof onServiceSelect === 'function') {
        onServiceSelect(idx);
      }
    }

    items.forEach((item, idx) => {
      const btn = item.querySelector('button');
      if (!btn) return;
      btn.addEventListener('click', () => activateService(idx));
      btn.addEventListener('pointerenter', () => {
        if (window.matchMedia && window.matchMedia('(pointer: fine)').matches && activeIdx !== idx) {
          activateService(idx);
        }
      });
    });

    activateService(0);
  }

  function initProcessJourney() {
    const steps = Array.from(document.querySelectorAll('#processJourney .journey-step'));
    const fillEl = document.getElementById('journeyLineFill');
    if (!steps.length) return;

    function setActiveStep(idx) {
      steps.forEach((step, i) => {
        const isLit = i <= idx;
        step.setAttribute('data-step-active', isLit ? 'true' : 'false');
        const dot = step.querySelector('.journey-dot');
        const num = step.querySelector('.journey-num');
        if (dot) {
          dot.classList.toggle('bg-primary', isLit);
          dot.classList.toggle('border-primary', isLit);
          dot.classList.toggle('bg-surface-bright', !isLit);
          dot.classList.toggle('border-outline-variant', !isLit);
        }
        if (num) {
          num.classList.toggle('text-primary', isLit);
          num.classList.toggle('text-outline', !isLit);
        }
      });
      if (fillEl) {
        const progress = (idx + 1) / steps.length;
        fillEl.style.transform = `scaleX(${progress.toFixed(3)})`;
      }
    }

    steps.forEach((step, idx) => {
      step.addEventListener('click', () => setActiveStep(idx));
      step.addEventListener('pointerenter', () => {
        if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
          setActiveStep(idx);
        }
      });
    });

    setActiveStep(0);
  }

  function initProjectTiltFrames() {
    const finePointer =
      window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    if (prefersReduced || !finePointer) return;

    const stages = document.querySelectorAll('[data-tilt-stage]');
    stages.forEach((stage) => {
      const frame = stage.querySelector('.project-frame');
      if (!frame) return;

      stage.addEventListener(
        'pointermove',
        (event) => {
          const rect = stage.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
          frame.style.setProperty('--pt-rx', `${(-ny * 3.5).toFixed(2)}deg`);
          frame.style.setProperty('--pt-ry', `${(nx * 4.5).toFixed(2)}deg`);
        },
        { passive: true }
      );

      stage.addEventListener('pointerleave', () => {
        frame.style.setProperty('--pt-rx', '0deg');
        frame.style.setProperty('--pt-ry', '0deg');
      });
    });
  }

  function initSculptureStage() {
    const canvas = document.getElementById('webora-sculpture-canvas');
    if (!canvas || typeof THREE === 'undefined') {
      return { setTheme: () => {}, setServiceIndex: () => {} };
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch (_) {
      return { setTheme: () => {}, setServiceIndex: () => {} };
    }

    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if ('toneMapping' in renderer && THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.96;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 100);
    camera.position.set(0, 0, 12);

    // Dual studio softbox environments: original light-mode calibration + high-contrast liquid-glass dark mode
    let lightEnvTex = null;
    let darkEnvTex = null;
    try {
      if (typeof THREE.PMREMGenerator === 'function') {
        const pmrem = new THREE.PMREMGenerator(renderer);

        const lightEnvScene = new THREE.Scene();
        lightEnvScene.background = new THREE.Color(0x0b1f48);
        const softboxGeo = new THREE.PlaneGeometry(11, 11);
        const lightSoftboxMats = [
          new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
          new THREE.MeshBasicMaterial({ color: 0x08c8f2, side: THREE.DoubleSide }),
          new THREE.MeshBasicMaterial({ color: 0x176bff, side: THREE.DoubleSide }),
          new THREE.MeshBasicMaterial({ color: 0x7057e8, side: THREE.DoubleSide }),
          new THREE.MeshBasicMaterial({ color: 0xff8066, side: THREE.DoubleSide })
        ];
        const lTop = new THREE.Mesh(softboxGeo, lightSoftboxMats[0]);
        lTop.position.set(-2, 10, 2);
        lTop.rotation.x = Math.PI / 2;
        const lLeft = new THREE.Mesh(softboxGeo, lightSoftboxMats[1]);
        lLeft.position.set(-10, 2, 4);
        lLeft.rotation.y = Math.PI / 2;
        const lRight = new THREE.Mesh(softboxGeo, lightSoftboxMats[2]);
        lRight.position.set(10, 1, -2);
        lRight.rotation.y = -Math.PI / 2;
        const lRimViolet = new THREE.Mesh(softboxGeo, lightSoftboxMats[3]);
        lRimViolet.position.set(5, -9, -4);
        lRimViolet.rotation.x = -Math.PI / 3;
        const lRimCoral = new THREE.Mesh(softboxGeo, lightSoftboxMats[4]);
        lRimCoral.position.set(-6, -8, 4);
        lRimCoral.rotation.x = -Math.PI / 3;
        lightEnvScene.add(lTop, lLeft, lRight, lRimViolet, lRimCoral);
        lightEnvTex = pmrem.fromScene(lightEnvScene, 0.035).texture;
        lightSoftboxMats.forEach((m) => m.dispose());

        // Dark-mode studio softbox: deep sapphire cavity + sharp electric-blue/cyan specular ribbons
        const darkEnvScene = new THREE.Scene();
        darkEnvScene.background = new THREE.Color(0x02091b);
        const stripGeo = new THREE.PlaneGeometry(14, 3.2);
        const wideGeo = new THREE.PlaneGeometry(12, 10);
        const darkSoftboxMats = [
          new THREE.MeshBasicMaterial({ color: 0xd8f5ff, side: THREE.DoubleSide }),
          new THREE.MeshBasicMaterial({ color: 0x08d4ff, side: THREE.DoubleSide }),
          new THREE.MeshBasicMaterial({ color: 0x176bff, side: THREE.DoubleSide }),
          new THREE.MeshBasicMaterial({ color: 0x5243e8, side: THREE.DoubleSide }),
          new THREE.MeshBasicMaterial({ color: 0x0ea5e9, side: THREE.DoubleSide })
        ];
        const dTopRibbon = new THREE.Mesh(stripGeo, darkSoftboxMats[0]);
        dTopRibbon.position.set(-1.5, 10, 3);
        dTopRibbon.rotation.x = Math.PI / 2;
        const dLeftCyan = new THREE.Mesh(wideGeo, darkSoftboxMats[1]);
        dLeftCyan.position.set(-10, 2.5, 4);
        dLeftCyan.rotation.y = Math.PI / 2;
        const dRightElectric = new THREE.Mesh(wideGeo, darkSoftboxMats[2]);
        dRightElectric.position.set(10, 1.5, 1);
        dRightElectric.rotation.y = -Math.PI / 2;
        const dRimViolet = new THREE.Mesh(wideGeo, darkSoftboxMats[3]);
        dRimViolet.position.set(5, -9.5, -3);
        dRimViolet.rotation.x = -Math.PI / 3;
        const dRimSky = new THREE.Mesh(stripGeo, darkSoftboxMats[4]);
        dRimSky.position.set(-5.5, -8.5, 4.5);
        dRimSky.rotation.x = -Math.PI / 3;
        darkEnvScene.add(dTopRibbon, dLeftCyan, dRightElectric, dRimViolet, dRimSky);
        darkEnvTex = pmrem.fromScene(darkEnvScene, 0.024).texture;
        darkSoftboxMats.forEach((m) => m.dispose());
        stripGeo.dispose();
        wideGeo.dispose();
        softboxGeo.dispose();
        pmrem.dispose();

        scene.environment = lightEnvTex;
      }
    } catch (_) {
      // Fallback to direct lighting if PMREM is unavailable
    }

    const hemiLight = new THREE.HemisphereLight(0xbdebff, 0x1e3a8a, 0.36);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.42);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.08);
    keyLight.position.set(6, 7, 8);
    scene.add(keyLight);

    const cyanLight = new THREE.PointLight(0x08c8f2, 1.55, 24);
    cyanLight.position.set(3.8, 4.0, 6);
    scene.add(cyanLight);

    const electricLight = new THREE.PointLight(0x176bff, 1.75, 24);
    electricLight.position.set(-4, 3, 6);
    scene.add(electricLight);

    const violetLight = new THREE.PointLight(0x7057e8, 1.55, 22);
    violetLight.position.set(5, -3, 5);
    scene.add(violetLight);

    const coralLight = new THREE.PointLight(0xff8066, 1.15, 20);
    coralLight.position.set(-3, -5, 4);
    scene.add(coralLight);

    const heroTimeUniform = { value: 0.0 };
    const heroDarkUniform = { value: 0.0 };

    // Multi-color glossy & translucent physical material (preserves light mode, deep liquid-glass optics in dark mode)
    const matHeroGradient = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.12,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 1.0,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: 1.18
    });

    matHeroGradient.onBeforeCompile = (shader) => {
      shader.uniforms.uHeroTime = heroTimeUniform;
      shader.uniforms.uHeroDark = heroDarkUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vHeroPos;\nvarying vec3 vHeroNormalObj;\nvarying vec3 vHeroViewNorm;\nvarying vec3 vHeroViewPos;'
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvHeroPos = position;\nvHeroNormalObj = normalize(normal);\nvHeroViewNorm = normalize(normalMatrix * normal);\nvHeroViewPos = -(modelViewMatrix * vec4(position, 1.0)).xyz;'
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uHeroTime;\nuniform float uHeroDark;\nvarying vec3 vHeroPos;\nvarying vec3 vHeroNormalObj;\nvarying vec3 vHeroViewNorm;\nvarying vec3 vHeroViewPos;'
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float wA = 0.5 + 0.5 * sin(vHeroPos.x * 1.15 + vHeroPos.y * 0.85 + uHeroTime * 0.48);
          float wB = 0.5 + 0.5 * cos(vHeroPos.z * 1.25 - vHeroPos.y * 1.05 + uHeroTime * 0.36);
          float wC = 0.5 + 0.5 * sin((vHeroNormalObj.x + vHeroNormalObj.z) * 1.65 - uHeroTime * 0.32);

          vec3 cElectricLight = vec3(0.082, 0.396, 1.000);
          vec3 cCyanLight     = vec3(0.025, 0.745, 0.945);
          vec3 cVioletLight   = vec3(0.420, 0.310, 0.905);
          vec3 cCoralLight    = vec3(1.000, 0.482, 0.376);
          vec3 lightGrad = mix(cElectricLight, cCyanLight, smoothstep(0.14, 0.82, wA));
          lightGrad = mix(lightGrad, cVioletLight, smoothstep(0.20, 0.86, wB) * 0.78);
          lightGrad = mix(lightGrad, cCoralLight, smoothstep(0.46, 0.92, wC) * 0.44);

          // Rich dark-mode liquid glass palette: deep sapphire shadows, electric blue body, vibrant cyan & violet-blue bands
          vec3 dRoyal      = vec3(0.025, 0.145, 0.560);
          vec3 dElectric   = vec3(0.065, 0.430, 1.000);
          vec3 dCyan       = vec3(0.015, 0.800, 0.980);
          vec3 dVioletBlue = vec3(0.260, 0.230, 0.930);
          vec3 darkGrad = mix(dRoyal, dElectric, smoothstep(0.12, 0.78, wA));
          darkGrad = mix(darkGrad, dCyan, smoothstep(0.32, 0.90, wC) * 0.82);
          darkGrad = mix(darkGrad, dVioletBlue, smoothstep(0.24, 0.88, wB) * 0.62);

          vec3 weboraGrad = mix(lightGrad, darkGrad, uHeroDark);
          float ndvGlass = clamp(abs(dot(normalize(vHeroViewNorm), normalize(vHeroViewPos))), 0.0, 1.0);
          float fresnelRim = pow(1.0 - ndvGlass, 2.75);
          vec3 darkBody = mix(darkGrad * 0.58, mix(dElectric, dCyan, wC), fresnelRim * 0.66);
          diffuseColor.rgb = mix(lightGrad * 0.86, darkBody, uHeroDark);`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec3 lightEmissive = lightGrad * 0.25;
          vec3 darkEmissive = mix(dElectric, dCyan, smoothstep(0.20, 0.85, wC)) * (0.025 + fresnelRim * 0.72);
          totalEmissiveRadiance += mix(lightEmissive, darkEmissive, uHeroDark);`
        );
    };

    const matHeroCrystal = new THREE.MeshPhysicalMaterial({
      color: 0x08c8f2,
      emissive: 0x064e8a,
      emissiveIntensity: 0.22,
      roughness: 0.12,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.78,
      envMapIntensity: 1.15
    });

    const matElectric = new THREE.MeshPhysicalMaterial({
      color: 0x176bff,
      roughness: 0.12,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.25
    });

    const matIce = new THREE.MeshPhysicalMaterial({
      color: 0xbdebff,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.86,
      envMapIntensity: 1.3
    });

    const matViolet = new THREE.MeshPhysicalMaterial({
      color: 0x7057e8,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.25
    });

    const matCoral = new THREE.MeshPhysicalMaterial({
      color: 0xff8066,
      roughness: 0.2,
      metalness: 0.1,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.15
    });

    const matMint = new THREE.MeshPhysicalMaterial({
      color: 0xa5f3e8,
      roughness: 0.12,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: 1.3
    });

    // 1. Hero & Ambient Scroll Constellation (Centered Focal Piece, ~50% Larger)
    const heroGroup = new THREE.Group();
    const heroKnot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.18, 0.34, 144, 24, 2, 3), matHeroGradient);
    const heroCrystal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 0), matHeroCrystal);
    heroCrystal.position.set(1.85, -0.75, 0.8);

    const orbViolet = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 28), matViolet);
    orbViolet.position.set(-1.65, 1.25, 0.6);

    const orbCoral = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), matCoral);
    orbCoral.position.set(1.5, 1.35, -0.5);

    const orbIce = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 20), matMint);
    orbIce.position.set(-1.3, -1.25, 0.9);

    // Subtle soft ambient depth shadow halo beneath the floating 3D constellation
    let heroShadow = null;
    try {
      const shCanvas = document.createElement('canvas');
      shCanvas.width = 128;
      shCanvas.height = 128;
      const shCtx = shCanvas.getContext('2d');
      if (shCtx) {
        const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
        grad.addColorStop(0, 'rgba(23, 107, 255, 0.22)');
        grad.addColorStop(0.45, 'rgba(112, 87, 232, 0.10)');
        grad.addColorStop(1, 'rgba(23, 107, 255, 0)');
        shCtx.fillStyle = grad;
        shCtx.fillRect(0, 0, 128, 128);
        const shTex = new THREE.CanvasTexture(shCanvas);
        heroShadow = new THREE.Mesh(
          new THREE.PlaneGeometry(4.2, 1.5),
          new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0.45, depthWrite: false })
        );
        heroShadow.position.set(0, -1.85, -1.2);
      }
    } catch (_) {}

    if (heroShadow) heroGroup.add(heroShadow);
    heroGroup.add(heroKnot, heroCrystal, orbViolet, orbCoral, orbIce);
    scene.add(heroGroup);

    const homeSection = document.getElementById('home');
    const mobileAnchorEl = document.getElementById('heroMobileSculptureAnchor');
    let pointerNx = 0;
    let pointerNy = 0;
    let smoothNx = 0;
    let smoothNy = 0;
    let rafId = null;
    let wasHeroVisible = true;
    const clock = new THREE.Clock();

    function updateSceneLayout(elapsed) {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      const isNarrow = w < 768;

      smoothNx += (pointerNx - smoothNx) * 0.06;
      smoothNy += (pointerNy - smoothNy) * 0.06;

      // Hero sculpture visibility & clean exit before Services enters view
      let heroVis = 0;
      if (homeSection) {
        const hRect = homeSection.getBoundingClientRect();
        heroVis = THREE.MathUtils.clamp((hRect.bottom - h * 0.36) / Math.max(h * 0.42, 1), 0, 1);
      }

      if (heroVis > 0.01) {
        wasHeroVisible = true;
        heroGroup.visible = true;
        heroTimeUniform.value = elapsed;

        if (isNarrow && mobileAnchorEl) {
          const anchorRect = mobileAnchorEl.getBoundingClientRect();
          const targetZ = -2.25;
          const dist = camera.position.z - targetZ;
          const halfWorldH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
          const halfWorldW = halfWorldH * (w / h);
          const anchorCenterY = anchorRect.top + anchorRect.height * 0.5;
          const ndcAnchorY = 1 - (anchorCenterY / h) * 2;
          const targetWorldY = ndcAnchorY * halfWorldH;

          // Fit width cleanly across 320px–430px viewports with rich presence and side breathing room
          const maxFitScale = Math.min(0.84, (halfWorldW * 0.88) / 2.15);
          const hScale = maxFitScale * (0.45 + 0.55 * heroVis);
          heroGroup.scale.setScalar(hScale);
          heroGroup.position.x = smoothNx * 0.14;
          heroGroup.position.y = targetWorldY - smoothNy * 0.10;
          heroGroup.position.z = targetZ;

          // Subtle mobile accent boost so blue/cyan/purple studio reflections read vividly on small screens
          violetLight.intensity = heroDarkUniform.value > 0.5 ? 2.35 : 1.75;
          cyanLight.intensity = heroDarkUniform.value > 0.5 ? 2.60 : 1.70;
          electricLight.intensity = heroDarkUniform.value > 0.5 ? 2.75 : 1.90;
        } else {
          const hScale = (isNarrow ? 0.78 : 1.56) * (0.35 + 0.65 * heroVis);
          heroGroup.scale.setScalar(hScale);
          heroGroup.position.x = smoothNx * (isNarrow ? 0.18 : 0.40);
          heroGroup.position.y = 0.04 - smoothNy * 0.28 + (1 - heroVis) * 2.4;
          heroGroup.position.z = isNarrow ? -2.2 : -1.45;
          violetLight.intensity = heroDarkUniform.value > 0.5 ? 1.80 : 1.55;
          cyanLight.intensity = heroDarkUniform.value > 0.5 ? 2.25 : 1.55;
          electricLight.intensity = heroDarkUniform.value > 0.5 ? 2.40 : 1.75;
        }

        heroGroup.rotation.y = elapsed * 0.22 + smoothNx * (isNarrow ? 0.22 : 0.35);
        heroGroup.rotation.x = Math.sin(elapsed * 0.35) * 0.14 - smoothNy * (isNarrow ? 0.16 : 0.26);
        heroCrystal.rotation.x = elapsed * 0.4;
        heroCrystal.rotation.y = elapsed * 0.3;
        orbViolet.position.y = 1.25 + Math.sin(elapsed * 1.1) * 0.18;
        orbCoral.position.y = 1.35 + Math.cos(elapsed * 0.95) * 0.16;
        renderer.render(scene, camera);
      } else if (wasHeroVisible) {
        wasHeroVisible = false;
        heroGroup.visible = false;
        renderer.clear();
      }
    }

    function renderLoop() {
      rafId = requestAnimationFrame(renderLoop);
      if (document.hidden) return;
      const elapsed = prefersReduced ? 0.6 : clock.getElapsedTime();
      updateSceneLayout(elapsed);
    }

    function handleResize() {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 768 ? 1.25 : 1.75));
      renderer.setSize(w, h, false);
    }

    window.addEventListener(
      'pointermove',
      (event) => {
        if (prefersReduced) return;
        pointerNx = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
        pointerNy = (event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      },
      { passive: true }
    );

    window.addEventListener('resize', handleResize);
    if (!prefersReduced) {
      renderLoop();
    } else {
      updateSceneLayout(0.6);
      renderer.render(scene, camera);
      window.addEventListener('scroll', () => {
        updateSceneLayout(0.6);
        renderer.render(scene, camera);
      }, { passive: true });
    }

    return {
      setTheme: (isDark) => {
        heroDarkUniform.value = isDark ? 1.0 : 0.0;
        if (lightEnvTex && darkEnvTex) {
          scene.environment = isDark ? darkEnvTex : lightEnvTex;
        }
        if ('toneMappingExposure' in renderer) {
          renderer.toneMappingExposure = isDark ? 1.04 : 0.96;
        }

        // Direct & studio lighting tailored for deep midnight contrast in dark mode; unchanged in light mode
        ambientLight.intensity = isDark ? 0.16 : 0.42;
        hemiLight.color.setHex(isDark ? 0x38bdf8 : 0xbdebff);
        hemiLight.groundColor.setHex(isDark ? 0x05102b : 0x1e3a8a);
        hemiLight.intensity = isDark ? 0.28 : 0.36;
        keyLight.color.setHex(isDark ? 0xdcf4ff : 0xffffff);
        keyLight.intensity = isDark ? 0.98 : 1.08;
        cyanLight.color.setHex(isDark ? 0x08d4ff : 0x08c8f2);
        cyanLight.intensity = isDark ? 2.25 : 1.55;
        electricLight.color.setHex(0x176bff);
        electricLight.intensity = isDark ? 2.40 : 1.75;
        violetLight.color.setHex(isDark ? 0x5844f2 : 0x7057e8);
        violetLight.intensity = isDark ? 1.80 : 1.55;
        coralLight.color.setHex(isDark ? 0x0ea5e9 : 0xff8066);
        coralLight.intensity = isDark ? 1.45 : 1.15;

        // Torus-knot glass finish
        matHeroGradient.roughness = isDark ? 0.045 : 0.12;
        matHeroGradient.metalness = isDark ? 0.14 : 0.16;
        matHeroGradient.clearcoatRoughness = isDark ? 0.025 : 0.05;
        matHeroGradient.opacity = isDark ? 0.88 : 0.86;
        matHeroGradient.envMapIntensity = isDark ? 1.85 : 1.18;

        // Faceted crystal icosahedron
        matHeroCrystal.color.setHex(isDark ? 0x058ae8 : 0x08c8f2);
        matHeroCrystal.emissive.setHex(isDark ? 0x032259 : 0x064e8a);
        matHeroCrystal.emissiveIntensity = isDark ? 0.22 : 0.22;
        matHeroCrystal.roughness = isDark ? 0.05 : 0.12;
        matHeroCrystal.metalness = isDark ? 0.22 : 0.14;
        matHeroCrystal.opacity = isDark ? 0.76 : 0.76;
        matHeroCrystal.envMapIntensity = isDark ? 1.78 : 1.15;

        // Accent glass spheres: jewel violet-blue, electric blue & liquid cyan in dark mode; pastel originals in light mode
        matViolet.color.setHex(isDark ? 0x453ce0 : 0x7057e8);
        matViolet.emissive.setHex(isDark ? 0x171263 : 0x000000);
        matViolet.emissiveIntensity = isDark ? 0.22 : 0;
        matViolet.roughness = isDark ? 0.055 : 0.14;
        matViolet.envMapIntensity = isDark ? 1.72 : 1.25;

        matCoral.color.setHex(isDark ? 0x0f5ce8 : 0xff8066);
        matCoral.emissive.setHex(isDark ? 0x042166 : 0x000000);
        matCoral.emissiveIntensity = isDark ? 0.24 : 0;
        matCoral.roughness = isDark ? 0.05 : 0.2;
        matCoral.envMapIntensity = isDark ? 1.75 : 1.15;

        matMint.color.setHex(isDark ? 0x05aad8 : 0xa5f3e8);
        matMint.emissive.setHex(isDark ? 0x02355c : 0x000000);
        matMint.emissiveIntensity = isDark ? 0.22 : 0;
        matMint.roughness = isDark ? 0.05 : 0.12;
        matMint.opacity = isDark ? 0.86 : 0.88;
        matMint.envMapIntensity = isDark ? 1.75 : 1.3;

        matIce.opacity = isDark ? 0.76 : 0.86;
        if (heroShadow && heroShadow.material) {
          heroShadow.material.opacity = isDark ? 0.42 : 0.48;
        }
      }
    };
  }

  /* ------------------------------------------------------------------------
     Initialize All Sections
     ------------------------------------------------------------------------ */
  initNavbar();
  initMobileDrawer();
  initScrollReveals();
  initWhySectionReveals();
  initKineticTypography();
  initProjectModal();
  initContactForm();
  initMagneticButtons();
  initProjectTiltFrames();
  initProcessJourney();
  initLiquidGlassReflections();
  initHeroScrollFallback();
  const sculptureApi = initSculptureStage();
  initSpatialServicesExplorer();
  const updateWaterTheme = initWaterCursor();
  initThemeController((isDark) => {
    if (typeof updateWaterTheme === 'function') {
      updateWaterTheme(isDark);
    }
    if (sculptureApi && typeof sculptureApi.setTheme === 'function') {
      sculptureApi.setTheme(isDark);
    }
  });
})();
