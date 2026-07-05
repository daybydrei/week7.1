/**
 * player.js
 * ---------------------------------------------------------------------
 * Lightweight background music player for the keepsake experience.
 * Uses an actual audio file when provided, otherwise falls back to a
 * simple synthesized loop so the experience still feels alive.
 * ---------------------------------------------------------------------
 */

window.VNPlayer = (function () {
  const CONFIG = window.VN_CONFIG || {};

  let audio = null;
  let audioCtx = null;
  let masterGain = null;
  let fallbackLoopTimer = null;
  let initialized = false;
  let currentVolume = CONFIG.tuning?.initialVolume ?? 0.45;
  let isPlaying = false;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
    }
    return audioCtx;
  }

  function stopFallbackLoop() {
    if (fallbackLoopTimer) {
      window.clearInterval(fallbackLoopTimer);
      fallbackLoopTimer = null;
    }
  }

  function startFallbackLoop() {
    const ctx = getAudioContext();
    if (!ctx || isPlaying && fallbackLoopTimer) return;

    stopFallbackLoop();

    if (!masterGain) {
      masterGain = ctx.createGain();
      masterGain.gain.value = currentVolume;
      masterGain.connect(ctx.destination);
    }

    const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63];
    let step = 0;

    const playNote = (frequency) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.025, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.65);
    };

    fallbackLoopTimer = window.setInterval(() => {
      playNote(notes[step % notes.length]);
      step += 1;
    }, 700);
  }

  function init() {
    if (initialized) {
      if (audio) {
        audio.volume = currentVolume;
        audio.loop = true;
      }
      return;
    }

    initialized = true;

    if (CONFIG.media && CONFIG.media.backgroundMusicSrc) {
      audio = new Audio();
      audio.preload = "auto";
      audio.loop = true;
      audio.volume = currentVolume;
      audio.src = CONFIG.media.backgroundMusicSrc;
      audio.load();
      return;
    }

    startFallbackLoop();
  }

  function play() {
    if (!initialized) init();

    if (audio) {
      const ctx = getAudioContext();
      if (ctx && ctx.state === "suspended") ctx.resume();
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } else {
      const ctx = getAudioContext();
      if (ctx && ctx.state === "suspended") ctx.resume();
      startFallbackLoop();
    }

    isPlaying = true;
  }

  function pause() {
    if (audio) {
      audio.pause();
    }
    isPlaying = false;
  }

  function setVolume(value) {
    currentVolume = clamp(Number(value) || 0, 0, 1);

    if (audio) {
      audio.volume = currentVolume;
    }

    if (masterGain) {
      masterGain.gain.value = currentVolume;
    }
  }

  function getCurrentTime() {
    return audio ? audio.currentTime : 0;
  }

  return {
    init,
    play,
    pause,
    setVolume,
    getCurrentTime,
  };
})();