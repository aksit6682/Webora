(() => {
  "use strict";

  const allowMotion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  const hasAnime = typeof window.anime === "function" && allowMotion;

  if (hasAnime) {
    document.documentElement.classList.add("anime-ready");
  }

  /* ---------- Copyright Year ---------- */
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ---------- Sticky Header & Subtle Hero Shell Parallax ---------- */
  const siteHeader = document.getElementById("siteHeader");
  const heroShell = document.getElementById("heroParallaxShell");

  if (siteHeader || (heroShell && allowMotion)) {
    let ticking = false;
    const syncScrollEffects = () => {
      ticking = false;
      const y = window.scrollY;
      if (siteHeader) {
        siteHeader.classList.toggle("is-scrolled", y > 12);
      }
      if (heroShell && allowMotion) {
        const offset = Math.max(-28, Math.min(0, -y * 0.055));
        heroShell.style.setProperty("--hero-parallax", `${offset.toFixed(1)}px`);
      }
    };
    syncScrollEffects();
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(syncScrollEffects);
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
        stageBody.dataset.mode = mode;
        stageButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        if (hasAnime) {
          window.anime({
            targets: stageBody.querySelectorAll(".shell-featured-card, .shell-subcard"),
            opacity: [0.6, 1],
            translateY: [8, 0],
            duration: 380,
            delay: window.anime.stagger(45),
            easing: "easeOutCubic"
          });
        }
      });
    });
  }

  /* ---------- Scrollspy & Anime.js Sliding Nav Indicator ---------- */
  const navDock = document.getElementById("primaryNavList");
  const navIndicator = document.getElementById("navIndicator");
  const primaryLinks = [...document.querySelectorAll(".nav-dock a[href^='#']")];
  const drawerLinks = [...document.querySelectorAll(".drawer-links a[href^='#']")];
  const allNavLinks = [...primaryLinks, ...drawerLinks];
  const trackedSections = [...document.querySelectorAll("main section[id]")];

  const moveNavIndicator = (activeLink, immediate = false) => {
    if (!navDock || !navIndicator || !activeLink) return;
    navDock.classList.add("has-indicator");
    primaryLinks.forEach((l) => l.classList.toggle("is-nav-active", l === activeLink));
    const dockRect = navDock.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    if (!linkRect.width) return;

    const targetLeft = linkRect.left - dockRect.left;
    const targetWidth = linkRect.width;

    if (immediate || !hasAnime) {
      navIndicator.style.left = `${targetLeft}px`;
      navIndicator.style.width = `${targetWidth}px`;
      navIndicator.style.opacity = "1";
    } else {
      window.anime.remove(navIndicator);
      window.anime({
        targets: navIndicator,
        left: targetLeft,
        width: targetWidth,
        opacity: 1,
        duration: 320,
        easing: "easeOutExpo"
      });
    }
  };

  const setActiveNavHref = (activeHref, immediate = false) => {
    let activePrimaryLink = null;
    allNavLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === activeHref;
      link.classList.toggle("target-current", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "true");
        if (primaryLinks.includes(link)) activePrimaryLink = link;
      } else {
        link.removeAttribute("aria-current");
      }
    });
    if (activePrimaryLink) {
      moveNavIndicator(activePrimaryLink, immediate);
    }
  };

  const syncScrollspyFromViewport = (immediate = false) => {
    if (!trackedSections.length) return;
    const probeY = window.innerHeight * 0.35;
    let activeSec = trackedSections[0];
    for (const sec of trackedSections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY) {
        activeSec = sec;
      }
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
      activeSec = trackedSections.at(-1);
    }
    setActiveNavHref(`#${activeSec.id}`, immediate);
  };

  syncScrollspyFromViewport(true);
  let spyRaf = 0;
  window.addEventListener(
    "scroll",
    () => {
      if (spyRaf) return;
      spyRaf = requestAnimationFrame(() => {
        spyRaf = 0;
        syncScrollspyFromViewport(false);
      });
    },
    { passive: true }
  );
  window.addEventListener("resize", () => syncScrollspyFromViewport(true), { passive: true });

  primaryLinks.forEach((link) => {
    link.addEventListener("click", () => {
      setActiveNavHref(link.getAttribute("href") || "#home");
    });
  });

  /* ---------- Anime.js Word-Mask Splitting & Motion Choreography ---------- */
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
    // 1. Logo Introduction (animate wrapper so inner SVG rotate(-34) transforms stay intact)
    window.anime({
      targets: ".site-header .brand",
      scale: [0.9, 1],
      opacity: [0, 1],
      translateY: [6, 0],
      duration: 540,
      easing: "easeOutExpo"
    });

    // 2. Hero Text Mask Reveal + Staggered Entrance
    const heroHeading = document.getElementById("hero-heading");
    const heroWords = splitWordsForReveal(heroHeading);
    const heroStaggerItems = document.querySelectorAll("[data-hero-stagger]");
    const heroStage = document.querySelector("[data-hero-stage]");

    const heroTimeline = window.anime.timeline({ autoplay: true });
    if (heroWords.length) {
      heroTimeline.add({
        targets: heroWords,
        translateY: ["108%", "0%"],
        opacity: [0, 1],
        duration: 600,
        delay: window.anime.stagger(40),
        easing: "easeOutExpo"
      });
    }
    if (heroStaggerItems.length) {
      heroTimeline.add(
        {
          targets: heroStaggerItems,
          translateY: [18, 0],
          opacity: [0, 1],
          duration: 540,
          delay: window.anime.stagger(70),
          easing: "easeOutCubic"
        },
        heroWords.length ? "-=400" : 0
      );
    }
    if (heroStage) {
      heroTimeline.add(
        {
          targets: heroStage,
          translateY: [18, 0],
          duration: 620,
          easing: "easeOutCubic"
        },
        heroWords.length ? "-=460" : 0
      );
    }

    // 3. Ambient Floating Motif Circles in Hero
    window.anime({
      targets: ".hero-callout-box .motif-circle",
      translateY: () => window.anime.random(-5, 5),
      translateX: () => window.anime.random(-4, 4),
      scale: [0.95, 1.06],
      duration: 2800,
      delay: window.anime.stagger(250),
      direction: "alternate",
      loop: true,
      easing: "easeInOutSine"
    });

    // 4. Scroll-Triggered Staggered Animations via Anime.js
    const scrollGroups = [
      {
        root: ".services-deck",
        items: ".ref-service-card",
        anim: (targets) =>
          window.anime({
            targets,
            translateY: [30, 0],
            opacity: [0, 1],
            duration: 680,
            delay: window.anime.stagger(70),
            easing: "easeOutExpo",
            complete: () => targets.forEach((el) => el.style.removeProperty("transform"))
          })
      },
      {
        root: ".process-rows",
        items: ".process-row",
        anim: (targets) =>
          window.anime({
            targets,
            translateX: [24, 0],
            opacity: [0, 1],
            duration: 640,
            delay: window.anime.stagger(85),
            easing: "easeOutExpo",
            complete: () => targets.forEach((el) => el.style.removeProperty("transform"))
          })
      },
      {
        root: ".about-pillars-mini",
        items: ".about-mini-pill",
        anim: (targets) =>
          window.anime({
            targets,
            translateX: [-20, 0],
            opacity: [0, 1],
            duration: 600,
            delay: window.anime.stagger(75),
            easing: "easeOutExpo",
            complete: () => targets.forEach((el) => el.style.removeProperty("transform"))
          })
      },
      {
        root: ".projects-grid",
        items: ".project-card",
        anim: (targets) => {
          window.anime({
            targets,
            translateY: [30, 0],
            opacity: [0, 1],
            duration: 700,
            delay: window.anime.stagger(90),
            easing: "easeOutExpo",
            complete: () => targets.forEach((el) => el.style.removeProperty("transform"))
          });
          window.anime({
            targets: ".project-card .preview-frame",
            scale: [1.05, 1],
            duration: 850,
            delay: window.anime.stagger(90),
            easing: "easeOutCubic",
            complete: () =>
              document
                .querySelectorAll(".project-card .preview-frame")
                .forEach((el) => el.style.removeProperty("transform"))
          });
        }
      },
      {
        root: ".advantage-grid",
        items: ".advantage-card",
        anim: (targets) =>
          window.anime({
            targets,
            translateY: [28, 0],
            opacity: [0, 1],
            duration: 660,
            delay: window.anime.stagger(65),
            easing: "easeOutExpo",
            complete: () => targets.forEach((el) => el.style.removeProperty("transform"))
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
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    scrollGroups.forEach((group) => {
      const rootEl = document.querySelector(group.root);
      if (!rootEl) return;
      const rect = rootEl.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        runGroup(group, rootEl);
      } else {
        groupObserver.observe(rootEl);
      }
    });

    // 5. Masked Section Headline Reveals + Remaining [data-reveal] Blocks
    const sectionHeadings = [...document.querySelectorAll("main section:not(#home) h2")];
    const headingWordsMap = new Map();
    sectionHeadings.forEach((h2) => {
      headingWordsMap.set(h2, splitWordsForReveal(h2));
    });

    const revealedEls = new WeakSet();
    const revealSingle = (el) => {
      if (revealedEls.has(el)) return;
      revealedEls.add(el);
      el.classList.add("is-visible");
      const h2 = el.matches("h2") ? el : el.querySelector("h2");
      const words = h2 ? headingWordsMap.get(h2) : null;

      window.anime({
        targets: el,
        translateY: [20, 0],
        opacity: [0, 1],
        duration: 620,
        easing: "easeOutCubic",
        complete: () => el.style.removeProperty("transform")
      });

      if (words?.length) {
        window.anime({
          targets: words,
          translateY: ["105%", "0%"],
          opacity: [0, 1],
          duration: 680,
          delay: window.anime.stagger(38),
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
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    document.querySelectorAll("[data-reveal]").forEach((el) => {
      if (el.closest(".services-deck, .process-rows, .about-pillars-mini, .projects-grid, .advantage-grid")) {
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        revealSingle(el);
      } else {
        singleObserver.observe(el);
      }
    });

    // 6. Interactive Icon Spring on Service & Advantage Cards
    document.querySelectorAll(".ref-service-card, .advantage-card").forEach((card) => {
      const icon = card.querySelector(".motif-tile svg, .adv-tile svg");
      if (!icon) return;
      card.addEventListener("mouseenter", () => {
        window.anime.remove(icon);
        window.anime({
          targets: icon,
          scale: [1, 1.15, 1],
          rotate: [0, -6, 0],
          duration: 480,
          easing: "easeOutElastic(1, .7)"
        });
      });
    });

    // 7. Subtle Cursor-Following Ambient Spotlight on Atmospheric Mesh Containers
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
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
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
      );
      revealTargets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.95) el.classList.add("is-visible");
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

      if (hasAnime) {
        window.anime({
          targets: dialogBody.children,
          translateY: [10, 0],
          opacity: [0, 1],
          duration: 380,
          delay: window.anime.stagger(55),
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
