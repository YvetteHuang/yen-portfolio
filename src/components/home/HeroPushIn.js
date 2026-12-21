"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import CaseCorridor from "@/components/home/CaseCorridor";
import StepButton from "@/components/home/StepButton";
import { dsFonts, dsType } from "@/lib/designSystem";
import { queuePushIn, stopPushInQueue, takeQueuedPushIn } from "@/lib/pushInQueue";
import {
  BACK_DURATION_SCALE,
  BEAM_SRC,
  CASE_ON_AT,
  CORRIDOR_DURATION_MS,
  FRAME_COUNT,
  HERO_SRC,
  INK,
  PUSH_DURATION_MS,
  TREES_SRC,
  buildingSrc,
  drawPushIn,
  extendBeam,
  easeInOutCubic,
  fitFrame,
  heroCopyOpacity,
  shadowSrc,
} from "@/lib/pushIn";

// A wheel event this long after the previous one starts a new gesture.
// Trackpad momentum keeps firing well under this, so one flick never triggers twice.
const GESTURE_GAP_MS = 200;
const TOUCH_THRESHOLD_PX = 30;
const LOADER_WORKERS = 4;

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

const atPageTop = () => window.scrollY <= 1;

// The room in view is kept in the homepage's own history entry (not the URL), so coming Back from
// a case opens in that case's room instead of the hero. A fresh visit has no entry: hero.
const HISTORY_KEY = "homeRoom";
function savedRoom(lastRoom) {
  const v = window.history.state?.[HISTORY_KEY];
  return Number.isInteger(v) && v >= 0 && v <= lastRoom ? v : null;
}

/** Frames 1…last in passes of decreasing step (8, 4, 2, 1); frame 0 is loaded up front. */
function frameLoadOrder() {
  const seen = new Set([0]);
  const order = [];
  const add = (i) => {
    if (!seen.has(i)) {
      seen.add(i);
      order.push(i);
    }
  };
  for (const step of [8, 4, 2, 1]) {
    for (let i = step; i < FRAME_COUNT; i += step) add(i);
    if (step === 8) add(FRAME_COUNT - 1);
  }
  return order;
}

/** Resolves once the window has loaded and the browser has an idle moment. */
function afterPageLoad() {
  return new Promise((resolve) => {
    const idle = () =>
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(() => resolve(), { timeout: 1500 })
        : window.setTimeout(resolve, 200);
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  });
}

