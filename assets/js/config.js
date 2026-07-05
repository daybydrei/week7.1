/**
 * config.js
 * ---------------------------------------------------------------------
 * Centralized global configuration / data store.
 * This file must contain ONLY static data — no functions that perform
 * app logic, no DOM access, no event wiring. app.js, player.js and
 * crank.js all read from window.VN_CONFIG.
 * ---------------------------------------------------------------------
 */

window.VN_CONFIG = {

  // ---- Landing screen copy -------------------------------------------
  landing: {
    tag: "FOR MY YUKIETEZ",
    heading: "I LOVE YOU 3000",
    subheading: "Turn the handle. Let it print itself out.",
    startLabel: "Start Here",
  },

  // ---- Interactive screen copy ----------------------------------------
  interactive: {
    eyebrow: "Turn the crank",
    caption: "",
    hint: "Turn the handle to roll the letter out",
  },

  letter: {
    lines: [
      "When I tell you you're my everything, I don't mean it literally. I mean you've become the way I see the world. Every little thing somehow leads me back to you—a grain of rice, the color of a flower, the quiet glow of a star. The ordinary reminds me of someone extraordinary. You make my heart sing just by being with you. Somehow, you've become the heart of every beautiful thought I have, and every path my mind takes always finds its way back to you. If one day it was only you and me left in this world, I don't think I'd mind. As long as I have you, I'd still have everything. I'm hopelessly, endlessly, and obsessively in love with you.",
    ],
  },

  // ---- Media sources ----------------------------------------------------
  // If you add a real background track later, drop its path into
  // backgroundMusicSrc and the player will use it automatically.
  media: {
    backgroundMusicSrc: "assets/audio/music.mp3",

    // Any number of photos — each one becomes its own frame on the
    // paper strip, arranged in the order they should roll out (first
    // entry emerges first, closest to the leading/rounded edge).
    // 1 photo works fine; so does 5, 10, etc. If a path 404s, that
    // frame falls back to a gradient placeholder instead of breaking.
    photos: [
      "assets/img/photo-1.jpg",
      "assets/img/photo-2.jpg",
      "assets/img/photo-3.jpg",
      "assets/img/photo-4.jpg",
      "assets/img/photo-6.jpg",
      "assets/img/photo-7.jpg",
      "assets/img/photo-8.jpg",
      "assets/img/photo-9.jpg",
      "assets/img/photo-10.jpg",
      "assets/img/photo-11.jpg",
      "assets/img/photo-12.jpg",
    ],
  },

  // ---- Tuning parameters -------------------------------------------------
  tuning: {
    // Degrees of crank rotation required to fully reveal the paper strip.
    paperRevealDegrees: 7200,

    // Trailing space at the end of the paper so the last word is fully readable
    // when the paper is fully rolled out.
    paperTrailingSpacePx: 400,

    // Maximum horizontal distance the paper travels is derived
    // automatically from the rendered width of the photo strip.
    paperHiddenOffsetBufferPx: 24,

    // Paper starting position before the crank begins to reveal it.
    paperInitialYPercent: 0,

    // Visual motion tuning for the letter reveal and hint dismissal.
    hintHideThreshold: 0.02,
    keyboardStepDivisor: 40,
    keyboardFallbackStepDegrees: 5,
    progressPercentScale: 100,

    // Background music volume used when the experience begins.
    initialVolume: 0.45,

    // Fade duration (seconds) for the GSAP landing -> interactive transition.
    viewFadeDuration: 0.6,
  },

  // ---- "Old radio" audio character -------------------------------------
  // Applied to whatever plays (real file or the synthesized fallback).
  // Tuned to sound vintage while keeping speech intelligible — the
  // highpass/lowpass window and presence boost sit around the classic
  // telephone/AM speech band rather than a heavy muffled cut.
  radio: {
    enabled: false,
    highpassHz: 450,      // cuts boomy low end
    lowpassHz: 3400,      // cuts sparkly highs (small-speaker feel)
    presenceHz: 1800,     // boosted band that keeps consonants clear
    presenceGainDb: 7,
    driveAmount: 14,      // soft saturation / warmth, 0 = clean
    hissLevel: 0.02,      // 0-1, background static bed
    crackleAmount: 0.4,   // 0-1, random pop density
    wobbleRateHz: 0.35,   // slow tuning-drift LFO speed
    wobbleDepthHz: 60,    // how far the drift shifts the lowpass cutoff
  },
};