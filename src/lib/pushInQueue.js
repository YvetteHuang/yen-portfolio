// Runs inline in the page's <head>, before the app's scripts arrive (see app/layout.js). The
// homepage is one screen tall and only moves when HeroPushIn's JS handles the input, so a
// visitor who scrolls before that would get no response. This remembers a "go down" gesture
// on the homepage until HeroPushIn mounts and plays it (takeQueuedPushIn below).
//
// While a gesture waits, <html data-pushin-queued> lets CSS show a faint loading pulse.
export const PUSH_IN_QUEUE_SCRIPT = `(function () {
  if (location.pathname !== "/") return;
  var w = window, d = document.documentElement, touchY = null;
  w.__pushinQueued = false;
  function queue() {
    if (w.__pushinQueued) return;
    w.__pushinQueued = true;
    d.setAttribute("data-pushin-queued", "");
  }
  function onWheel(e) { if (e.deltaY > 0 && !e.ctrlKey) queue(); }
  function onTouchStart(e) { touchY = e.touches[0].clientY; }
  function onTouchMove(e) { if (touchY !== null && touchY - e.touches[0].clientY > 30) queue(); }
  function onKeyDown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) queue();
  }
  w.addEventListener("wheel", onWheel, { passive: true });
  w.addEventListener("touchstart", onTouchStart, { passive: true });
  w.addEventListener("touchmove", onTouchMove, { passive: true });
  w.addEventListener("keydown", onKeyDown);
  function onClick(e) { if (e.target.closest && e.target.closest("[data-step-inside]")) queue(); }
  w.addEventListener("click", onClick);
  w.__pushinStopQueue = function () {
    w.removeEventListener("click", onClick);
    w.removeEventListener("wheel", onWheel);
    w.removeEventListener("touchstart", onTouchStart);
    w.removeEventListener("touchmove", onTouchMove);
    w.removeEventListener("keydown", onKeyDown);
  };
})();`;

/** Remember a "go down" from the app itself (the Step inside button) before the hero is up. */
export function queuePushIn() {
  window.__pushinQueued = true;
  document.documentElement.setAttribute("data-pushin-queued", "");
}

/** HeroPushIn's JS now handles input: stop listening early. */
export function stopPushInQueue() {
  window.__pushinStopQueue?.();
  window.__pushinStopQueue = undefined;
}

/** Was a "go down" gesture made before HeroPushIn was ready? Clears it either way. */
export function takeQueuedPushIn() {
  const queued = window.__pushinQueued === true;
  window.__pushinQueued = false;
  document.documentElement.removeAttribute("data-pushin-queued");
  return queued;
}
