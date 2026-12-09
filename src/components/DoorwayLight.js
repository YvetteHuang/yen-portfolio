"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// "Walk into the light": the page change at the end of the homepage corridor. The camera walks
// through a lit doorway until its light fills the screen (the corridor does that part), then the
// light dims down to the next page's dark background, the route changes in the dark, and the
// new page's content fades in.
//
// This overlay holds the light across the navigation, so it lives in the root layout.
// Start it with walkIntoLight().

const EVENT = "doorway:enter";
const CREAM = "#FEF7E4";
const DARK = "#0A0A0A"; // About and Design both sit on this
// Dimming goes through the corridor's warm tones rather than a straight blend, which reads grey.
const DIM_STOPS = [CREAM, "#E9C9A0", "#9A5E3C", "#3A1A10", DARK];
const LIGHT_MS = 350; // the doorway's light takes over the last moment of the walk
const DIM_MS = 650; // the light goes down
const HOLD_MS = 120; // dark for a beat once the new page has painted
const REVEAL_MS = 550; // the new page fades in
const FALLBACK_MS = 4000; // if the route never changes, don't leave the screen covered

/** Fills the screen with light after `delay` ms (the walk), dims it, then navigates to `href`. */
export function walkIntoLight({ href, delay = 0 }) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { href, delay } }));
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function DoorwayLight() {
  const router = useRouter();
  const pathname = usePathname();
  // idle → wait (clear, blocking clicks) → light → dim → hold (navigating, dark) → reveal → idle
  const [state, setState] = useState({ phase: "idle" });
  const overlay = useRef(null);
  const timers = useRef([]);
  const fromPath = useRef(null);

  const later = (fn, ms) => timers.current.push(window.setTimeout(fn, ms));
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => {
    const onEnter = (e) => {
      const { href } = e.detail;
      const reduced = reducedMotion();
      // At least a frame, so the clear overlay is painted before it starts to light up.
      const delay = Math.max(40, reduced ? 0 : e.detail.delay);
      const light = reduced ? 150 : LIGHT_MS;
      const dim = reduced ? 150 : DIM_MS;
      clear();
      fromPath.current = window.location.pathname;
      router.prefetch(href);
      setState({ phase: "wait", reduced, light, dim });
      later(() => setState((s) => ({ ...s, phase: "light" })), delay);
      later(() => setState((s) => ({ ...s, phase: "dim" })), delay + light);
      later(() => {
        setState((s) => ({ ...s, phase: "hold" }));
        router.push(href);
      }, delay + light + dim);
      later(
        () => setState((s) => (s.phase === "hold" ? { ...s, phase: "reveal" } : s)),
        delay + light + dim + FALLBACK_MS,
      );
    };
    window.addEventListener(EVENT, onEnter);
    return () => {
      window.removeEventListener(EVENT, onEnter);
      clear();
    };
  }, [router]);

  // The new page is in: let it paint in the dark, then fade the dark away.
  useEffect(() => {
    if (state.phase !== "hold" || pathname === fromPath.current) return;
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => later(() => setState((s) => ({ ...s, phase: "reveal" })), HOLD_MS));
    });
    return () => cancelAnimationFrame(raf);
  }, [pathname, state.phase]);

  useEffect(() => {
    if (state.phase !== "reveal") return;
    const t = window.setTimeout(() => setState({ phase: "idle" }), state.reduced ? 200 : REVEAL_MS);
    return () => window.clearTimeout(t);
  }, [state.phase, state.reduced]);

  useEffect(() => {
    if (state.phase !== "dim" || !overlay.current) return;
    const anim = overlay.current.animate(
      DIM_STOPS.map((backgroundColor) => ({ backgroundColor })),
      { duration: state.dim, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" },
    );
    return () => anim.cancel();
  }, [state.phase, state.dim]);

  if (state.phase === "idle") return null;

  const { phase, reduced, light } = state;
  const lit = phase !== "wait";
  const dark = phase === "dim" || phase === "hold" || phase === "reveal";
  const transitions = {
    wait: "none",
    light: `opacity ${light}ms ease-in`,
    dim: "none",
    hold: "none",
    reveal: `opacity ${reduced ? 200 : REVEAL_MS}ms ease-out`,
  };

  return (
    <div
      ref={overlay}
      aria-hidden="true"
      className="fixed inset-0 z-[100]"
      style={{
        // During "dim" the animation above drives the colour.
        backgroundColor: dark && phase !== "dim" ? DARK : CREAM,
        opacity: phase === "reveal" ? 0 : lit ? 1 : 0,
        transition: transitions[phase],
        // Clicks wait until the new page is showing.
        pointerEvents: phase === "reveal" ? "none" : "auto",
      }}
    />
  );
}
