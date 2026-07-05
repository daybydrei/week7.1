/**
 * crank.js
 * ---------------------------------------------------------------------
 * Dedicated interaction module. Wraps GSAP Draggable's rotation type
 * around the crank handle, clamps rotation to a dynamically-set
 * maximum, and reports drag progress (0-1) plus lifecycle events to
 * whoever calls init(). This module never touches the audio element
 * or the paper directly — it only calls the callbacks it's given.
 * ---------------------------------------------------------------------
 */

window.VNCrank = (function () {
  const CONFIG = window.VN_CONFIG || {};

  let draggable = null;
  let handleEl = null;
  let maxRotationDegrees = 0; // set once audio metadata is known
  let currentRotation = 0;    // persists between drags — "stays where left"

  let onProgress = null;   // (progress:number 0-1) => void
  let onDragStart = null;  // () => void
  let onDragEnd = null;    // () => void

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Called once the host audio's duration is known. Rotation range is
   * NEVER hardcoded — it's derived from config's tuning multiplier
   * times the real audio duration.
   */
  function setMaxRotation(degrees) {
    maxRotationDegrees = Math.max(1, degrees);
  }

  function getProgress() {
    if (maxRotationDegrees <= 0) return 0;
    return clamp(currentRotation / maxRotationDegrees, 0, 1);
  }

  /**
   * Initializes the Draggable instance on the given handle element.
   * @param {Object} opts
   * @param {HTMLElement} opts.handleEl
   * @param {(progress:number)=>void} opts.onProgress
   * @param {()=>void} [opts.onDragStart]
   * @param {()=>void} [opts.onDragEnd]
   */
  function init(opts) {
    handleEl = opts.handleEl;
    onProgress = opts.onProgress || null;
    onDragStart = opts.onDragStart || null;
    onDragEnd = opts.onDragEnd || null;

    gsap.set(handleEl, { rotation: 0, transformOrigin: "50% 50%" });

    draggable = Draggable.create(handleEl, {
      type: "rotation",
      inertia: false,
      allowContextMenu: true,

      onPress: function () {
        // Draggable computes rotation relative to the pointer's angle
        // at press time, so we re-anchor it to the handle's current
        // rotation each time a new drag begins. This is what makes
        // the handle "stay exactly where it was left" and resume
        // from that exact point on the next drag.
        gsap.set(handleEl, { rotation: currentRotation });
        if (onDragStart) onDragStart();
      },

      onDrag: function () {
        // Clamp the live rotation into [0, maxRotationDegrees] —
        // dragging clockwise increases progress (paper rolls out),
        // dragging counter-clockwise rewinds it back toward the slot.
        const clamped = clamp(this.rotation, 0, maxRotationDegrees);
        this.rotation = clamped;
        gsap.set(handleEl, { rotation: clamped });
        currentRotation = clamped;

        if (onProgress) onProgress(getProgress());
      },

      onRelease: function () {
        // No snapping, no reset — the handle is left exactly where
        // the user released it, ready to resume on the next press.
        if (onDragEnd) onDragEnd();
      },
    })[0];

    // Keyboard support: arrow keys nudge the crank in fixed steps,
    // useful for accessibility since the handle has role="slider".
    handleEl.addEventListener("keydown", (e) => {
      const step = maxRotationDegrees
        ? maxRotationDegrees / (CONFIG.tuning?.keyboardStepDivisor || 40)
        : (CONFIG.tuning?.keyboardFallbackStepDegrees || 5);
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        if (onDragStart) onDragStart();
        currentRotation = clamp(currentRotation + step, 0, maxRotationDegrees);
        gsap.set(handleEl, { rotation: currentRotation });
        if (onProgress) onProgress(getProgress());
        if (onDragEnd) onDragEnd();
        e.preventDefault();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        if (onDragStart) onDragStart();
        currentRotation = clamp(currentRotation - step, 0, maxRotationDegrees);
        gsap.set(handleEl, { rotation: currentRotation });
        if (onProgress) onProgress(getProgress());
        if (onDragEnd) onDragEnd();
        e.preventDefault();
      }
    });
  }

  return {
    init,
    setMaxRotation,
    getProgress,
  };
})();
