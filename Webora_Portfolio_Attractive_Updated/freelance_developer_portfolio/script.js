(() => {
  "use strict";

  const motionQuery = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const compactQuery = window.matchMedia("(max-width: 767px)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  const allowMotion = motionQuery.matches;
  const isCompact = compactQuery.matches;
  const hasAnime = typeof window.anime === "function" && allowMotion;

  if (hasAnime) {
    document.documentElement.classList.add("anime-ready");
  }

  /* ---------- Copyright Year ---------- */
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ---------- Passive Header State & Desktop-Only Hero Parallax ---------- */
  const siteHeader = document.getElementById("siteHeader");
  const heroShell = document.getElementById("heroParallaxShell");

  if (siteHeader || (heroShell && allowMotion && !isCompact)) {
    let scrollRaf = 0;
    let lastScrolled = null;
    const parallaxLimit = Math.max(window.innerHeight * 1.15, 760);

    const syncScroll = () => {
      scrollRaf = 0;
      const y = window.scrollY;
      const scrolled = y > 12;

      if (siteHeader && scrolled !== lastScrolled) {
        lastScrolled = scrolled;
        siteHeader.classList.toggle("is-scrolled", scrolled);
      }

      if (heroShell && allowMotion && !compactQuery.matches && y <= parallaxLimit) {
        const offset = Math.max(-24, Math.min(0, -y * 0.045));
        heroShell.style.setProperty("--hero-parallax", `${offset.toFixed(1)}px`);
      }
    };

    syncScroll();
    window.addEventListener(
      "scroll",
      () => {
        if (!scrollRaf) {
          scrollRaf = requestAnimationFrame(syncScroll);
        }
      },
      { passive: true }
    );
  }

  /* ---------- Hero Stage Responsive Preview Toggle ---------- */
  const stageBody = document.getElementById("heroStagePreview");
  const stageButtons = document.querySelectorAll("[data-stage-mode]");
  if (stageBody && stageButtons.length) {
    stageButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.stageMode || "desktop";
        if (stageBody.dataset.mode === mode) return;
        stageBody.dataset.mode = mode;
        stageButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        if (hasAnime) {
          const cards = stageBody.querySelectorAll(".shell-featured-card, .shell-subcard");
          window.anime.remove(cards);
          window.anime({
            targets: cards,
            opacity: [0.65, 1],
            translateY: [6, 0],
            duration: isCompact ? 240 : 320,
            delay: isCompact ? 0 : window.anime.stagger(35),
            easing: "easeOutCubic",
            complete: () => cards.forEach((el) => el.style.removeProperty("transform"))
          });
        }
      });
    });
  }

  /* ---------- Zero-Thrash Scrollspy & Exact Subpixel Nav Indicator ---------- */
  const navDock = document.getElementById("primaryNavList");
  const navIndicator = document.getElementById("navIndicator");
  const primaryLinks = [...document.querySelectorAll(".nav-dock a[href^='#']")];
  const drawerLinks = [...document.querySelectorAll(".drawer-links a[href^='#']")];
  const allNavLinks = [...primaryLinks, ...drawerLinks];
  const trackedSections = [...document.querySelectorAll("main section[id]")];

  let navMetrics = new Map();
  let currentActiveHref = "";

  const measureNavDock = () => {
    navMetrics.clear();
    if (!navDock || !navDock.parentElement || !primaryLinks.length) return false;
    if (getComputedStyle(navDock.parentElement).display === "none") {
      navDock.classList.remove("has-indicator");
      if (navIndicator) navIndicator.style.opacity = "0";
      return false;
    }

    const dockRect = navDock.getBoundingClientRect();
    if (!dockRect.width) return false;

    navDock.classList.add("has-indicator");
    const originLeft = dockRect.left + navDock.clientLeft;
    const originTop = dockRect.top + navDock.clientTop;

    primaryLinks.forEach((link) => {
      const rect = link.getBoundingClientRect();
      navMetrics.set(link.getAttribute("href") || "", {
        left: rect.left - originLeft,
        top: rect.top - originTop,
        width: rect.width,
        height: rect.height,
        el: link
      });
    });
    return true;
  };

  const moveNavIndicator = (href, immediate = false) => {
    if (!navDock || !navIndicator) return;
    let metric = navMetrics.get(href);
    if ((!metric || !metric.width) && measureNavDock()) {
      metric = navMetrics.get(href);
    }
    if (!metric || !metric.width) return;

    primaryLinks.forEach((l) => l.classList.toggle("is-nav-active", l === metric.el));

    if (immediate || !hasAnime || parseFloat(getComputedStyle(navIndicator).opacity) === 0) {
      window.anime?.remove(navIndicator);
      navIndicator.style.transform = `translateX(${metric.left.toFixed(2)}px) translateY(${metric.top.toFixed(2)}px)`;
      navIndicator.style.width = `${metric.width.toFixed(2)}px`;
      navIndicator.style.height = `${metric.height.toFixed(2)}px`;
      navIndicator.style.opacity = "1";
    } else {
      window.anime.remove(navIndicator);
      navIndicator.style.height = `${metric.height.toFixed(2)}px`;
      window.anime({
        targets: navIndicator,
        translateX: Number(metric.left.toFixed(2)),
        translateY: Number(metric.top.toFixed(2)),
        width: Number(metric.width.toFixed(2)),
        opacity: 1,
        duration: 240,
        easing: "easeOutExpo"
      });
    }
  };

  const setActiveNavHref = (activeHref, immediate = false) => {
    if (!activeHref || (activeHref === currentActiveHref && !immediate)) return;
    currentActiveHref = activeHref;

    allNavLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === activeHref;
      link.classList.toggle("target-current", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    moveNavIndicator(activeHref, immediate);
  };

  const resyncNavIndicator = () => {
    if (measureNavDock() && currentActiveHref) {
      moveNavIndicator(currentActiveHref, true);
    }
  };

  measureNavDock();
  setActiveNavHref("#home", true);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(resyncNavIndicator);
  }

  if (trackedSections.length && "IntersectionObserver" in window) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveNavHref(`#${entry.target.id}`);
          }
        }
      },
      { rootMargin: "-36% 0px -52% 0px", threshold: 0 }
    );
    trackedSections.forEach((sec) => spyObserver.observe(sec));
  }

  let resizeRaf = 0;
  const scheduleNavSync = () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      resyncNavIndicator();
    });
  };

  if ("ResizeObserver" in window && navDock) {
    const navResizeObserver = new ResizeObserver(scheduleNavSync);
    navResizeObserver.observe(navDock);
    if (navDock.parentElement) navResizeObserver.observe(navDock.parentElement);
  }

  window.addEventListener("resize", scheduleNavSync, { passive: true });
  window.addEventListener("pageshow", scheduleNavSync);

  primaryLinks.forEach((link) => {
    link.addEventListener("click", () => {
      setActiveNavHref(link.getAttribute("href") || "#home");
    });
  });

  /* ---------- Anime.js Word-Mask Splitting & Adaptive Performance Motion ---------- */
  const splitWordsForReveal = (heading) => {
    if (!heading || heading.dataset.splitDone === "true") return [];
    const fullText = heading.textContent.replace(/\s+/g, " ").trim();
    if (!fullText) return [];
    heading.setAttribute("aria-label", fullText);

    const visualWrap = document.createElement("span");
    visualWrap.setAttribute("aria-hidden", "true");

    const buildWordSpan = (wordText, extraClass) => {
      const mask = document.createElement("span");
      mask.className = "word-mask";
      const inner = document.createElement("span");
      inner.className = extraClass ? `word-inner ${extraClass}` : "word-inner";
      inner.textContent = wordText;
      mask.append(inner);
      return mask;
    };

    const processNode = (node, extraClass = "") => {
      if (node.nodeType === Node.TEXT_NODE) {
        const parts = node.textContent.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            visualWrap.append(document.createTextNode(" "));
          } else {
            visualWrap.append(buildWordSpan(part, extraClass));
          }
        });
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === "BR") {
          visualWrap.append(document.createElement("br"));
        } else {
          const nextClass = [extraClass, node.className].filter(Boolean).join(" ");
          [...node.childNodes].forEach((child) => processNode(child, nextClass));
        }
      }
    };

    [...heading.childNodes].forEach((child) => processNode(child));
    heading.replaceChildren(visualWrap);
    heading.dataset.splitDone = "true";
    return [...visualWrap.querySelectorAll(".word-inner")];
  };

  if (hasAnime) {
    // 1. Logo Introduction
    window.anime({
      targets: ".site-header .brand",
      scale: [0.92, 1],
      opacity: [0, 1],
      translateY: [5, 0],
      duration: isCompact ? 360 : 480,
      easing: "easeOutExpo"
    });

    // 2. Hero Text Mask Reveal + Non-blocking Entrance (keep hero stage immediately visible)
    const heroHeading = document.getElementById("hero-heading");
    const heroWords = splitWordsForReveal(heroHeading);
    const heroStaggerItems = document.querySelectorAll("[data-hero-stagger]");
    const heroStage = document.querySelector("[data-hero-stage]");

    const heroTimeline = window.anime.timeline({ autoplay: true });
    if (heroWords.length) {
      heroTimeline.add({
        targets: heroWords,
        translateY: ["104%", "0%"],
        opacity: [0, 1],
        duration: isCompact ? 440 : 560,
        delay: window.anime.stagger(isCompact ? 26 : 36),
        easing: "easeOutExpo"
      });
    }
    if (heroStaggerItems.length) {
      heroTimeline.add(
        {
          targets: heroStaggerItems,
          translateY: [isCompact ? 10 : 16, 0],
          opacity: [0.15, 1],
          duration: isCompact ? 360 : 480,
          delay: isCompact ? 0 : window.anime.stagger(55),
          easing: "easeOutCubic",
          complete: () => heroStaggerItems.forEach((el) => el.style.removeProperty("transform"))
        },
        heroWords.length ? "-=340" : 0
      );
    }
    if (heroStage && !isCompact) {
      heroTimeline.add(
        {
          targets: heroStage,
          translateY: [14, 0],
          duration: 500,
          easing: "easeOutCubic",
          complete: () => heroStage.style.removeProperty("transform")
        },
        heroWords.length ? "-=400" : 0
      );
    }

    // 3. Desktop-Only Ambient Floating Motif Circles (automatically pauses when offscreen)
    const calloutBox = document.querySelector(".hero-callout-box");
    if (!isCompact && calloutBox) {
      const motifAnim = window.anime({
        targets: ".hero-callout-box .motif-circle",
        translateY: [-4, 4],
        scale: [0.96, 1.05],
        duration: 3000,
        delay: window.anime.stagger(260),
        direction: "alternate",
        loop: true,
        easing: "easeInOutSine",
        autoplay: true
      });

      if ("IntersectionObserver" in window) {
        const motifObserver = new IntersectionObserver(
          (entries) => {
            const visible = entries[0]?.isIntersecting;
            if (visible) motifAnim.play();
            else motifAnim.pause();
          },
          { threshold: 0.05 }
        );
        motifObserver.observe(calloutBox);
      }
    }

    // 4. Snappy Scroll-Triggered Group Reveals (pre-triggered slightly before entering viewport)
    const finalizeTargets = (targets) => {
      targets.forEach((el) => {
        el.style.opacity = "1";
        el.style.removeProperty("transform");
      });
    };

    const cardDuration = isCompact ? 360 : 480;
    const cardStagger = isCompact ? 28 : 48;
    const cardLift = isCompact ? 14 : 24;

    const scrollGroups = [
      {
        root: ".services-deck",
        items: ".ref-service-card",
        anim: (targets) =>
          window.anime({
            targets,
            translateY: [cardLift, 0],
            opacity: [0.08, 1],
            duration: cardDuration,
            delay: window.anime.stagger(cardStagger),
            easing: "easeOutCubic",
            complete: () => finalizeTargets(targets)
          })
      },
      {
        root: ".process-rows",
        items: ".process-row",
        anim: (targets) =>
          window.anime({
            targets,
            translateX: [isCompact ? 12 : 20, 0],
            opacity: [0.08, 1],
            duration: cardDuration,
            delay: window.anime.stagger(isCompact ? 35 : 60),
            easing: "easeOutCubic",
            complete: () => finalizeTargets(targets)
          })
      },
      {
        root: ".about-pillars-mini",
        items: ".about-mini-pill",
        anim: (targets) =>
          window.anime({
            targets,
            translateX: [isCompact ? -10 : -18, 0],
            opacity: [0.08, 1],
            duration: cardDuration,
            delay: window.anime.stagger(isCompact ? 30 : 50),
            easing: "easeOutCubic",
            complete: () => finalizeTargets(targets)
          })
      },
      {
        root: ".projects-grid",
        items: ".project-card",
        anim: (targets) =>
          window.anime({
            targets,
            translateY: [cardLift, 0],
            opacity: [0.08, 1],
            duration: cardDuration,
            delay: window.anime.stagger(isCompact ? 35 : 65),
            easing: "easeOutCubic",
            complete: () => finalizeTargets(targets)
          })
      },
      {
        root: ".advantage-grid",
        items: ".advantage-card",
        anim: (targets) =>
          window.anime({
            targets,
            translateY: [cardLift, 0],
            opacity: [0.08, 1],
            duration: cardDuration,
            delay: window.anime.stagger(cardStagger),
            easing: "easeOutCubic",
            complete: () => finalizeTargets(targets)
          })
      }
    ];

    const animatedRoots = new WeakSet();
    const runGroup = (group, rootEl) => {
      if (animatedRoots.has(rootEl)) return;
      animatedRoots.add(rootEl);
      const targets = [...rootEl.querySelectorAll(group.items)];
      targets.forEach((el) => el.classList.add("is-visible"));
      if (targets.length) group.anim(targets);
    };

    const groupObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const group = scrollGroups.find((g) => entry.target.matches(g.root));
          if (group) runGroup(group, entry.target);
          obs.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px 90px 0px", threshold: 0.01 }
    );

    scrollGroups.forEach((group) => {
      const rootEl = document.querySelector(group.root);
      if (!rootEl) return;
      const rect = rootEl.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.98) {
        runGroup(group, rootEl);
      } else {
        groupObserver.observe(rootEl);
      }
    });

    // 5. Section Headline & Single Block Reveals (desktop word-mask, mobile crisp block slide)
    const headingWordsMap = new Map();
    if (!isCompact) {
      document.querySelectorAll("main section:not(#home) h2").forEach((h2) => {
        headingWordsMap.set(h2, splitWordsForReveal(h2));
      });
    }

    const revealedEls = new WeakSet();
    const revealSingle = (el) => {
      if (revealedEls.has(el)) return;
      revealedEls.add(el);
      el.classList.add("is-visible");

      const h2 = el.matches("h2") ? el : el.querySelector("h2");
      const words = !isCompact && h2 ? headingWordsMap.get(h2) : null;

      window.anime({
        targets: el,
        translateY: [isCompact ? 10 : 16, 0],
        opacity: [0.15, 1],
        duration: isCompact ? 340 : 480,
        easing: "easeOutCubic",
        complete: () => {
          el.style.opacity = "1";
          el.style.removeProperty("transform");
        }
      });

      if (words?.length) {
        window.anime({
          targets: words,
          translateY: ["102%", "0%"],
          opacity: [0, 1],
          duration: 540,
          delay: window.anime.stagger(30),
          easing: "easeOutExpo"
        });
      }
    };

    const singleObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealSingle(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px 90px 0px", threshold: 0.01 }
    );

    document.querySelectorAll("[data-reveal]").forEach((el) => {
      if (el.closest(".services-deck, .process-rows, .about-pillars-mini, .projects-grid, .advantage-grid")) {
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.98) {
        revealSingle(el);
      } else {
        singleObserver.observe(el);
      }
    });

    // 6. Desktop-Only Icon Spring & Cursor-Following Ambient Light
    if (finePointerQuery.matches && !isCompact) {
      document.querySelectorAll(".ref-service-card, .advantage-card").forEach((card) => {
        const icon = card.querySelector(".motif-tile svg, .adv-tile svg");
        if (!icon) return;
        card.addEventListener("mouseenter", () => {
          window.anime.remove(icon);
          window.anime({
            targets: icon,
            scale: [1, 1.14, 1],
            rotate: [0, -5, 0],
            duration: 420,
            easing: "easeOutElastic(1, .75)"
          });
        });
      });

      document.querySelectorAll("[data-cursor-glow]").forEach((panel) => {
        let glowRaf = 0;
        panel.addEventListener(
          "pointermove",
          (event) => {
            if (glowRaf) return;
            glowRaf = requestAnimationFrame(() => {
              glowRaf = 0;
              const rect = panel.getBoundingClientRect();
              const x = ((event.clientX - rect.left) / rect.width) * 100;
              const y = ((event.clientY - rect.top) / rect.height) * 100;
              panel.style.setProperty("--glow-x", `${x.toFixed(1)}%`);
              panel.style.setProperty("--glow-y", `${y.toFixed(1)}%`);
            });
          },
          { passive: true }
        );
      });
    }
  } else {
    // Graceful CSS fallback when Anime.js is unavailable or reduced motion is active
    const revealTargets = [...document.querySelectorAll("[data-reveal]")];
    if (revealTargets.length && "IntersectionObserver" in window && allowMotion) {
      document.documentElement.classList.add("reveal-ready");
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px 80px 0px", threshold: 0.01 }
      );
      revealTargets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.98) el.classList.add("is-visible");
        else revealObserver.observe(el);
      });
    }
  }

  /* ---------- Mobile Navigation Drawer (<dialog> + scroll-snap) ---------- */
  const drawer = document.getElementById("mobileDrawer");
  const drawerOpenBtn = document.getElementById("drawerOpen");
  const drawerCloseBtn = document.getElementById("drawerClose");

  if (drawer && drawerOpenBtn && drawerCloseBtn) {
    const scroller = drawer.querySelector(".drawer-scroller");
    const sheet = drawer.querySelector(".drawer-sheet");

    const openDrawer = async () => {
      if (drawer.open) return;
      drawer.showModal();
      drawerOpenBtn.setAttribute("aria-expanded", "true");

      if (!CSS.supports("scroll-initial-target", "nearest")) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" });
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        );
      }

      scroller.scrollTo({ left: 0, behavior: "auto" });
    };

    const closeDrawer = () => {
      if (!drawer.open) return;
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
    };

    const onDrawerClosed = () => {
      if (!drawer.open) return;
      drawer.close();
      drawerOpenBtn.setAttribute("aria-expanded", "false");
    };

    if (!CSS.supports("animation-timeline: scroll()")) {
      scroller.addEventListener(
        "scroll",
        () => {
          const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / sheet.offsetWidth));
          drawer.style.setProperty("--drawer-backdrop", String(ratio));
        },
        { passive: true }
      );
    }

    if ("IntersectionObserver" in window) {
      const visibleThreshold = Math.min(0.05, 1 / Math.max(window.innerWidth, 320));
      const drawerObserver = new IntersectionObserver(
        (entries) => {
          if (!drawer.open) return;
          const entry = entries.at(-1);
          if (entry.intersectionRatio < visibleThreshold) {
            onDrawerClosed();
          }
        },
        { root: drawer, threshold: [visibleThreshold, 1] }
      );
      drawerObserver.observe(sheet);
    }

    drawerOpenBtn.addEventListener("click", openDrawer);
    drawerCloseBtn.addEventListener("click", closeDrawer);

    drawer.addEventListener("click", (event) => {
      if (!sheet.contains(event.target)) {
        closeDrawer();
      }
    });

    drawer.addEventListener("cancel", (event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      }
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (drawer.open) {
          drawer.close();
          drawerOpenBtn.setAttribute("aria-expanded", "false");
        }
      });
    });
  }

  /* ---------- Project Case Study Modal (<dialog>) ---------- */
  const PROJECT_DATA = {
    ecg: {
      category: "Corporate Website · Case Study",
      title: "ECG (Elevate Consulting Group)",
      summary:
        "A corporate advisory and talent solutions website built for Elevate Consulting Group (ECG), uniting executive recruitment messaging with corporate wellness and employee engagement programs.",
      highlights: [
        "Editorial visual system combining warm cream surfaces, high-contrast charcoal typography, and refined gold accents.",
        "Dedicated navigation and structured content sections for Recruitment, Corporate Wellness, Offerings, and Why ECG.",
        "Responsive layout verified across desktop, tablet, and mobile viewports with a direct contact flow."
      ],
      note:
        "Source code is publicly available on GitHub. No active public live deployment URL is currently attached to this project.",
      primaryAction: {
        label: "View Source on GitHub",
        href: "https://github.com/aksit6682/elevate-consulting-website",
        external: true
      }
    },
    medchat: {
      category: "Healthcare Web Application · Case Study",
      title: "MedChat",
      summary:
        "A Python-based healthcare conversational web application centered on interpreting thyroid blood panel markers (TSH, TT4, T3, FTI) and answering patient questions without external API dependencies.",
      highlights: [
        "Powered by a locally trained T1 Thyroid classification model alongside conversational Q&A.",
        "Multilingual interface supporting English, Hindi, Assamese, and Bengali.",
        "Includes lab report image upload and a Clinician Mode toggle for batch triage and clinical notes."
      ],
      note:
        "Hosted live on Render. If the service has been idle, the initial page load may take a short moment while the server wakes up.",
      primaryAction: {
        label: "Open Live Project",
        href: "https://medchat-hoii.onrender.com",
        external: true
      }
    },
    silver: {
      category: "Community Eldercare Concept · Case Study",
      title: "Silver Guardian (Xhojag Bondhu)",
      summary:
        "An eldercare emergency readiness platform concept built around Guwahati's urban seniors living alone — turning panic-prone medical moments into rehearsed, calm action.",
      highlights: [
        "1-Tap emergency dialer interface for Assam 108 ambulance, 112 police, and 1090 senior citizen support.",
        "Step-by-step readiness protocol: unbolt iron grille & gate early, follow the 5-Line Life Script, and rest safely.",
        "Community response layer pairing seniors 1:1 with local Youth Volunteer Buddies and GPS landmark sharing."
      ],
      note:
        "Silver Guardian is currently a community project concept and prototype walkthrough with no public live deployment URL yet.",
      primaryAction: null
    }
  };

  const projectDialog = document.getElementById("projectDialog");
  const dialogCategory = document.getElementById("dialogCategory");
  const dialogTitle = document.getElementById("dialogTitle");
  const dialogBody = document.getElementById("dialogBody");

  if (projectDialog && dialogCategory && dialogTitle && dialogBody) {
    const openProjectModal = (key) => {
      const item = PROJECT_DATA[key];
      if (!item) return;

      dialogCategory.textContent = item.category;
      dialogTitle.textContent = item.title;
      dialogBody.replaceChildren();

      const summaryP = document.createElement("p");
      summaryP.textContent = item.summary;
      dialogBody.append(summaryP);

      const listHeading = document.createElement("h3");
      listHeading.textContent = "Key Capabilities & Craft";
      dialogBody.append(listHeading);

      const list = document.createElement("ul");
      list.className = "dialog-list";
      item.highlights.forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        list.append(li);
      });
      dialogBody.append(list);

      const noteBox = document.createElement("p");
      noteBox.className = "dialog-note";
      noteBox.textContent = item.note;
      dialogBody.append(noteBox);

      const actions = document.createElement("div");
      actions.className = "dialog-actions";

      if (item.primaryAction) {
        const primaryLink = document.createElement("a");
        primaryLink.className = "btn btn-primary btn-sm";
        primaryLink.href = item.primaryAction.href;
        primaryLink.textContent = `${item.primaryAction.label} ↗`;
        if (item.primaryAction.external) {
          primaryLink.target = "_blank";
          primaryLink.rel = "noopener noreferrer";
        }
        actions.append(primaryLink);
      }

      const enquireLink = document.createElement("a");
      enquireLink.className = "btn btn-outline btn-sm";
      enquireLink.href = "#contact";
      enquireLink.textContent = item.primaryAction ? "Build Something Similar" : "Request Walkthrough";
      enquireLink.addEventListener("click", () => {
        projectDialog.close();
      });
      actions.append(enquireLink);

      dialogBody.append(actions);
      projectDialog.showModal();

      if (hasAnime && !isCompact) {
        window.anime.remove(dialogBody.children);
        window.anime({
          targets: dialogBody.children,
          translateY: [8, 0],
          opacity: [0, 1],
          duration: 300,
          delay: window.anime.stagger(40),
          easing: "easeOutCubic"
        });
      }
    };

    document.querySelectorAll("[data-project-modal]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        openProjectModal(trigger.dataset.projectModal);
      });
    });

    projectDialog.addEventListener("click", (event) => {
      if (event.target === projectDialog) {
        projectDialog.close();
      }
    });
  }

  /* ---------- Accessible Contact Form Validation & Submission ---------- */
  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();
    let announceTimer = 0;
    let announcedField = null;
    let lastFormattedMessage = "";

    const announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.className = "visually-hidden";
    document.body.append(announcer);

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll("[aria-hidden='true']").forEach((n) => n.remove());
      copy.querySelectorAll("[role='img'][aria-label]").forEach((n) => {
        n.replaceWith(`${n.getAttribute("aria-label")}: `);
      });
      return copy.textContent.replace(/\s+/g, " ").trim();
    };

    const announceError = (el) => {
      const errorEl = document.getElementById(el.dataset.error);
      if (!errorEl) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : "";
      clearTimeout(announceTimer);
      announcer.textContent = "";
      announcedField = el;
      announceTimer = window.setTimeout(() => {
        announcer.textContent = label + spokenText(errorEl);
      }, 450);
    };

    const isFieldVisuallyInvalid = (el) => {
      if (el.classList.contains("user-invalid-fallback")) return true;
      if (supportsUserInvalid) {
        return el.matches(":user-invalid");
      }
      const state = dirtyState.get(el);
      return Boolean(state?.hasBlurred && !el.validity.valid);
    };

    const syncAria = (el, announce = false) => {
      if (!el.matches?.("input, textarea")) return;
      if (el.validity.valid) {
        el.classList.remove("user-invalid-fallback");
      }
      const invalid = isFieldVisuallyInvalid(el);

      if (!supportsUserInvalid) {
        const state = dirtyState.get(el);
        if (state?.hasBlurred) {
          el.classList.toggle("user-invalid-fallback", !el.validity.valid);
          el.classList.toggle("user-valid-fallback", el.validity.valid);
        }
      }

      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute("aria-invalid", "true");
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
        el.setAttribute("aria-invalid", "false");
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = "";
        }
      }
    };

    contactForm.querySelectorAll("input, textarea").forEach((el) => {
      syncAria(el);
    });

    contactForm.addEventListener(
      "blur",
      (event) => {
        const el = event.target;
        if (!el.matches?.("input, textarea")) return;
        const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(el, state);
        syncAria(el, true);
      },
      true
    );

    contactForm.addEventListener("input", (event) => {
      const el = event.target;
      if (!el.matches?.("input, textarea")) return;
      const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(el, state);
      if (el.hasAttribute("aria-invalid")) {
        syncAria(el, false);
      }
    });

    const confirmationBox = document.getElementById("formConfirmation");
    const whatsappFallbackBtn = document.getElementById("whatsappFallbackBtn");
    const copyEnquiryBtn = document.getElementById("copyEnquiryBtn");

    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const fields = [...contactForm.querySelectorAll("input[required], textarea[required]")];
      let firstInvalid = null;

      fields.forEach((el) => {
        const state = dirtyState.get(el) || { hasInteracted: true, hasBlurred: true };
        state.hasInteracted = true;
        state.hasBlurred = true;
        dirtyState.set(el, state);

        if (!el.validity.valid && !firstInvalid) {
          firstInvalid = el;
        }
        announced.add(el);
        el.classList.toggle("user-invalid-fallback", !el.validity.valid);
        if (!supportsUserInvalid) {
          el.classList.toggle("user-valid-fallback", el.validity.valid);
        }
        syncAria(el, false);
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const name = document.getElementById("clientName").value.trim();
      const email = document.getElementById("clientEmail").value.trim();
      const projectType = document.getElementById("projectType").value;
      const requirements = document.getElementById("clientRequirements").value.trim();

      lastFormattedMessage = `Name: ${name}\nEmail: ${email}\nProject Type: ${projectType}\n\nProject Requirements:\n${requirements}`;

      const mailSubject = encodeURIComponent(`Webora Enquiry — ${projectType} (${name})`);
      const mailBody = encodeURIComponent(lastFormattedMessage);

      if (whatsappFallbackBtn) {
        const waText = encodeURIComponent(
          `Hi Webora, I am ${name} (${email}).\nService: ${projectType}\n\nProject Requirements:\n${requirements}`
        );
        whatsappFallbackBtn.href = `https://wa.me/919282998111?text=${waText}`;
      }

      if (confirmationBox) {
        confirmationBox.hidden = false;
      }

      window.location.href = `mailto:webora54@gmail.com?subject=${mailSubject}&body=${mailBody}`;
    });

    if (copyEnquiryBtn) {
      copyEnquiryBtn.addEventListener("click", async () => {
        if (!lastFormattedMessage) return;
        try {
          await navigator.clipboard.writeText(lastFormattedMessage);
          copyEnquiryBtn.textContent = "Copied!";
          window.setTimeout(() => {
            copyEnquiryBtn.textContent = "Copy Message";
          }, 2200);
        } catch {
          copyEnquiryBtn.textContent = "Copy manually from email";
        }
      });
    }
  }
})();
