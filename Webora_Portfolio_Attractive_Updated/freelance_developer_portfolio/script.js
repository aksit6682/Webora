(() => {
  "use strict";

  /* ---------- Copyright Year ---------- */
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ---------- Sticky Header Scroll State ---------- */
  const siteHeader = document.getElementById("siteHeader");
  if (siteHeader) {
    const syncHeaderState = () => {
      siteHeader.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    syncHeaderState();
    window.addEventListener("scroll", syncHeaderState, { passive: true });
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
      });
    });
  }

  /* ---------- Scrollspy (Native scroll-target-group + IntersectionObserver fallback) ---------- */
  const primaryLinks = [...document.querySelectorAll(".nav-list a[href^='#']")];
  const drawerLinks = [...document.querySelectorAll(".drawer-links a[href^='#']")];
  const allNavLinks = [...primaryLinks, ...drawerLinks];
  const trackedSections = [...document.querySelectorAll("main section[id]")];

  const setActiveNavHref = (activeHref) => {
    allNavLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === activeHref;
      link.classList.toggle("target-current", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  if (CSS.supports("scroll-target-group: auto") && primaryLinks.length) {
    const syncNativeScrollspy = () => {
      let currentHref = "";
      primaryLinks.forEach((link) => {
        const active = link.matches(":target-current");
        if (active) {
          currentHref = link.getAttribute("href") || "";
          link.setAttribute("aria-current", "true");
        } else {
          link.removeAttribute("aria-current");
        }
      });
      if (currentHref) {
        drawerLinks.forEach((link) => {
          const match = link.getAttribute("href") === currentHref;
          link.classList.toggle("target-current", match);
          if (match) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      }
    };
    syncNativeScrollspy();
    document.addEventListener("scrollend", syncNativeScrollspy, { passive: true });
  } else if (trackedSections.length && "IntersectionObserver" in window) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNavHref(`#${entry.target.id}`);
          }
        });
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );
    trackedSections.forEach((sec) => spyObserver.observe(sec));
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

  /* ---------- Lightweight Entrance Reveals ---------- */
  const revealTargets = [...document.querySelectorAll("[data-reveal]")];
  if (
    revealTargets.length &&
    "IntersectionObserver" in window &&
    window.matchMedia("(prefers-reduced-motion: no-preference)").matches
  ) {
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
      if (rect.top < window.innerHeight * 0.95) {
        el.classList.add("is-visible");
      } else {
        revealObserver.observe(el);
      }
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
