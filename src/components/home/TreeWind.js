"use client";

import { useEffect, useRef, useState } from "react";

// The light patch with the tree's shadow cut out, redrawn every frame on a canvas so the hanging
// branches can sway. (An animated SVG filter inside the CSS mask did the same bend but had to be
// re-rasterised every frame, which stuttered.)
//
// The tree is cut out in thin horizontal strips. Each strip is split at its middle and the two
// halves are stretched so the middle moves sideways while both side edges stay put: the top and
// the square-cut edges of the exported silhouette never move, and nothing is drawn twice.

const STRIP = 2; // tree px per strip
const MAX_PUSH = 6; // tree px at the very bottom
const STILL_TOP = 0.12; // share of the tree height that doesn't move at all
const LAG = 0.45; // seconds the tips trail the top of the tree, so a gust travels down it

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Rasterise an SVG once at the size it is shown, so strips stay sharp. */
function bake(img, w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** Uneven gusts: a slow main swing with two faster ripples, leaning one way. */
function gust(t, phase) {
  const tau = Math.PI * 2;
  return (
    0.35 +
    0.45 * Math.sin((tau * t) / 7.3 + phase) +
    0.2 * Math.sin((tau * t) / 3.1 + phase * 1.7 + 1) +
    0.1 * Math.sin((tau * t) / 1.9 + phase * 2.3 + 2)
  );
}

/** How far a row bends, 0 at the top to 1 at the bottom, easing in. */
function bend(row) {
  const v = Math.min(1, Math.max(0, (row - STILL_TOP) / (1 - STILL_TOP)));
  return v * v * (3 - 2 * v) * Math.sqrt(v);
}

/**
 * `light` and `tree` are boxes in artboard px (tree relative to the artboard, like light).
 * `wind` sets the direction (1 = right) and a phase so rooms don't sway in step.
 */
export default function TreeWind({ light, tree, wind = {}, className = "", onReady }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const dir = wind.dir ?? 1;
    const phase = wind.phase ?? 0;
    let raf = 0;
    let cancelled = false;
    let lightImg;
    let treeImg;
    let k = 0; // canvas px per artboard px
    let lightBaked;
    let treeBaked;

    // Bakes both images at the size the canvas is shown. A resize before the images arrive
    // does nothing (the load calls this with force), and the scale is only recorded once both
    // bakes exist, so an early resize can never leave the canvas without them.
    const fit = (force = false) => {
      if (!lightImg || !treeImg) return;
      const rect = canvas.getBoundingClientRect();
      const next = Math.min(2.5, (rect.width / light.w) * (window.devicePixelRatio || 1)) || 1;
      if (!force && lightBaked && Math.abs(next - k) < 0.01) return;
      const l = bake(lightImg, light.w * next, light.h * next);
      const tr = bake(treeImg, tree.w * next, tree.h * next);
      canvas.width = Math.round(light.w * next);
      canvas.height = Math.round(light.h * next);
      lightBaked = l;
      treeBaked = tr;
      k = next;
    };
    const onResize = () => fit();

    const draw = (now) => {
      if (!lightBaked || !treeBaked) return;
      const t = now / 1000;
      const W = canvas.width;
      const H = canvas.height;
      // Whole pixels, and each piece overlaps its neighbours by 1px, so no hairline of light
      // shows between strips or down the middle.
      const tx = Math.round((tree.x - light.x) * k);
      const ty = Math.round((tree.y - light.y) * k);
      const tw = treeBaked.width;
      const th = treeBaked.height;
      const mid = tw / 2;
      const strip = Math.max(1, Math.round(STRIP * k));

      ctx.globalCompositeOperation = "copy";
      ctx.drawImage(lightBaked, 0, 0, W, H);
      ctx.globalCompositeOperation = "destination-out";
      for (let y = 0; y < th; y += strip) {
        const sh = Math.min(strip + 1, th - y);
        const row = (y + sh / 2) / th;
        const amount = bend(row);
        const dx = amount === 0 ? 0 : dir * MAX_PUSH * k * amount * gust(t - LAG * row, phase);
        const dy = ty + y;
        if (dy + sh < 0 || dy > H) continue;
        // Left half: pinned at the left edge, its right end moves by dx.
        ctx.drawImage(treeBaked, 0, y, mid + 1, sh, tx, dy, mid + 1 + dx, sh);
        // Right half: starts where the left half ends, pinned at the right edge.
        ctx.drawImage(treeBaked, mid, y, tw - mid, sh, tx + mid + dx, dy, tw - mid - dx, sh);
      }
      raf = requestAnimationFrame(draw);
    };

    Promise.all([loadImage(light.src), loadImage(tree.src)]).then(([l, tr]) => {
      if (cancelled) return;
      lightImg = l;
      treeImg = tr;
      fit(true);
      if (!lightBaked) return;
      raf = requestAnimationFrame((now) => {
        draw(now);
        setReady(true);
        onReady?.(true);
      });
    });

    window.addEventListener("resize", onResize);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      onReady?.(false);
    };
    // The boxes are constants per room; re-running on every render would restart the loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`absolute ${className}`}
      style={{
        left: light.x,
        top: light.y,
        width: light.w,
        height: light.h,
        visibility: ready ? "visible" : "hidden",
      }}
    />
  );
}
