// Heavy one-off paints (the case rooms' brick walls) wait here so they don't stall the hero's
// entrance: a batch starts HOLD_MS after its first job arrives, then runs one job per idle slot.
const HOLD_MS = 1400;
const queue = [];
let pending = false;

const idle = (fn) =>
  typeof window.requestIdleCallback === "function"
    ? window.requestIdleCallback(fn, { timeout: 600 })
    : window.setTimeout(fn, 32);

function pump() {
  const job = queue.shift();
  if (job) job.run();
  if (queue.length) idle(pump);
  else pending = false;
}

/** Runs `run` later, after the hold and in an idle moment. Returns a cancel function. */
export function whenIdle(run) {
  const job = { run };
  queue.push(job);
  if (!pending) {
    pending = true;
    window.setTimeout(() => idle(pump), HOLD_MS);
  }
  return () => {
    const i = queue.indexOf(job);
    if (i >= 0) queue.splice(i, 1);
  };
}
