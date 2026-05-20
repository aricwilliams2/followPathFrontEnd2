import confetti from 'canvas-confetti';

const PASS_COLORS = ['#bb0000', '#ffffff'];
const DEFAULT_DURATION_MS = 15_000;

let activeFrame: number | null = null;
let stopped = false;

/** Stop confetti loop and clear particles on screen. */
export function stopPassConfetti() {
  stopped = true;
  if (activeFrame != null) {
    cancelAnimationFrame(activeFrame);
    activeFrame = null;
  }
  confetti.reset();
}

/** Side cannons — runs ~15s (Buckeye colors). */
export function runPassConfetti(durationMs = DEFAULT_DURATION_MS) {
  if (activeFrame != null) {
    cancelAnimationFrame(activeFrame);
    activeFrame = null;
  }
  stopped = false;

  const end = Date.now() + durationMs;

  function frame() {
    if (stopped) return;

    confetti({
      particleCount: 2,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors: PASS_COLORS,
    });
    confetti({
      particleCount: 2,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors: PASS_COLORS,
    });

    if (!stopped && Date.now() < end) {
      activeFrame = requestAnimationFrame(frame);
    } else {
      activeFrame = null;
    }
  }

  frame();
}
