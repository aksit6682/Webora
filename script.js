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
        } catch (_) { }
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

    let cachedOffsets = [];
    let headerRafId = null;

    function refreshSectionOffsets() {
      cachedOffsets = navLinks.map((link) => {
        const targetId = link.getAttribute('data-nav-target');
        const section = targetId ? document.getElementById(targetId) : null;
        return {
          link,
          top: section ? section.offsetTop : Infinity
        };
      });
    }

    function updateHeader() {
      headerRafId = null;
      if (isClickScrolling) {
        clearTimeout(clickLockTimer);
        clickLockTimer = setTimeout(() => {
          isClickScrolling = false;
        }, 160);
        return;
      }

      const scrollMid = window.scrollY + window.innerHeight * 0.35;
      let currentLink = navLinks[0];
      for (let i = 0; i < cachedOffsets.length; i++) {
        if (cachedOffsets[i].top <= scrollMid) {
          currentLink = cachedOffsets[i].link;
        }
      }

      if (currentLink && currentLink !== activeNavLink) {
        setActiveLink(currentLink);
      }
    }

    function scheduleHeaderUpdate() {
      if (headerRafId === null) {
        headerRafId = requestAnimationFrame(updateHeader);
      }
    }

    refreshSectionOffsets();
    const faqSection = document.getElementById('faq');
    if (faqSection) {
      faqSection.addEventListener('toggle', refreshSectionOffsets, { capture: true, passive: true });
    }
    window.addEventListener('resize', () => {
      refreshSectionOffsets();
      scheduleHeaderUpdate();
    }, { passive: true });
    window.addEventListener('scroll', scheduleHeaderUpdate, { passive: true });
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

    const viewportGate = window.innerHeight * 0.92;
    const revealMeta = Array.from(revealEls).map((el) => {
      let delayIdx = 0;
      const parent = el.parentElement;
      if (parent) {
        const siblings = parent.children;
        for (let i = 0; i < siblings.length; i++) {
          if (siblings[i] === el) break;
          if (siblings[i].classList.contains('reveal-item')) delayIdx++;
        }
      }
      return {
        el,
        delayIdx,
        belowFold: el.getBoundingClientRect().top > viewportGate
      };
    });

    revealMeta.forEach(({ el, delayIdx, belowFold }) => {
      if (delayIdx > 0) {
        el.style.setProperty('--reveal-delay', `${Math.min(delayIdx * 90, 360)}ms`);
      }
      if (belowFold) {
        el.classList.add('will-animate');
      }
    });

    let remainingReveals = revealEls.length;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('will-animate');
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
            remainingReveals--;
            if (remainingReveals <= 0) {
              observer.disconnect();
            }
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

    const viewportCutoff = window.innerHeight * 0.94;
    const whyRects = whyItems.map((el) => el.getBoundingClientRect());
    whyItems.forEach((el, idx) => {
      el.classList.add('will-animate-why');
      const rect = whyRects[idx];
      if (rect.bottom > 0 && rect.top < viewportCutoff) {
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

    function releaseKineticLayerLater(heading) {
      heading.classList.add('is-kinetic-animating');
      setTimeout(() => {
        heading.classList.remove('is-kinetic-animating');
      }, 880);
    }

    kineticHeadings.forEach((heading) => splitHeadingToKineticChars(heading));
    const heroH1 = document.querySelector('#home h1');
    if (heroH1) {
      heroH1.classList.add('is-kinetic-hero');
      releaseKineticLayerLater(heroH1);
    }

    const isScrollableViewport =
      window.innerHeight < document.documentElement.scrollHeight - 100;
    if (isScrollableViewport && 'IntersectionObserver' in window) {
      let remainingHeadings = kineticHeadings.length - (heroH1 ? 1 : 0);
      const kio = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-kinetic-visible');
              releaseKineticLayerLater(entry.target);
              kio.unobserve(entry.target);
              remainingHeadings--;
              if (remainingHeadings <= 0) {
                kio.disconnect();
              }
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
        if (heading !== heroH1) {
          heading.classList.add('is-kinetic-visible');
          releaseKineticLayerLater(heading);
        }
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

  function initHeroScrollFallback() {
    const supportsViewTimeline =
      CSS.supports &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
    const heroStage = document.querySelector('.hero-scroll-stage');
    const heroSection = document.getElementById('home');

    if (prefersReduced || supportsViewTimeline || !heroStage || !heroSection) return;

    let ticking = false;
    let cachedHeight = Math.max(heroSection.offsetHeight, 1);

    function updateHeight() {
      cachedHeight = Math.max(heroSection.offsetHeight, 1);
    }

    function syncHeroExit() {
      ticking = false;
      const progress = Math.min(Math.max(window.scrollY / (cachedHeight * 0.85), 0), 1);
      heroStage.style.opacity = String((1 - progress * 0.85).toFixed(3));
      heroStage.style.transform = `translate3d(0, ${(-progress * 32).toFixed(1)}px, 0) scale(${(1 - progress * 0.035).toFixed(4)})`;
    }

    window.addEventListener('resize', updateHeight, { passive: true });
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
     7. Unified Real-Time 3D Interactive Water + Sculpture Stage (Single WebGL Context)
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

    // 9-tap C1 quadratic B-spline height + analytic gradient (55% fewer texture fetches)
    vec3 sampleWaterHeightAndGrad(sampler2D map, vec2 uv, vec2 texel) {
      vec2 tc = uv / texel - 0.5;
      vec2 c = floor(tc + 0.5);
      vec2 f = clamp(tc - c, -0.5, 0.5);

      vec3 bx = vec3(
        0.5 * (0.5 - f.x) * (0.5 - f.x),
        0.75 - f.x * f.x,
        0.5 * (0.5 + f.x) * (0.5 + f.x)
      );
      vec3 by = vec3(
        0.5 * (0.5 - f.y) * (0.5 - f.y),
        0.75 - f.y * f.y,
        0.5 * (0.5 + f.y) * (0.5 + f.y)
      );
      vec3 dbx = vec3(f.x - 0.5, -2.0 * f.x, f.x + 0.5);
      vec3 dby = vec3(f.y - 0.5, -2.0 * f.y, f.y + 0.5);

      float xm1 = clamp((c.x - 0.5) * texel.x, 0.0, 1.0);
      float x0  = clamp((c.x + 0.5) * texel.x, 0.0, 1.0);
      float xp1 = clamp((c.x + 1.5) * texel.x, 0.0, 1.0);
      float ym1 = clamp((c.y - 0.5) * texel.y, 0.0, 1.0);
      float y0  = clamp((c.y + 0.5) * texel.y, 0.0, 1.0);
      float yp1 = clamp((c.y + 1.5) * texel.y, 0.0, 1.0);

      vec3 rowM1 = vec3(
        decode16(texture2D(map, vec2(xm1, ym1)).rg),
        decode16(texture2D(map, vec2(x0,  ym1)).rg),
        decode16(texture2D(map, vec2(xp1, ym1)).rg)
      );
      vec3 row0 = vec3(
        decode16(texture2D(map, vec2(xm1, y0)).rg),
        decode16(texture2D(map, vec2(x0,  y0)).rg),
        decode16(texture2D(map, vec2(xp1, y0)).rg)
      );
      vec3 rowP1 = vec3(
        decode16(texture2D(map, vec2(xm1, yp1)).rg),
        decode16(texture2D(map, vec2(x0,  yp1)).rg),
        decode16(texture2D(map, vec2(xp1, yp1)).rg)
      );

      float rM1 = dot(bx, rowM1);
      float r0  = dot(bx, row0);
      float rP1 = dot(bx, rowP1);

      float hC = by.x * rM1 + by.y * r0 + by.z * rP1;
      float dhdx = (by.x * dot(dbx, rowM1) + by.y * dot(dbx, row0) + by.z * dot(dbx, rowP1)) * 2.0;
      float dhdy = (dby.x * rM1 + dby.y * r0 + dby.z * rP1) * 2.0;

      return vec3(hC, dhdx, dhdy);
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

      // Horizontal-dominant anisotropic 9-point wave propagation:
      // Expands water waves outward predominantly to the LEFT and RIGHT while keeping vertical spread minimal.
      float hL = decode16(texture2D(uPrevTex, vUv - vec2(uTexel.x, 0.0)).rg);
      float hR = decode16(texture2D(uPrevTex, vUv + vec2(uTexel.x, 0.0)).rg);
      float hD = decode16(texture2D(uPrevTex, vUv - vec2(0.0, uTexel.y)).rg);
      float hU = decode16(texture2D(uPrevTex, vUv + vec2(0.0, uTexel.y)).rg);

      float hLD = decode16(texture2D(uPrevTex, vUv + vec2(-uTexel.x, -uTexel.y)).rg);
      float hRD = decode16(texture2D(uPrevTex, vUv + vec2( uTexel.x, -uTexel.y)).rg);
      float hLU = decode16(texture2D(uPrevTex, vUv + vec2(-uTexel.x,  uTexel.y)).rg);
      float hRU = decode16(texture2D(uPrevTex, vUv + vec2( uTexel.x,  uTexel.y)).rg);

      float avg = 0.452 * (hL + hR) + 0.016 * (hD + hU) + 0.016 * (hLD + hRD + hLU + hRU);

      float tensionMod = 1.0 + 0.025 * sin(vUv.x * 16.0 + uBrushParams.w * 1.1);
      vel += (avg - h) * 0.44 * tensionMod;
      vel *= 0.980;
      h += vel;

      // Soft absorbing boundary (PML-style sponge) so ripples exit cleanly off-screen
      float edgeX = smoothstep(0.0, 0.055, vUv.x) * smoothstep(1.0, 0.945, vUv.x);
      float edgeY = smoothstep(0.0, 0.055, vUv.y) * smoothstep(1.0, 0.945, vUv.y);
      float sponge = mix(0.86, 1.0, edgeX * edgeY);
      h *= sponge;
      vel *= sponge;

      // Velocity-coupled horizontal wake & splash impulses radiating LEFT and RIGHT
      if (uBrushParams.x > 0.001 || uBrushParams.z > 0.001) {
        vec2 p = vUv * vec2(uAspect, 1.0);
        vec2 a = uBrushA * vec2(uAspect, 1.0);
        vec2 b = uBrushB * vec2(uAspect, 1.0);
        vec2 ab = b - a;
        float abLenSq = dot(ab, ab);
        float proj = abLenSq > 0.000001 ? clamp(dot(p - a, ab) / abLenSq, 0.0, 1.0) : 0.0;
        vec2 closest = a + ab * proj;
        vec2 toTex = p - closest;
        // Elliptical distance compressed vertically so ripples launch as smooth horizontal left-right waves
        float d = length(vec2(toTex.x * 0.76, toTex.y * 1.42));

        if (uBrushParams.x > 0.001) {
          float r = 0.020 + clamp(uBrushParams.y * 0.010, 0.0, 0.015);
          float core = exp(-(d * d) / (r * r));
          float horizSignBias = 0.72 + 0.34 * abs(toTex.x) / max(d, 0.001);
          float ring = exp(-pow((d - r * 1.18) / (r * 0.62), 2.0));
          vel -= core * uBrushParams.x * (0.28 + 0.14 * horizSignBias);
          vel += ring * uBrushParams.x * 0.12;
        }

        if (uBrushParams.z > 0.001) {
          float splashR = 0.026;
          float splashCore = exp(-(d * d) / (splashR * splashR));
          vel -= splashCore * uBrushParams.z * 0.48;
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
    uniform float uWaterFade;

    varying vec2 vUv;

    ${WATER_PACK_GLSL}

    // Harmonic underwater refracted light caustics pattern
    float evalCaustics(vec2 ruv, float t) {
      vec2 q = ruv * vec2(uAspect, 1.0) * 5.2;
      float c1 = sin(q.x * 1.35 + sin(q.y * 1.45 + t * 0.62)) * cos(q.y * 1.30 - sin(q.x * 1.15 - t * 0.48));
      float c2 = sin(q.x * 2.15 - cos(q.y * 1.95 - t * 0.54)) * cos(q.y * 2.20 + sin(q.x * 1.85 + t * 0.71));
      float ridge = pow(max(0.0, 1.0 - abs(c1 + c2 * 0.65) * 0.85), 3.6);
      return ridge;
    }

    void main() {
      vec3 waterSample = sampleWaterHeightAndGrad(uWaterMap, vUv, uWaterTexel);
      float hC = waterSample.x;
      vec2 fboGrad = waterSample.yz;
      float rippleStrength = length(fboGrad);

      // Early exit outside active horizontal ripple zones: saves ~80% of fullscreen GPU shader cost
      if (rippleStrength < 0.00035 && abs(hC) < 0.0006) {
        discard;
      }

      // Gentle horizontal-only ambient surface shimmer (zero vertical scroll drift)
      vec2 grad = fboGrad * 1.72;
      float totalH = hC;
      float slopeMag = length(grad);

      // True 3D tangent-space surface normal & view vector
      vec3 N = normalize(vec3(-grad.x * 7.8, -grad.y * 6.4, 1.0));
      vec3 V = normalize(vec3((0.5 - vUv.x) * 0.18, (0.5 - vUv.y) * 0.16, 1.0));

      // Snell's Law refraction index n_air / n_water = 1.0 / 1.333 = 0.75
      vec3 R = reflect(-V, N);
      vec3 refrVec = refract(-V, N, 0.75);
      vec2 refractedUv = vUv + refrVec.xy * 0.042;

      // Schlick Fresnel sky/studio reflection + water absorption gradient
      float ndv = max(dot(N, V), 0.0);
      float fresnel = clamp(0.025 + 0.975 * pow(1.0 - ndv, 4.2), 0.0, 1.0);

      // Dual-lobe Blinn-Phong specular reflections for crisp horizontal wave glints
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

      // Balanced translucency: calm water preserves crisp text legibility; ripples glow organically
      float ambientVis = smoothstep(0.008, 0.14, slopeMag + caustic * 0.06);
      float rippleVis = smoothstep(0.0015, 0.052, rippleStrength);

      float alphaDark = clamp(
        0.025 * ambientVis +
        caustic * 0.042 +
        fresnel * 0.14 +
        (specSharp * 0.18 + specBroad * 0.04) +
        rippleVis * (0.18 + rippleStrength * 0.34),
        0.0,
        0.36
      );

      float alphaLight = clamp(
        0.022 * ambientVis +
        caustic * 0.036 +
        fresnel * 0.13 +
        (specSharp * 0.18 + specBroad * 0.04) +
        rippleVis * (0.19 + rippleStrength * 0.36),
        0.0,
        0.34
      );

      gl_FragColor = vec4(finalCol, (uIsDark > 0.5 ? alphaDark : alphaLight) * uWaterFade);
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
      toneMapped: false,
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
      toneMapped: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uWaterMap: { value: readTarget.texture },
        uWaterTexel: { value: new THREE.Vector2(1 / simW, 1 / simH) },
        uIsDark: { value: 0.0 },
        uTime: { value: 0.0 },
        uAspect: { value: metrics.w / Math.max(metrics.h, 1) },
        uWaterFade: { value: 0.0 }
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
      },
      resize(newW, newH) {
        if (newW === simW && newH === simH) return;
        simW = newW;
        simH = newH;
        const nextRead = new THREE.WebGLRenderTarget(simW, simH, rtOpts);
        const nextWrite = nextRead.clone();
        const resetTex = new THREE.DataTexture(new Uint8Array([128, 0, 128, 0]), 1, 1, THREE.RGBAFormat);
        resetTex.needsUpdate = true;
        const prevT = renderer.getRenderTarget();
        simMaterial.uniforms.uReset.value = 1.0;
        simMaterial.uniforms.uPrevTex.value = resetTex;
        renderer.setRenderTarget(nextRead);
        renderer.render(simScene, simCamera);
        renderer.setRenderTarget(nextWrite);
        renderer.render(simScene, simCamera);
        renderer.setRenderTarget(prevT);
        resetTex.dispose();
        readTarget.dispose();
        writeTarget.dispose();
        readTarget = nextRead;
        writeTarget = nextWrite;
        simMaterial.uniforms.uReset.value = 0.0;
        simMaterial.uniforms.uPrevTex.value = readTarget.texture;
        simMaterial.uniforms.uTexel.value.set(1 / simW, 1 / simH);
        renderMaterial.uniforms.uWaterMap.value = readTarget.texture;
        renderMaterial.uniforms.uWaterTexel.value.set(1 / simW, 1 / simH);
      },
      dispose() {
        readTarget.dispose();
        writeTarget.dispose();
        simQuadGeom.dispose();
        simMaterial.dispose();
        renderMaterial.dispose();
      }
    };
  }

  function initLiquidGlassReflections() {
    const finePointer =
      window.matchMedia && window.matchMedia('(hover: fine)').matches;
    if (prefersReduced || !finePointer) return;

    let activePanel = null;
    let cachedRect = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = null;

    function tickReflection() {
      if (!activePanel || document.visibilityState === 'hidden') {
        rafId = null;
        return;
      }

      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.32;
      currentY += dy * 0.32;

      activePanel.style.setProperty('--lg-x', `${currentX.toFixed(1)}px`);
      activePanel.style.setProperty('--lg-y', `${currentY.toFixed(1)}px`);

      if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) {
        rafId = requestAnimationFrame(tickReflection);
      } else {
        rafId = null;
      }
    }

    const invalidateRect = () => {
      cachedRect = null;
    };
    window.addEventListener('scroll', invalidateRect, { passive: true });
    window.addEventListener('resize', invalidateRect, { passive: true });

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
          cachedRect = null;
          return;
        }

        if (panel !== activePanel || !cachedRect) {
          cachedRect = panel.getBoundingClientRect();
        }
        if (!cachedRect.width || !cachedRect.height) return;

        const nextX = event.clientX - cachedRect.left;
        const nextY = event.clientY - cachedRect.top;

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

    const stages = Array.from(document.querySelectorAll('[data-tilt-stage]'));
    if (!stages.length) return;

    const rectCache = new WeakMap();
    let layoutEpoch = 0;
    const bumpLayoutEpoch = () => {
      layoutEpoch++;
    };
    window.addEventListener('scroll', bumpLayoutEpoch, { passive: true });
    window.addEventListener('resize', bumpLayoutEpoch, { passive: true });

    stages.forEach((stage) => {
      const frame = stage.querySelector('.project-frame');
      if (!frame) return;

      stage.addEventListener(
        'pointerenter',
        () => {
          stage.setAttribute('data-tilt-active', 'true');
          rectCache.set(stage, { rect: stage.getBoundingClientRect(), epoch: layoutEpoch });
        },
        { passive: true }
      );

      stage.addEventListener(
        'pointermove',
        (event) => {
          let cached = rectCache.get(stage);
          if (!cached || cached.epoch !== layoutEpoch) {
            cached = { rect: stage.getBoundingClientRect(), epoch: layoutEpoch };
            rectCache.set(stage, cached);
          }
          const rect = cached.rect;
          if (!rect.width || !rect.height) return;
          const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
          frame.style.setProperty('--pt-rx', `${(-ny * 3.5).toFixed(2)}deg`);
          frame.style.setProperty('--pt-ry', `${(nx * 4.5).toFixed(2)}deg`);
        },
        { passive: true }
      );

      stage.addEventListener(
        'pointerleave',
        () => {
          stage.removeAttribute('data-tilt-active');
          frame.style.setProperty('--pt-rx', '0deg');
          frame.style.setProperty('--pt-ry', '0deg');
        },
        { passive: true }
      );
    });
  }

  function initWebora3DStage() {
    const canvas = document.getElementById('webora-webgl-canvas');
    const backdrop = canvas ? canvas.closest('.ambient-nebula') : null;

    function enableFallback() {
      if (backdrop) backdrop.classList.add('water-fallback-active');
    }

    if (!canvas || typeof THREE === 'undefined') {
      enableFallback();
      return { setTheme: () => { }, setReducedMotion: () => { } };
    }

    function getDeviceProfile(w, h) {
      const isSmallPhone = w < 440;
      const isCompact = w < 768;
      const cores = navigator.hardwareConcurrency || 4;
      const mem = navigator.deviceMemory || 4;
      const isLowEnd = (isCompact && (cores <= 4 || mem <= 3)) || cores <= 2;
      const nativeDpr = window.devicePixelRatio || 1;
      const baseDpr = isLowEnd
        ? 1.0
        : Math.min(nativeDpr, isSmallPhone ? 1.05 : (isCompact ? 1.12 : 1.25));
      return {
        left: 0,
        top: 0,
        w: Math.max(w, 1),
        h: Math.max(h, 1),
        isSmallPhone,
        isCompact,
        isLowEnd,
        pixelRatio: baseDpr
      };
    }

    let metrics = getDeviceProfile(window.innerWidth, window.innerHeight);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: !metrics.isCompact && !metrics.isLowEnd,
        powerPreference: metrics.isCompact ? 'default' : 'high-performance'
      });
    } catch (_) {
      enableFallback();
      return { setTheme: () => { }, setReducedMotion: () => { } };
    }

    renderer.autoClear = false;
    renderer.setPixelRatio(metrics.pixelRatio);
    renderer.setSize(metrics.w, metrics.h, false);
    if ('toneMapping' in renderer && THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.96;
    }

    // 1. Water Surface Scene + Aspect-Matched Square-Texel FBO Wave Simulation
    function computeSimGrid(profile) {
      const aspect = profile.w / Math.max(profile.h, 1);
      const targetCells = profile.isLowEnd ? 11000 : (profile.isSmallPhone ? 13500 : (profile.isCompact ? 17500 : 40000));
      return {
        w: THREE.MathUtils.clamp(Math.round(Math.sqrt(targetCells * aspect)), 64, 268),
        h: THREE.MathUtils.clamp(Math.round(Math.sqrt(targetCells / Math.max(aspect, 0.25))), 64, 224),
        aspect
      };
    }
    let simGrid = computeSimGrid(metrics);
    const waterScene = new THREE.Scene();
    const waterCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    let waterSim = null;
    try {
      waterSim = createWaterSimulation(metrics, renderer, simGrid.w, simGrid.h);
      waterScene.add(waterSim.waterMesh);
    } catch (_) {
      enableFallback();
    }

    if (prefersReduced || !waterSim) {
      enableFallback();
    }

    // 2. Hero 3D Sculpture Scene
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, metrics.w / Math.max(metrics.h, 1), 0.1, 100);
    camera.position.set(0, 0, 12);

    // Dual studio softbox environments: light-mode calibration + high-contrast liquid-glass dark mode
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

    // Directional studio accent lights match PMREM softboxes without per-pixel distance attenuation
    const cyanLight = new THREE.DirectionalLight(0x08c8f2, 0.96);
    cyanLight.position.set(3.8, 4.0, 6);
    scene.add(cyanLight);

    const electricLight = new THREE.DirectionalLight(0x176bff, 1.08);
    electricLight.position.set(-4, 3, 6);
    scene.add(electricLight);

    const violetLight = null;
    const coralLight = null;

    const heroTimeUniform = { value: 0.0 };
    const heroDarkUniform = { value: 0.0 };

    const matHeroGradient = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0.16,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: (metrics.isCompact || metrics.isLowEnd) ? 1.38 : 1.32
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

          vec3 dRoyal      = vec3(0.025, 0.145, 0.560);
          vec3 dElectric   = vec3(0.065, 0.430, 1.000);
          vec3 dCyan       = vec3(0.015, 0.800, 0.980);
          vec3 dVioletBlue = vec3(0.260, 0.230, 0.930);
          vec3 darkGrad = mix(dRoyal, dElectric, smoothstep(0.12, 0.78, wA));
          darkGrad = mix(darkGrad, dCyan, smoothstep(0.32, 0.90, wC) * 0.82);
          darkGrad = mix(darkGrad, dVioletBlue, smoothstep(0.24, 0.88, wB) * 0.62);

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

    // Flat-faceted crystal catches crisp PMREM highlights cleanly with MeshStandardMaterial (avoids double clearcoat BRDF)
    const matHeroCrystal = new THREE.MeshStandardMaterial({
      color: 0x08c8f2,
      emissive: 0x064e8a,
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.16,
      transparent: true,
      opacity: 0.78,
      envMapIntensity: 1.42
    });

    // Small accent spheres use MeshStandardMaterial + PMREM studio envMap to avoid redundant clearcoat BRDF passes
    const matViolet = new THREE.MeshStandardMaterial({
      color: 0x7057e8,
      roughness: 0.10,
      metalness: 0.16,
      envMapIntensity: 1.35
    });

    const matCoral = new THREE.MeshStandardMaterial({
      color: 0xff8066,
      roughness: 0.14,
      metalness: 0.10,
      envMapIntensity: 1.25
    });

    const matMint = new THREE.MeshStandardMaterial({
      color: 0xa5f3e8,
      roughness: 0.09,
      metalness: 0.08,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: 1.38
    });

    // Adaptive geometry tessellation (visually smooth silhouette with reduced GPU triangle load)
    const knotTubular = (metrics.isCompact || metrics.isLowEnd) ? 64 : 84;
    const knotRadial = (metrics.isCompact || metrics.isLowEnd) ? 13 : 16;
    const orbSegLg = (metrics.isCompact || metrics.isLowEnd) ? 14 : 18;
    const orbSegMd = (metrics.isCompact || metrics.isLowEnd) ? 12 : 16;
    const orbSegSm = (metrics.isCompact || metrics.isLowEnd) ? 12 : 14;

    const heroGroup = new THREE.Group();
    const knotGeom = new THREE.TorusKnotGeometry(1.18, 0.34, knotTubular, knotRadial, 2, 3);
    const crystalGeom = new THREE.IcosahedronGeometry(0.92, 0);
    const orbVioletGeom = new THREE.SphereGeometry(0.38, orbSegLg, orbSegLg);
    const orbCoralGeom = new THREE.SphereGeometry(0.28, orbSegMd, orbSegMd);
    const orbIceGeom = new THREE.SphereGeometry(0.24, orbSegSm, orbSegSm);

    const heroKnot = new THREE.Mesh(knotGeom, matHeroGradient);
    const heroCrystal = new THREE.Mesh(crystalGeom, matHeroCrystal);
    heroCrystal.position.set(1.85, -0.75, 0.8);

    const orbViolet = new THREE.Mesh(orbVioletGeom, matViolet);
    orbViolet.position.set(-1.65, 1.25, 0.6);

    const orbCoral = new THREE.Mesh(orbCoralGeom, matCoral);
    orbCoral.position.set(1.5, 1.35, -0.5);

    const orbIce = new THREE.Mesh(orbIceGeom, matMint);
    orbIce.position.set(-1.3, -1.25, 0.9);

    let heroShadow = null;
    let shTex = null;
    let shGeom = null;
    let shMat = null;
    try {
      const shCanvas = document.createElement('canvas');
      shCanvas.width = 96;
      shCanvas.height = 96;
      const shCtx = shCanvas.getContext('2d');
      if (shCtx) {
        const grad = shCtx.createRadialGradient(48, 48, 4, 48, 48, 46);
        grad.addColorStop(0, 'rgba(23, 107, 255, 0.22)');
        grad.addColorStop(0.45, 'rgba(112, 87, 232, 0.10)');
        grad.addColorStop(1, 'rgba(23, 107, 255, 0)');
        shCtx.fillStyle = grad;
        shCtx.fillRect(0, 0, 96, 96);
        shTex = new THREE.CanvasTexture(shCanvas);
        shGeom = new THREE.PlaneGeometry(4.2, 1.5);
        shMat = new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0.45, depthWrite: false });
        heroShadow = new THREE.Mesh(shGeom, shMat);
        heroShadow.position.set(0, -1.85, -1.2);
      }
    } catch (_) { }

    if (heroShadow) heroGroup.add(heroShadow);
    heroGroup.add(heroKnot, heroCrystal, orbViolet, orbCoral, orbIce);
    scene.add(heroGroup);

    const homeSection = document.getElementById('home');
    const mobileAnchorEl = document.getElementById('heroMobileSculptureAnchor');
    const projectDialogEl = document.getElementById('projectDialog');
    const mobileDrawerEl = document.getElementById('mobileDrawer');

    // Cached document-space layout metrics so requestAnimationFrame performs zero getBoundingClientRect() calls
    const layoutCache = {
      homeBottomDocY: metrics.h,
      anchorCenterDocX: metrics.w * 0.5,
      anchorCenterDocY: metrics.h * 0.48,
      anchorWidth: Math.min(metrics.w * 0.56, 224),
      anchorHeight: 140
    };

    function recomputeLayoutCache() {
      const sy = window.scrollY || 0;
      if (homeSection) {
        const hRect = homeSection.getBoundingClientRect();
        layoutCache.homeBottomDocY = hRect.bottom + sy;
      } else {
        layoutCache.homeBottomDocY = metrics.h;
      }
      if (mobileAnchorEl && metrics.isCompact) {
        const aRect = mobileAnchorEl.getBoundingClientRect();
        if (aRect.height > 0 && aRect.width > 0) {
          layoutCache.anchorCenterDocX = aRect.left + aRect.width * 0.5;
          layoutCache.anchorCenterDocY = aRect.top + sy + aRect.height * 0.5;
          layoutCache.anchorWidth = aRect.width;
          layoutCache.anchorHeight = aRect.height;
        }
      }
    }

    recomputeLayoutCache();
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(recomputeLayoutCache);
    }

    const pointer = {
      active: false,
      nx: 0,
      ny: 0,
      smoothNx: 0,
      smoothNy: 0,
      waterUvX: 0.5,
      waterUvY: 0.5,
      prevWaterUvX: 0.5,
      prevWaterUvY: 0.5
    };

    // Unified active pointer + deduplicated discrete tap/click ripple state (zero duplicate drops)
    const activePointers = new Map();
    const impulseQueue = [];
    let lastTouchTime = -10000;
    let lastDiscreteTapTime = -10000;
    let lastDiscreteTapX = -1;
    let lastDiscreteTapY = -1;

    const clock = new THREE.Clock();
    const SIM_FIXED_DT = 1 / 120;
    let maxSimSubsteps = metrics.isLowEnd ? 1 : 2;
    let simAcc = 0;
    let simEnergyTimer = 0;
    let animTime = 0;
    let rafId = null;
    let canvasDirty = false;
    let contextLost = false;
    let resizeDebounceTimer = null;

    // Runtime adaptive FPS governor
    let slowFrameCount = 0;
    let qualityDegraded = metrics.isLowEnd;

    // Pre-compile WebGL shaders once on init to prevent first-frame pipeline stalls
    try {
      renderer.compile(scene, camera);
      if (waterSim) renderer.compile(waterScene, waterCamera);
    } catch (_) { }

    function clientToWaterUv(clientX, clientY) {
      const u = THREE.MathUtils.clamp(clientX / Math.max(metrics.w, 1), 0, 1);
      const v = THREE.MathUtils.clamp(1 - clientY / Math.max(metrics.h, 1), 0, 1);
      return { u, v };
    }

    function isModalOpen() {
      return Boolean((projectDialogEl && projectDialogEl.open) || (mobileDrawerEl && mobileDrawerEl.open));
    }

    function ensureRunning() {
      if (!prefersReduced && !contextLost && document.visibilityState !== 'hidden' && !isModalOpen() && rafId === null) {
        clock.getDelta();
        renderLoop();
      }
    }

    function enqueueImpulse(ax, ay, bx, by, wake, speed, splash) {
      if (prefersReduced || contextLost || !waterSim || isModalOpen()) return;
      if (impulseQueue.length >= 6) {
        impulseQueue.shift();
      }
      impulseQueue.push({ ax, ay, bx, by, wake, speed, splash });
      simEnergyTimer = 2.4;
      ensureRunning();
    }

    function updateSculpture(elapsed, dt) {
      const w = metrics.w;
      const h = metrics.h;
      const isNarrow = metrics.isCompact;
      const sy = window.scrollY || 0;

      // Frame-rate independent exponential cursor smoothing
      const damp = 1 - Math.exp(-3.8 * dt);
      pointer.smoothNx += (pointer.nx - pointer.smoothNx) * damp;
      pointer.smoothNy += (pointer.ny - pointer.smoothNy) * damp;

      const heroBottomViewport = layoutCache.homeBottomDocY - sy;
      const heroVis = THREE.MathUtils.clamp((heroBottomViewport - h * 0.36) / Math.max(h * 0.42, 1), 0, 1);

      if (heroVis <= 0.01) {
        heroGroup.visible = false;
        return false;
      }

      heroGroup.visible = true;
      heroTimeUniform.value = elapsed;

      if (isNarrow && mobileAnchorEl) {
        const targetZ = -2.65;
        const dist = camera.position.z - targetZ;
        const halfWorldH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
        const worldPerPx = (2 * halfWorldH) / h;

        const anchorWorldW = layoutCache.anchorWidth * worldPerPx;
        const anchorWorldH = layoutCache.anchorHeight * worldPerPx;
        const ndcAnchorX = (layoutCache.anchorCenterDocX / Math.max(w, 1)) * 2 - 1;
        const targetWorldX = ndcAnchorX * halfWorldH * (w / h);
        const anchorCenterViewportY = layoutCache.anchorCenterDocY - sy;
        const ndcAnchorY = 1 - (anchorCenterViewportY / h) * 2;
        const targetWorldY = ndcAnchorY * halfWorldH;

        const fitByWidth = (anchorWorldW * 0.78) / 5.4;
        const fitByHeight = (anchorWorldH * 0.80) / 3.9;
        const maxMobileScale = w < 360 ? 0.33 : (w < 440 ? 0.38 : 0.44);
        const boundedScale = THREE.MathUtils.clamp(Math.min(fitByWidth, fitByHeight), 0.27, maxMobileScale);
        const hScale = boundedScale * (0.45 + 0.55 * heroVis);

        heroGroup.scale.setScalar(hScale);
        heroGroup.position.x = targetWorldX + pointer.smoothNx * 0.05;
        heroGroup.position.y = targetWorldY - pointer.smoothNy * 0.05;
        heroGroup.position.z = targetZ;

        if (violetLight) violetLight.intensity = heroDarkUniform.value > 0.5 ? 1.38 : 1.05;
        cyanLight.intensity = heroDarkUniform.value > 0.5 ? 1.55 : 1.05;
        electricLight.intensity = heroDarkUniform.value > 0.5 ? 1.65 : 1.16;
      } else {
        const hScale = (isNarrow ? 0.54 : 1.56) * (0.35 + 0.65 * heroVis);
        heroGroup.scale.setScalar(hScale);
        heroGroup.position.x = pointer.smoothNx * (isNarrow ? 0.12 : 0.40);
        heroGroup.position.y = 0.04 - pointer.smoothNy * 0.28 + (1 - heroVis) * 2.4;
        heroGroup.position.z = isNarrow ? -2.65 : -1.45;

        if (violetLight) violetLight.intensity = heroDarkUniform.value > 0.5 ? 1.12 : 0.92;
        cyanLight.intensity = heroDarkUniform.value > 0.5 ? 1.38 : 0.96;
        electricLight.intensity = heroDarkUniform.value > 0.5 ? 1.48 : 1.08;
      }

      heroGroup.rotation.y = elapsed * 0.22 + pointer.smoothNx * (isNarrow ? 0.18 : 0.35);
      heroGroup.rotation.x = Math.sin(elapsed * 0.35) * 0.14 - pointer.smoothNy * (isNarrow ? 0.14 : 0.26);
      heroCrystal.rotation.x = elapsed * 0.4;
      heroCrystal.rotation.y = elapsed * 0.3;
      orbViolet.position.y = 1.25 + Math.sin(elapsed * 1.1) * 0.18;
      orbCoral.position.y = 1.35 + Math.cos(elapsed * 0.95) * 0.16;
      return true;
    }

    function stepWaterSimulation(dt, elapsed) {
      if (!waterSim || prefersReduced) return false;

      const aspect = metrics.w / Math.max(metrics.h, 1);
      const simU = waterSim.simMaterial.uniforms;

      // Desktop mouse/pen continuous wake when moving across the canvas
      if (pointer.active) {
        const targetWaterU = pointer.nx * 0.5 + 0.5;
        const targetWaterV = -pointer.ny * 0.5 + 0.5;
        const waterDamp = 1 - Math.exp(-60 * dt);
        pointer.prevWaterUvX = pointer.waterUvX;
        pointer.prevWaterUvY = pointer.waterUvY;
        pointer.waterUvX += (targetWaterU - pointer.waterUvX) * waterDamp;
        pointer.waterUvY += (targetWaterV - pointer.waterUvY) * waterDamp;

        const moveUvDist = Math.hypot(
          (pointer.waterUvX - pointer.prevWaterUvX) * aspect,
          pointer.waterUvY - pointer.prevWaterUvY
        );

        if (moveUvDist > 0.0012) {
          const brushStrength = THREE.MathUtils.clamp(moveUvDist * 22.0, 0.22, 0.78);
          const uvSpeed = THREE.MathUtils.clamp(moveUvDist / Math.max(dt, 0.001), 0, 2.6);
          enqueueImpulse(
            pointer.prevWaterUvX,
            pointer.prevWaterUvY,
            pointer.waterUvX,
            pointer.waterUvY,
            brushStrength,
            uvSpeed,
            0
          );
        }
      }

      // Skip fullscreen water shader completely once ripples have smoothly faded out
      if (simEnergyTimer <= 0 && impulseQueue.length === 0) {
        simAcc = 0;
        waterSim.waterMesh.visible = false;
        return false;
      }

      waterSim.waterMesh.visible = true;

      let hadImpulse = false;
      while (impulseQueue.length > 0) {
        const imp = impulseQueue.shift();
        simU.uBrushA.value.set(imp.ax, imp.ay);
        simU.uBrushB.value.set(imp.bx, imp.by);
        simU.uBrushParams.value.set(imp.wake, imp.speed, imp.splash, elapsed);
        renderer.setRenderTarget(waterSim.writeTarget);
        renderer.render(waterSim.simScene, waterSim.simCamera);
        waterSim.swap();
        hadImpulse = true;
      }

      simEnergyTimer = Math.max(0, simEnergyTimer - dt);
      simAcc = Math.min(simAcc + dt, SIM_FIXED_DT * maxSimSubsteps);

      let steps = hadImpulse ? 1 : 0;
      if (hadImpulse && simAcc >= SIM_FIXED_DT) {
        simAcc -= SIM_FIXED_DT;
      }
      while (simAcc >= SIM_FIXED_DT && steps < maxSimSubsteps) {
        simU.uBrushParams.value.set(0, 0, 0, elapsed);
        renderer.setRenderTarget(waterSim.writeTarget);
        renderer.render(waterSim.simScene, waterSim.simCamera);
        waterSim.swap();
        simAcc -= SIM_FIXED_DT;
        steps++;
      }

      const rendU = waterSim.renderMaterial.uniforms;
      rendU.uTime.value = elapsed;
      rendU.uAspect.value = aspect;
      rendU.uWaterFade.value = THREE.MathUtils.clamp(simEnergyTimer / 0.6, 0, 1);
      return true;
    }

    function renderUnifiedFrame(dt, elapsed) {
      if (contextLost) return false;

      const waterActive = stepWaterSimulation(dt, elapsed);
      const sculptureActive = updateSculpture(elapsed, dt);

      if (!waterActive && !sculptureActive) {
        if (canvasDirty) {
          renderer.setRenderTarget(null);
          renderer.clear();
          canvasDirty = false;
        }
        return false;
      }

      canvasDirty = true;
      renderer.setRenderTarget(null);
      renderer.clear();

      if (waterActive) {
        renderer.render(waterScene, waterCamera);
      }
      if (sculptureActive) {
        if (waterActive) renderer.clearDepth();
        renderer.render(scene, camera);
      }
      return true;
    }

    function renderLoop() {
      if (contextLost || prefersReduced || document.visibilityState === 'hidden' || isModalOpen()) {
        rafId = null;
        return;
      }

      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt || 0.016, 0.05);
      animTime += dt;

      // Adaptive performance governor: step down DPR, clearcoat & substeps quickly on frame drops
      if (!qualityDegraded && rawDt > 0 && rawDt < 0.12) {
        if (rawDt > 0.0205) {
          slowFrameCount++;
          if (slowFrameCount >= 10) {
            qualityDegraded = true;
            maxSimSubsteps = 1;
            if (metrics.pixelRatio > 1.0) {
              metrics.pixelRatio = 1.0;
              renderer.setPixelRatio(1.0);
              renderer.setSize(metrics.w, metrics.h, false);
            }
          }
        } else if (slowFrameCount > 0) {
          slowFrameCount--;
        }
      }

      const drewFrame = renderUnifiedFrame(dt, animTime);
      if (drewFrame) {
        rafId = requestAnimationFrame(renderLoop);
      } else {
        rafId = null;
      }
    }

    let lastScrollTs = -10000;

    function applyResize(w, h) {
      const next = getDeviceProfile(w, h);
      const nextDpr = qualityDegraded ? 1.0 : next.pixelRatio;
      const sizeUnchanged =
        Math.abs(next.w - metrics.w) <= 2 &&
        Math.abs(next.h - metrics.h) <= 4 &&
        nextDpr === metrics.pixelRatio;

      metrics = next;
      metrics.pixelRatio = nextDpr;

      if (!sizeUnchanged) {
        camera.aspect = metrics.w / Math.max(metrics.h, 1);
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(metrics.pixelRatio);
        renderer.setSize(metrics.w, metrics.h, false);

        if (waterSim) {
          const aspect = metrics.w / Math.max(metrics.h, 1);
          waterSim.simMaterial.uniforms.uAspect.value = aspect;
          waterSim.renderMaterial.uniforms.uAspect.value = aspect;
          if (Math.abs(aspect - simGrid.aspect) / Math.max(simGrid.aspect, 0.25) > 0.25) {
            simGrid = computeSimGrid(metrics);
            waterSim.resize(simGrid.w, simGrid.h);
          }
        }
      }

      recomputeLayoutCache();
      if (prefersReduced) {
        renderUnifiedFrame(0.016, 0.6);
      } else {
        ensureRunning();
      }
    }

    function scheduleResize() {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);

      // Avoid reallocating the WebGL drawing buffer mid-scroll during mobile browser URL-bar height changes
      if (w === metrics.w && Math.abs(h - metrics.h) <= 140) {
        clearTimeout(resizeDebounceTimer);
        const checkSettle = () => {
          if (performance.now() - lastScrollTs < 260) {
            resizeDebounceTimer = setTimeout(checkSettle, 240);
            return;
          }
          applyResize(window.innerWidth, window.innerHeight);
        };
        resizeDebounceTimer = setTimeout(checkSettle, 300);
        return;
      }

      clearTimeout(resizeDebounceTimer);
      applyResize(w, h);
    }

    function triggerDiscreteSplash(clientX, clientY, strength) {
      const now = performance.now();
      // Guard against duplicate browser events / micro-bounce firing two ripples from one tap or click
      if (
        now - lastDiscreteTapTime < 150 &&
        Math.hypot(clientX - lastDiscreteTapX, clientY - lastDiscreteTapY) < 44
      ) {
        return false;
      }
      lastDiscreteTapTime = now;
      lastDiscreteTapX = clientX;
      lastDiscreteTapY = clientY;
      const { u, v } = clientToWaterUv(clientX, clientY);
      enqueueImpulse(u, v, u, v, 0, 0, strength);
      return true;
    }

    function updateMousePointerFromClient(clientX, clientY) {
      const nx = (clientX / Math.max(metrics.w, 1)) * 2 - 1;
      const ny = (clientY / Math.max(metrics.h, 1)) * 2 - 1;
      pointer.nx = nx;
      pointer.ny = ny;

      if (!pointer.active) {
        pointer.active = true;
        const { u, v } = clientToWaterUv(clientX, clientY);
        pointer.waterUvX = u;
        pointer.waterUvY = v;
        pointer.prevWaterUvX = u;
        pointer.prevWaterUvY = v;
      }
    }

    function onPointerDown(event) {
      if (prefersReduced) return;
      const now = performance.now();
      const isTouch = event.pointerType === 'touch';

      if (isTouch) {
        lastTouchTime = now;
      } else {
        // Suppress secondary mouse buttons and compatibility mouse events synthesized after a touch tap
        if (event.button !== undefined && event.button !== 0) return;
        if (now - lastTouchTime < 750) return;
        updateMousePointerFromClient(event.clientX, event.clientY);
      }

      const pid = event.pointerId !== undefined ? event.pointerId : (isTouch ? 1 : 0);
      if (activePointers.has(pid)) return;

      const { u, v } = clientToWaterUv(event.clientX, event.clientY);
      activePointers.set(pid, {
        isTouch,
        startX: event.clientX,
        startY: event.clientY,
        u,
        v,
        dragUnlocked: false
      });

      if (isTouch && activePointers.size === 1) {
        pointer.nx = (event.clientX / Math.max(metrics.w, 1)) * 2 - 1;
        pointer.ny = (event.clientY / Math.max(metrics.h, 1)) * 2 - 1;
      }

      triggerDiscreteSplash(event.clientX, event.clientY, isTouch ? 0.92 : 0.90);
    }

    function onPointerMove(event) {
      if (prefersReduced) return;
      const now = performance.now();
      const isTouch = event.pointerType === 'touch';

      if (isTouch) {
        lastTouchTime = now;
        const pid = event.pointerId !== undefined ? event.pointerId : 1;
        const tracked = activePointers.get(pid);
        if (!tracked) return;

        if (!tracked.dragUnlocked) {
          // Require clear horizontal finger drag (>14px) so a tap or vertical scroll never fires a duplicate wake
          const totalDx = Math.abs(event.clientX - tracked.startX);
          const totalDy = Math.abs(event.clientY - tracked.startY);
          if (totalDx < 14 || totalDy > totalDx * 1.15) return;
          tracked.dragUnlocked = true;
        }

        const { u, v } = clientToWaterUv(event.clientX, event.clientY);
        const aspect = metrics.w / Math.max(metrics.h, 1);
        const dx = (u - tracked.u) * aspect;
        const dy = v - tracked.v;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.002 && Math.abs(dx) >= Math.abs(dy) * 0.75) {
          const wake = THREE.MathUtils.clamp(dist * 20.0, 0.18, 0.66);
          const speed = THREE.MathUtils.clamp(dist / 0.016, 0, 2.4);
          enqueueImpulse(tracked.u, tracked.v, u, v, wake, speed, 0);
        }
        tracked.u = u;
        tracked.v = v;
        if (activePointers.size === 1) {
          pointer.nx = (event.clientX / Math.max(metrics.w, 1)) * 2 - 1;
          pointer.ny = (event.clientY / Math.max(metrics.h, 1)) * 2 - 1;
        }
        return;
      }

      if (now - lastTouchTime < 750) return;
      updateMousePointerFromClient(event.clientX, event.clientY);
      ensureRunning();
    }

    function onPointerUpOrCancel(event) {
      const pid = event.pointerId !== undefined ? event.pointerId : (event.pointerType === 'touch' ? 1 : 0);
      activePointers.delete(pid);
      if (event.pointerType === 'touch' && activePointers.size === 0) {
        pointer.active = false;
        pointer.nx = 0;
        pointer.ny = 0;
      }
    }

    function onLegacyTouchStart(event) {
      if (prefersReduced) return;
      lastTouchTime = performance.now();
      const changed = event.changedTouches;
      if (!changed || !changed.length) return;
      const touch = changed[0];
      const { u, v } = clientToWaterUv(touch.clientX, touch.clientY);
      activePointers.set(touch.identifier, {
        isTouch: true,
        startX: touch.clientX,
        startY: touch.clientY,
        u,
        v,
        dragUnlocked: false
      });
      pointer.nx = (touch.clientX / Math.max(metrics.w, 1)) * 2 - 1;
      pointer.ny = (touch.clientY / Math.max(metrics.h, 1)) * 2 - 1;
      triggerDiscreteSplash(touch.clientX, touch.clientY, 0.92);
    }

    function onLegacyTouchMove(event) {
      if (prefersReduced) return;
      lastTouchTime = performance.now();
      const changed = event.changedTouches;
      if (!changed || !changed.length) return;
      const touch = changed[0];
      const tracked = activePointers.get(touch.identifier);
      if (!tracked) return;
      if (!tracked.dragUnlocked) {
        const totalDx = Math.abs(touch.clientX - tracked.startX);
        const totalDy = Math.abs(touch.clientY - tracked.startY);
        if (totalDx < 14 || totalDy > totalDx * 1.15) return;
        tracked.dragUnlocked = true;
      }
      const { u, v } = clientToWaterUv(touch.clientX, touch.clientY);
      const aspect = metrics.w / Math.max(metrics.h, 1);
      const dx = (u - tracked.u) * aspect;
      const dy = v - tracked.v;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.002 && Math.abs(dx) >= Math.abs(dy) * 0.75) {
        const wake = THREE.MathUtils.clamp(dist * 20.0, 0.18, 0.66);
        const speed = THREE.MathUtils.clamp(dist / 0.016, 0, 2.4);
        enqueueImpulse(tracked.u, tracked.v, u, v, wake, speed, 0);
      }
      tracked.u = u;
      tracked.v = v;
    }

    function onLegacyTouchEnd(event) {
      const changed = event.changedTouches;
      if (changed) {
        for (let i = 0; i < changed.length; i++) {
          activePointers.delete(changed[i].identifier);
        }
      }
      if (!event.touches || event.touches.length === 0) {
        pointer.active = false;
        pointer.nx = 0;
        pointer.ny = 0;
      }
    }

    function onPointerEnd() {
      pointer.active = false;
      activePointers.clear();
    }

    function onScroll() {
      lastScrollTs = performance.now();

      if (prefersReduced) {
        renderUnifiedFrame(0.016, 0.6);
        return;
      }
      // Wake animation loop only when scrolling back toward the Hero section
      const heroBottomViewport = layoutCache.homeBottomDocY - (window.scrollY || 0);
      if (heroBottomViewport > metrics.h * 0.36) {
        ensureRunning();
      }
    }

    const listenerCtrl = typeof AbortController === 'function' ? new AbortController() : null;
    const listenerOpts = listenerCtrl ? { passive: true, signal: listenerCtrl.signal } : { passive: true };

    if ('PointerEvent' in window) {
      window.addEventListener('pointerdown', onPointerDown, listenerOpts);
      window.addEventListener('pointermove', onPointerMove, listenerOpts);
      window.addEventListener('pointerup', onPointerUpOrCancel, listenerOpts);
      window.addEventListener('pointercancel', onPointerUpOrCancel, listenerOpts);
    } else {
      window.addEventListener('mousedown', onPointerDown, listenerOpts);
      window.addEventListener('mousemove', onPointerMove, listenerOpts);
      window.addEventListener('mouseup', onPointerUpOrCancel, listenerOpts);
      window.addEventListener('touchstart', onLegacyTouchStart, listenerOpts);
      window.addEventListener('touchmove', onLegacyTouchMove, listenerOpts);
      window.addEventListener('touchend', onLegacyTouchEnd, listenerOpts);
      window.addEventListener('touchcancel', onLegacyTouchEnd, listenerOpts);
    }
    window.addEventListener('scroll', onScroll, listenerOpts);
    document.addEventListener('mouseleave', onPointerEnd, listenerOpts);
    window.addEventListener('blur', onPointerEnd, listenerOpts);
    window.addEventListener('resize', scheduleResize, listenerOpts);
    window.addEventListener('load', recomputeLayoutCache, listenerOpts);

    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      contextLost = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      enableFallback();
    });

    canvas.addEventListener('webglcontextrestored', () => {
      contextLost = false;
      if (backdrop && !prefersReduced) backdrop.classList.remove('water-fallback-active');
      if (waterSim) waterSim.simMaterial.uniforms.uReset.value = 1.0;
      if (!prefersReduced && rafId === null) {
        clock.getDelta();
        renderLoop();
      } else if (prefersReduced) {
        renderUnifiedFrame(0.016, 0.6);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        document.documentElement.setAttribute('data-tab-hidden', 'true');
        impulseQueue.length = 0;
        activePointers.clear();
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        document.documentElement.removeAttribute('data-tab-hidden');
        if (!prefersReduced && !contextLost && !isModalOpen() && rafId === null) {
          clock.getDelta();
          renderLoop();
        }
      }
    }, listenerOpts);

    if (projectDialogEl) {
      projectDialogEl.addEventListener('close', ensureRunning, listenerOpts);
    }
    if (mobileDrawerEl) {
      mobileDrawerEl.addEventListener('close', ensureRunning, listenerOpts);
    }

    function disposeAll() {
      if (listenerCtrl) listenerCtrl.abort();
      clearTimeout(resizeDebounceTimer);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (waterSim) waterSim.dispose();
      knotGeom.dispose();
      crystalGeom.dispose();
      orbVioletGeom.dispose();
      orbCoralGeom.dispose();
      orbIceGeom.dispose();
      matHeroGradient.dispose();
      matHeroCrystal.dispose();
      matViolet.dispose();
      matCoral.dispose();
      matMint.dispose();
      if (shGeom) shGeom.dispose();
      if (shMat) shMat.dispose();
      if (shTex) shTex.dispose();
      if (lightEnvTex) lightEnvTex.dispose();
      if (darkEnvTex) darkEnvTex.dispose();
      renderer.dispose();
    }

    window.addEventListener('pagehide', disposeAll, { once: true });

    if (!prefersReduced) {
      clock.getDelta();
      renderLoop();
    } else {
      if (waterSim) waterSim.waterMesh.visible = false;
      renderUnifiedFrame(0.016, 0.6);
    }

    return {
      setTheme: (isDark) => {
        if (waterSim) {
          waterSim.renderMaterial.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
        }
        heroDarkUniform.value = isDark ? 1.0 : 0.0;
        if (lightEnvTex && darkEnvTex) {
          scene.environment = isDark ? darkEnvTex : lightEnvTex;
        }
        if ('toneMappingExposure' in renderer) {
          renderer.toneMappingExposure = isDark ? 1.04 : 0.96;
        }

        ambientLight.intensity = isDark ? 0.16 : 0.42;
        hemiLight.color.setHex(isDark ? 0x38bdf8 : 0xbdebff);
        hemiLight.groundColor.setHex(isDark ? 0x05102b : 0x1e3a8a);
        hemiLight.intensity = isDark ? 0.28 : 0.36;
        keyLight.color.setHex(isDark ? 0xdcf4ff : 0xffffff);
        keyLight.intensity = isDark ? 0.98 : 1.08;
        cyanLight.color.setHex(isDark ? 0x08d4ff : 0x08c8f2);
        cyanLight.intensity = isDark ? 1.38 : 0.96;
        electricLight.color.setHex(0x176bff);
        electricLight.intensity = isDark ? 1.48 : 1.08;
        if (violetLight) {
          violetLight.color.setHex(isDark ? 0x5844f2 : 0x7057e8);
          violetLight.intensity = isDark ? 1.12 : 0.92;
        }

        matHeroGradient.roughness = isDark ? 0.045 : 0.085;
        matHeroGradient.metalness = isDark ? 0.14 : 0.16;
        matHeroGradient.opacity = isDark ? 0.88 : 0.86;
        matHeroGradient.envMapIntensity = isDark ? 1.85 : 1.32;

        matHeroCrystal.color.setHex(isDark ? 0x058ae8 : 0x08c8f2);
        matHeroCrystal.emissive.setHex(isDark ? 0x032259 : 0x064e8a);
        matHeroCrystal.emissiveIntensity = 0.22;
        matHeroCrystal.roughness = isDark ? 0.04 : 0.08;
        matHeroCrystal.metalness = isDark ? 0.22 : 0.16;
        matHeroCrystal.opacity = isDark ? 0.76 : 0.76;
        matHeroCrystal.envMapIntensity = isDark ? 1.95 : 1.42;

        matViolet.color.setHex(isDark ? 0x453ce0 : 0x7057e8);
        matViolet.emissive.setHex(isDark ? 0x171263 : 0x000000);
        matViolet.emissiveIntensity = isDark ? 0.22 : 0;
        matViolet.roughness = isDark ? 0.06 : 0.10;
        matViolet.envMapIntensity = isDark ? 1.72 : 1.35;

        matCoral.color.setHex(isDark ? 0x0f5ce8 : 0xff8066);
        matCoral.emissive.setHex(isDark ? 0x042166 : 0x000000);
        matCoral.emissiveIntensity = isDark ? 0.24 : 0;
        matCoral.roughness = isDark ? 0.06 : 0.14;
        matCoral.envMapIntensity = isDark ? 1.75 : 1.25;

        matMint.color.setHex(isDark ? 0x05aad8 : 0xa5f3e8);
        matMint.emissive.setHex(isDark ? 0x02355c : 0x000000);
        matMint.emissiveIntensity = isDark ? 0.22 : 0;
        matMint.roughness = isDark ? 0.06 : 0.09;
        matMint.opacity = isDark ? 0.86 : 0.88;
        matMint.envMapIntensity = isDark ? 1.75 : 1.38;

        if (heroShadow && heroShadow.material) {
          heroShadow.material.opacity = isDark ? 0.42 : 0.48;
        }
        if (prefersReduced) {
          renderUnifiedFrame(0.016, 0.6);
        } else {
          ensureRunning();
        }
      },
      setReducedMotion: (reduced) => {
        if (waterSim) waterSim.waterMesh.visible = !reduced;
        if (reduced) {
          enableFallback();
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          renderUnifiedFrame(0.016, 0.6);
        } else {
          if (backdrop && waterSim) backdrop.classList.remove('water-fallback-active');
          if (!contextLost && rafId === null) {
            clock.getDelta();
            renderLoop();
          }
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
  initSpatialServicesExplorer();
  const stageApi = initWebora3DStage();
  if (motionQuery && typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', (event) => {
      if (stageApi && typeof stageApi.setReducedMotion === 'function') {
        stageApi.setReducedMotion(event.matches);
      }
    });
  }
  initThemeController((isDark) => {
    if (stageApi && typeof stageApi.setTheme === 'function') {
      stageApi.setTheme(isDark);
    }
  });
})();