export default function HeroPushIn({ rooms, moreWork }) {
  preload(HERO_SRC, { as: "image", fetchPriority: "high" });
  preload(buildingSrc(0), { as: "image" });

  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const copyRef = useRef(null);
  const scrimRef = useRef(null);
  const [inCase, setInCase] = useState(false);
  const [ready, setReady] = useState(false);
  const [roomIndex, setRoomIndex] = useState(0);
  // Stops after the push-in: each case room, then the closing More Work + doors frame.
  const lastRoom = rooms.length;

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const copy = copyRef.current;
    const scrim = scrimRef.current;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const imgs = {
      beam: null,
      trees: null,
      hero: null,
      buildings: new Array(FRAME_COUNT),
      shadows: new Array(FRAME_COUNT),
    };
    let disposed = false;
    let p = 0;
    let anim = null; // { raf, to }
    let backTimer = null;
    let lockUntil = 0;
    let caseOn = false;
    let fit = null;
    let room = 0;
    // Until the first frame is on screen, "go down" input is only remembered (pushInQueue.js)
    // and played once the hero is visible.
    let shown = false;

    // Walk sideways to another case room; input waits until the walk is done.
    const walkTo = (i) => {
      room = i;
      setRoomIndex(i);
      lockUntil = performance.now() + (reduce ? 200 : CORRIDOR_DURATION_MS);
    };
    // Is there anything further in (push-in still to play, or another room)?
    const canGoDeeper = () => p < 1 || room < lastRoom;

    const setCase = (on) => {
      if (on === caseOn) return;
      caseOn = on;
      setInCase(on);
    };

    const draw = () => {
      if (!fit) return;
      drawPushIn(ctx, fit, p, imgs);
      const t = heroCopyOpacity(p);
      copy.style.opacity = String(t);
      copy.style.pointerEvents = t > 0.5 ? "auto" : "none";
      copy.inert = t <= 0.5;
      scrim.style.opacity = String(t);
      setCase(p > CASE_ON_AT);
    };

    const resize = () => {
      const w = root.clientWidth;
      const h = root.clientHeight;
      fit = fitFrame(w, h, window.devicePixelRatio);
      canvas.width = Math.round(w * fit.dpr);
      canvas.height = Math.round(h * fit.dpr);
      draw();
    };

    const go = (to, baseDuration = PUSH_DURATION_MS) => {
      if (anim) cancelAnimationFrame(anim.raf);
      anim = null;
      const from = p;
      const duration = reduce ? 0 : baseDuration * Math.abs(to - from);
      if (duration <= 1) {
        p = to;
        draw();
        return;
      }
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        p = from + (to - from) * easeInOutCubic(t);
        draw();
        if (t < 1) anim.raf = requestAnimationFrame(step);
        else anim = null;
      };
      anim = { raf: requestAnimationFrame(step), to };
    };

    const busy = () => anim !== null || backTimer !== null || performance.now() < lockUntil;

    const forward = () => {
      if (performance.now() < lockUntil || backTimer !== null) return;
      if (p < 1) {
        if (anim?.to !== 1) go(1);
        return;
      }
      if (!anim && room < lastRoom) walkTo(room + 1);
    };

    const back = () => {
      if (performance.now() < lockUntil) return;
      if (anim?.to === 0 || backTimer !== null || p <= 0) return;
      if (!anim && room > 0) {
        walkTo(room - 1);
        return;
      }
      if (caseOn) {
        // Dim the room first, then reverse the camera.
        setCase(false);
        lockUntil = performance.now() + 350;
        backTimer = window.setTimeout(() => {
          backTimer = null;
          go(0, PUSH_DURATION_MS * BACK_DURATION_SCALE);
        }, reduce ? 0 : 300);
        return;
      }
      go(0, PUSH_DURATION_MS * BACK_DURATION_SCALE);
    };

    // ---- input: only the top of the page belongs to the push-in ----
    let lastWheel = 0;
    let gestureFromTop = false;
    let gestureUsed = false;

    // Phone layout, closing page, driven by a mouse or trackpad (a narrow window): the wheel
    // scrolls the page down if it is taller than the screen, then runs the sideways strip, so the
    // doors at its end can be reached. Back to the last room only from a gesture that began with
    // both at their start, so momentum from scrolling back can't walk out of the page.
    let endFromStart = false;
    const onEndWheel = (e, page, newGesture) => {
      const strip = page.querySelector("[data-end-scroll]");
      const unit = e.deltaMode === 1 ? 16 : 1;
      const dx = e.deltaX * unit;
      const dy = e.deltaY * unit;
      const atStart = strip.scrollLeft <= 1 && page.scrollTop <= 1;
      if (newGesture) endFromStart = atStart;
      e.preventDefault();
      if (busy() || gestureUsed) return;
      const sideways = Math.abs(dx) > Math.abs(dy);
      const d = sideways ? dx : dy;
      if (d < 0 && atStart) {
        if (endFromStart && Math.abs(d) >= 4) {
          back();
          gestureUsed = true;
        }
        return;
      }
      if (!sideways) {
        const pageLeft = page.scrollHeight - page.clientHeight - page.scrollTop;
        if (dy > 0 && pageLeft > 1) return void (page.scrollTop += dy);
        if (dy < 0 && strip.scrollLeft <= 1) return void (page.scrollTop += dy);
      }
      strip.scrollLeft += d;
    };

    const onWheel = (e) => {
      if (!shown) return;
      const now = performance.now();
      const newGesture = now - lastWheel > GESTURE_GAP_MS;
      if (newGesture) {
        gestureFromTop = atPageTop();
        gestureUsed = false;
      }
      lastWheel = now;
      if (!atPageTop() || e.ctrlKey) return;

      if (fit?.mobile && p >= 1) {
        const page = room === lastRoom ? e.target.closest?.("[data-end-page]") : null;
        if (page) {
          onEndWheel(e, page, newGesture);
          return;
        }
        // In the rooms a sideways trackpad swipe walks too, matching the touch swipes.
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
          e.preventDefault();
          if (busy() || gestureUsed || Math.abs(e.deltaX) < 4) return;
          if (e.deltaX > 0) forward();
          else back();
          gestureUsed = true;
          return;
        }
      }

      const dy = e.deltaY;
      const down = dy > 0;
      const tiny = Math.abs(dy) < 4;

      if (busy() || gestureUsed) {
        e.preventDefault();
        return;
      }
      if (down) {
        if (!canGoDeeper()) return; // last room: scroll on into the rest of the page
        e.preventDefault();
        if (!tiny) {
          forward();
          gestureUsed = true;
        }
        return;
      }
      if (p <= 0) return;
      e.preventDefault();
      // Momentum from a scroll that only just reached the top should not reverse the camera.
      if (!tiny && gestureFromTop) {
        back();
        gestureUsed = true;
      }
    };

    let touchY = null;
    let touchX = 0;
    let touchScroller = null;
    // Phones, in the corridor: rooms are walked with sideways swipes. Each gesture takes one axis
    // (from its first few px), and whether the closing strip may hand a swipe back to the last
    // room is settled when the finger lands, not while it moves.
    let touchAxis = null;
    let stripAtStart = false;
    let touchInEnd = false;
    const onTouchStart = (e) => {
      touchY = atPageTop() ? e.touches[0].clientY : null;
      touchX = e.touches[0].clientX;
      touchAxis = null;
      // The phone layout of the closing frame scrolls on its own.
      touchScroller = room === lastRoom ? e.target.closest?.("[data-end-scroll]") ?? null : null;
      stripAtStart = touchScroller !== null && touchScroller.scrollLeft <= 1;
      // The closing page scrolls up and down when it is taller than the screen.
      touchInEnd = room === lastRoom && e.target.closest?.("[data-end-page]") != null;
    };
    const onTouchMove = (e) => {
      if (!shown) return;
      if (touchY === null || !atPageTop()) return;
      const dy = touchY - e.touches[0].clientY; // > 0: finger moves up, page would scroll down
      const dx = touchX - e.touches[0].clientX; // > 0: finger moves left
      if (fit?.mobile && p >= 1) {
        if (touchAxis === null && Math.max(Math.abs(dx), Math.abs(dy)) > 8) {
          touchAxis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        }
        // The strip scrolls natively unless it started at its start and the finger pulls right.
        if (touchScroller !== null && touchAxis !== "y" && (!stripAtStart || dx > 0)) return;
        // Up and down on the closing page scroll it natively (until the axis is known, too).
        if (touchInEnd && touchAxis !== "x") return;
        // Up and down do nothing in the corridor (and mustn't pull the page to refresh).
        if (e.cancelable) e.preventDefault();
        if (touchAxis !== "x" || busy()) return;
        if (Math.abs(dx) > TOUCH_THRESHOLD_PX) {
          if (dx > 0) forward();
          else back();
          touchY = null;
        }
        return;
      }
      // Sideways swipes belong to card rows; scrolling inside the closing frame is native
      // until it is back at its top and the finger pulls down.
      const nativeScroll =
        Math.abs(dx) > Math.abs(dy) ||
        (touchScroller !== null && (touchScroller.scrollTop > 0 || dy > 0));
      if (nativeScroll && !busy()) return;
      const intercept = canGoDeeper() || busy() || dy < 0;
      if (!intercept) {
        touchY = null;
        return;
      }
      if (e.cancelable) e.preventDefault();
      if (Math.abs(dy) > TOUCH_THRESHOLD_PX) {
        if (dy > 0) forward();
        else back();
        touchY = null;
      }
    };

    const onKeyDown = (e) => {
      if (!shown) return;
      if (!atPageTop() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]"))
        return;
      const isDown = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
      const isUp = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
      // Space on a focused button is a click; let the button handle it.
      if (e.key === " " && target instanceof HTMLElement && target.closest("button, a")) return;
      if (isDown && (canGoDeeper() || busy())) {
        e.preventDefault();
        forward();
      } else if (isUp && p > 0) {
        e.preventDefault();
        back();
      }
    };

    const onEnter = () => {
      if (shown) forward();
      else queuePushIn(); // "Step inside" before the hero is up
    };
    root.addEventListener("pushin:enter", onEnter);
    // Skip link: straight to the closing frame.
    const onSkip = () => {
      if (anim) cancelAnimationFrame(anim.raf);
      anim = null;
      p = 1;
      draw();
      walkTo(lastRoom);
    };
    root.addEventListener("pushin:skip", onSkip);

    // ---- loading: first frame first, then the rest on parallel workers ----
    const loadAll = async () => {
      const [beam, trees, hero, s0, b0] = await Promise.all([
        loadImage(BEAM_SRC),
        loadImage(TREES_SRC),
        loadImage(HERO_SRC),
        loadImage(shadowSrc(0)),
        loadImage(buildingSrc(0)),
      ]);
      if (disposed) return;
      Object.assign(imgs, { beam, trees, hero, beamExt: extendBeam(beam) });
      imgs.shadows[0] = s0;
      imgs.buildings[0] = b0;
      draw();
      setReady(true);
      shown = true;
      stopPushInQueue();
      if (takeQueuedPushIn() && atPageTop()) forward();

      // The rest of the frames wait until the page has loaded and gone quiet, so they don't
      // compete with the app's own scripts, then come in coarse to fine: every 8th frame (and
      // the last), then every 4th, 2nd, and the rest. An early push then plays with gaps
      // filled by the nearest frame instead of stopping where an in-order load had got to.
      await afterPageLoad();
      if (disposed) return;
      const order = frameLoadOrder();
      let next = 0;
      const worker = async () => {
        while (next < order.length && !disposed) {
          const i = order[next++];
          const [b, s] = await Promise.all([loadImage(buildingSrc(i)), loadImage(shadowSrc(i))]);
          imgs.buildings[i] = b;
          imgs.shadows[i] = s;
        }
      };
      await Promise.all(Array.from({ length: LOADER_WORKERS }, worker));
    };

    // Back from a case (or another page): start in the room that was left, lights on, no push-in.
    const returnTo = savedRoom(lastRoom);
    if (returnTo !== null) {
      p = 1;
      room = returnTo;
      // Same render as the lights coming on (resize below draws p = 1), so the corridor jumps.
      setRoomIndex(returnTo);
    } else if (!atPageTop()) {
      // Came back to a page that is already scrolled: start in the last room.
      p = 1;
      room = lastRoom;
      window.requestAnimationFrame(() => setRoomIndex(lastRoom));
    }

    const ro = new ResizeObserver(resize);
    ro.observe(root);
    resize();
    loadAll();

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      disposed = true;
      if (anim) cancelAnimationFrame(anim.raf);
      if (backTimer !== null) window.clearTimeout(backTimer);
      ro.disconnect();
      root.removeEventListener("pushin:enter", onEnter);
      root.removeEventListener("pushin:skip", onSkip);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lastRoom]);

  // Keep the room in view in this page's history entry (see savedRoom); back at the hero, clear it.
  // Declared after the effect above, which reads it first.
  useEffect(() => {
    const state = window.history.state ?? {};
    const value = inCase ? roomIndex : null;
    if (state[HISTORY_KEY] === value || (value === null && state[HISTORY_KEY] == null)) return;
    window.history.replaceState({ ...state, [HISTORY_KEY]: value }, "");
  }, [roomIndex, inCase]);

  const stepInside = () => {
    rootRef.current?.dispatchEvent(new Event("pushin:enter"));
  };

  return (
    <section
      ref={rootRef}
      aria-label="Introduction"
      className="relative h-svh w-full overflow-hidden"
      style={{ backgroundColor: INK }}
    >
      <a
        href="#more-work"
        onClick={(e) => {
          e.preventDefault();
          rootRef.current?.dispatchEvent(new Event("pushin:skip"));
        }}
        className="sr-only z-20 rounded-full bg-white px-4 py-2 text-sm font-medium text-black focus:not-sr-only focus:absolute focus:left-4 focus:top-24"
      >
        Skip to work
      </a>

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 block h-full w-full transition-opacity duration-700 ease-out motion-reduce:transition-none ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Short phones: the beam reaches the end of the copy's lines, so it is shaded under them. */}
      <div
        ref={scrimRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[3] hidden h-[58%] max-[760px]:[@media(max-height:759px)]:block"
        style={{ background: `linear-gradient(180deg, ${INK}d9 0%, ${INK}b3 50%, transparent 100%)` }}
      />

      <div
        ref={copyRef}
        className="absolute left-10 right-6 top-[calc(8rem+env(safe-area-inset-top,0px))] z-[4] flex max-w-[17rem] flex-col gap-3 min-[761px]:right-auto min-[761px]:gap-4 min-[761px]:left-[max(24px,6vw)] min-[761px]:top-1/2 min-[761px]:max-w-[min(34rem,42vw)] min-[1440px]:max-w-[clamp(34rem,32vw,46rem)] min-[761px]:-translate-y-1/2"
      >
        <h1
          className={`${dsFonts.display.className} motion-safe:animate-about-rise text-[clamp(2.125rem,10vw,3rem)] font-semibold leading-none tracking-tight text-white min-[720px]:text-[3.75rem] min-[1024px]:text-[4rem] min-[1440px]:text-[clamp(4.5rem,min(5vw,9vh),6rem)]`}
          style={{ animationDelay: "420ms" }}
        >
          Hi, I&apos;m Yen.
        </h1>
        <p
          className={`${dsFonts.body.className} ${dsType.body} font-light max-[760px]:text-[0.9375rem] max-[760px]:leading-[1.4] min-[1440px]:text-[clamp(1.125rem,min(1.25vw,2.2vh),1.5rem)] min-[1440px]:leading-[1.55] motion-safe:animate-about-rise text-white/80`}
          style={{ animationDelay: "560ms" }}
        >
          Product Designer who thinks in systems, sweats the details, and never stops asking
          why. Currently focused on AI products and complex system.
        </p>
        <StepButton
          data-step-inside=""
          onClick={stepInside}
          className="motion-safe:animate-about-rise mt-2"
          style={{ animationDelay: "700ms" }}
        >
          Step inside
        </StepButton>
      </div>

      <CaseCorridor rooms={rooms} moreWork={moreWork} index={roomIndex} lit={inCase} />
    </section>
  );
}
