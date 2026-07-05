/**
 * app.js
 * ---------------------------------------------------------------------
 * Core orchestration engine. Owns view state, reads copy/tuning from
 * config.js, and wires VNPlayer + VNCrank together with the DOM
 * (paper transform, waveform reveal, time readout, photo fallback).
 * ---------------------------------------------------------------------
 */

(function () {
  const CONFIG = window.VN_CONFIG;

  let els = {};
  let isDragging = false;

  function cacheElements() {
    els = {
      viewLanding: document.getElementById("view-landing"),
      viewInteractive: document.getElementById("view-interactive"),
      btnStart: document.getElementById("btn-start"),
      landingTag: document.getElementById("landing-tag"),

      paper: document.getElementById("paper"),
      paperPhotosRow: document.getElementById("paper-photos"),
      letterLines: document.getElementById("letter-lines"),
      crankHandle: document.getElementById("crank-handle"),
      hint: document.getElementById("vn-hint"),
      musicVolume: document.getElementById("music-volume"),
    };
  }

  function applyCopy() {
    els.landingTag.textContent = CONFIG.landing.tag;
    document.querySelector(".vn-heading").innerHTML =
      CONFIG.landing.heading.replace(" ", "<br />");
    document.querySelector(".vn-sub").textContent = CONFIG.landing.subheading;
    document.querySelector("#btn-start span").textContent = CONFIG.landing.startLabel;

    document.querySelector(".vn-eyebrow").textContent = CONFIG.interactive.eyebrow;
    document.querySelector(".vn-paper__caption").textContent = CONFIG.interactive.caption;
    els.hint.textContent = CONFIG.interactive.hint;
  }

  /**
   * Builds the letter text that appears inside the paper strip,
   * displayed as a single continuous line.
   */
  function buildLetterLines() {
    const lines = CONFIG.letter && CONFIG.letter.lines && CONFIG.letter.lines.length
      ? CONFIG.letter.lines
      : ["Write your letter here."];

    const letterText = lines.join(" ");

    const p = document.createElement("p");
    p.className = "vn-letter__line";
    p.textContent = letterText;

    els.letterLines.replaceChildren(p);
  }

  /**
   * Builds one .vn-paper__photo frame per entry in CONFIG.media.photos,
   * in order — the first entry ends up closest to the leading (left,
   * rounded) edge of the strip, so it's the first thing revealed as
   * the crank turns. Any count works; each frame falls back to a
   * gradient placeholder independently if its image 404s.
   */
  function buildPaperPhotos() {
    const photos = CONFIG.media.photos && CONFIG.media.photos.length
      ? CONFIG.media.photos
      : [null]; // always render at least one frame, even with no config

    const frag = document.createDocumentFragment();

    photos.forEach((src) => {
      const cell = document.createElement("div");
      cell.className = "vn-paper__photo";

      const img = document.createElement("img");
      img.alt = "";
      img.draggable = false;

      const fallback = document.createElement("div");
      fallback.className = "vn-paper__photo-fallback";
      fallback.setAttribute("aria-hidden", "true");

      img.addEventListener("load", () => cell.classList.add("has-image"));
      img.addEventListener("error", () => {
        cell.classList.remove("has-image");
        img.removeAttribute("src");
      });

      cell.appendChild(img);
      cell.appendChild(fallback);
      frag.appendChild(cell);

      if (src) img.src = src;
    });

    els.paperPhotosRow.appendChild(frag);
  }

  let paperHiddenOffsetPx = 0;

  /**
   * Reads a unitless numeric CSS custom property (e.g. --photo-gap-px)
   * so JS and the stylesheet always agree on the same value — no
   * hardcoded number duplicated in two places to drift out of sync.
   */
  function readCssNumberVar(name, fallback) {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name);
    const parsed = parseFloat(raw);
    return isFinite(parsed) ? parsed : fallback;
  }

  /**
   * Computes the paper dimensions with the letter content width as the
   * sole primary driver. The letter's full text width determines the total
   * paper width. Photos are resized to fit within that letter-determined
   * width. Includes generous trailing space so the full message is readable.
   */
  function computePaperHiddenOffset() {
    const padXPx = readCssNumberVar("--paper-pad-x-px", 20);
    const padTopPx = readCssNumberVar("--paper-pad-top-px", 20);
    const padBottomPx = readCssNumberVar("--paper-pad-bottom-px", 16);
    const aspectW = readCssNumberVar("--photo-aspect-w", 4);
    const aspectH = readCssNumberVar("--photo-aspect-h", 5);
    const trailingSpacePx = CONFIG.tuning.paperTrailingSpacePx || 200;

    // Measure the letter element's full scrollWidth to capture the complete text width
    const letterScrollWidth = els.letterLines.scrollWidth || 1;
    const letterDisplayWidth = els.letterLines.getBoundingClientRect().width || 1;
    const letterWidthPx = Math.max(letterScrollWidth, letterDisplayWidth);
    
    const paperOuterHeightPx = els.paper.getBoundingClientRect().height;
    const captionHeightPx = document
      .querySelector(".vn-paper__caption")
      .getBoundingClientRect().height;

    const rowHeightPx = Math.max(
      0,
      paperOuterHeightPx - padTopPx - padBottomPx - captionHeightPx
    );

    // Set photo row height for deterministic sizing
    els.paperPhotosRow.style.height = `${rowHeightPx}px`;
    
    // Paper width is driven by letter content alone, with generous trailing space
    const contentWidthPx = letterWidthPx + padXPx * 2;
    const paperTotalWidthPx = contentWidthPx + trailingSpacePx;
    
    // Explicitly set the paper's width so it's not constrained by photos
    els.paper.style.width = `${paperTotalWidthPx}px`;
    
    // Explicitly set the letter container width to match content area
    // so all text is fully visible without clipping
    els.letterLines.parentElement.style.width = `${contentWidthPx}px`;

    paperHiddenOffsetPx = paperTotalWidthPx + CONFIG.tuning.paperHiddenOffsetBufferPx;
  }

  /**
   * Applies a drag/seek progress ratio (0-1) to every synced visual:
   * the paper's slide distance (0 = hidden behind the dispenser,
   * 1 = fully clear) and the waveform's reveal clip.
   */
  function applyProgressToVisuals(progress) {
    const slideX = paperHiddenOffsetPx * (1 - progress);

    gsap.set(els.paper, { x: slideX });
    els.letterLines.style.opacity = String(0.2 + progress * 0.8);

    if (progress > CONFIG.tuning.hintHideThreshold && !els.hint.classList.contains("is-hidden")) {
      els.hint.classList.add("is-hidden");
    }

    els.crankHandle.setAttribute("aria-valuenow", String(Math.round(progress * CONFIG.tuning.progressPercentScale)));
  }

  function initInteractiveExperience() {
    buildLetterLines();
    buildPaperPhotos();

    // Measure the strip once its layout is settled, position it fully
    // hidden behind the dispenser, then reveal it — avoids any flash
    // of the paper sitting in the wrong spot on first render.
    computePaperHiddenOffset();
    gsap.set(els.paper, { yPercent: CONFIG.tuning.paperInitialYPercent, x: paperHiddenOffsetPx });
    els.paper.style.visibility = "visible";

    window.addEventListener("resize", () => {
      computePaperHiddenOffset();
      applyProgressToVisuals(window.VNCrank.getProgress());
    });

    window.VNCrank.setMaxRotation(CONFIG.tuning.paperRevealDegrees);
    window.VNCrank.init({
      handleEl: els.crankHandle,

      onDragStart: function () {
        isDragging = true;
      },

      onProgress: function (progress) {
        applyProgressToVisuals(progress);
      },

      onDragEnd: function () {
        isDragging = false;
      },
    });
  }

  function goToInteractiveView() {
    const fadeDuration = CONFIG.tuning.viewFadeDuration;
    const tl = gsap.timeline();

    tl.to(els.viewLanding, {
      opacity: 0,
      duration: fadeDuration,
      ease: "power1.inOut",
      onComplete: () => {
        els.viewLanding.classList.remove("vn-view--active");
        els.viewLanding.classList.add("vn-view--hidden");
      },
    }).fromTo(
      els.viewInteractive,
      { opacity: 0 },
      {
        opacity: 1,
        duration: fadeDuration,
        ease: "power1.inOut",
        onStart: () => {
          els.viewInteractive.classList.remove("vn-view--hidden");
          els.viewInteractive.classList.add("vn-view--active");
        },
      },
      `-=${fadeDuration * 0.3}`
    );
  }

  function bindEvents() {
    els.btnStart.addEventListener("click", () => {
      window.VNPlayer.init();
      window.VNPlayer.play();

      goToInteractiveView();
      // Deferred so the interactive view's layout (and thus its
      // element sizes) is settled before Draggable initialize.
      window.requestAnimationFrame(() => {
        if (!window.__vnInteractiveInitialized) {
          window.__vnInteractiveInitialized = true;
          initInteractiveExperience();
        }
      });
    });

    if (els.musicVolume) {
      els.musicVolume.value = String(CONFIG.tuning.initialVolume ?? 0.45);
      els.musicVolume.addEventListener("input", (event) => {
        window.VNPlayer.setVolume(parseFloat(event.target.value));
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    cacheElements();
    applyCopy();
    gsap.set(els.viewInteractive, { opacity: 0 });
    bindEvents();
  });
})();