"use client";

import { useEffect, useRef } from "react";
import { blurLayer } from "@/lib/blurLayer";
import { whenIdle } from "@/lib/idleQueue";
import WallImage, { usePaintWalls } from "@/components/home/WallImage";

// A wall of big bricks in running bond, like the hero building (about 3.5 : 1 at the usual sizes,
// with shorter ones mixed in), each brick a slightly different warm tone and the faces mottled.
// Drawn once on a canvas from a seeded random source, so every wall gets its own bricks but the
// same wall never changes.
//
// It is meant to be faint: give it a mask (style.maskImage) so the bricks only read where
// light falls on the wall.

/** Small deterministic PRNG (mulberry32). */
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Shown as a saved image (see WallImage); painted on a canvas only with ?paintwalls. */
export default function BrickWall(props) {
  const { seed = 1, width, height, className = "", style } = props;
  const paintNow = usePaintWalls();
  const name = `door-bricks-${seed}`;
  if (paintNow) return <BrickWallCanvas {...props} name={name} />;
  return <WallImage name={name} className={className} style={{ width, height, ...style }} />;
}

function BrickWallCanvas({
  width,
  height,
  seed = 1,
  brick = 56, // brick length, in the parent's px
  course = 10.5, // brick height plus mortar
  // How far a row's height may wander from `course`, as a share of it (0.3: 70% to 130%). Keep 0
  // where something else lines up with the courses, such as the closing frame's door jambs.
  courseVariance = 0,
  mortar = 1.6,
  // Base tone (HSL) and how far each brick may wander from it.
  hue = 16,
  sat = 48,
  light = 30,
  spread = { hue: 5, sat: 8, light: 9 },
  mortarLight, // mortar lightness; by default a little darker than the bricks
  mottleStrength = 1, // how strongly the faces are mottled
  resolution = 1.25, // canvas px per px (times the screen's pixel ratio); a little extra for scaled frames
  name,
  className = "",
  style,
}) {
  const ref = useRef(null);

  // Painted after the hero's entrance (see idleQueue), so it doesn't stall the page's first second.
  useEffect(() => whenIdle(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const k = Math.min(2, window.devicePixelRatio || 1) * resolution;
    canvas.width = Math.round(width * k);
    canvas.height = Math.round(height * k);
    const ctx = canvas.getContext("2d");
    ctx.scale(k, k);
    const rand = random(seed);

    // Mortar: close in tone to the bricks, so joints read softly rather than as dark gaps.
    ctx.fillStyle = `hsl(${hue} ${sat - 6}% ${mortarLight ?? light - 7}%)`;
    ctx.fillRect(0, 0, width, height);

    // Bricks: mostly long, with shorter ones scattered through, each its own tone. A few run
    // noticeably lighter, and some sit so close to the mortar that the joints all but vanish.
    // Edges are softened a touch, like a weathered, slightly powdery face. Rows may differ in
    // height (courseVariance), some tall, some low.
    // Sharp on a layer, then softened in one blur (see blurLayer: a blur per brick froze Chrome).
    const bricks = blurLayer(ctx);
    for (let row = 0, y = 0, rowH = course; y < height; row += 1, y += rowH) {
      // Only draws on the random source when asked, so walls with even rows keep their layout.
      rowH = courseVariance ? course * (1 + (rand() * 2 - 1) * courseVariance) : course;
      const h = rowH - mortar;
      let x = -(row % 2) * (brick / 2) - rand() * brick * 0.3;
      while (x < width) {
        const r = rand();
        const len = brick * (r < 0.18 ? 0.35 + rand() * 0.25 : r < 0.4 ? 0.65 + rand() * 0.2 : 0.9 + rand() * 0.35);
        const lit = rand();
        const dl = lit < 0.12 ? 6 + rand() * 6 : lit < 0.3 ? -1 - rand() * 3 : (rand() - 0.5) * 2 * spread.light * 0.6;
        bricks.ctx.fillStyle = `hsl(${hue + (rand() - 0.5) * 2 * spread.hue} ${sat + (rand() - 0.5) * 2 * spread.sat}% ${light + dl}%)`;
        bricks.ctx.fillRect(x + mortar / 2, y + mortar / 2, len - mortar, h);
        x += len;
      }
    }
    bricks.flush(0.5);

    // Powdery, uneven faces, like the hero model's: broad mottled patches, lighter and darker,
    // drifting across several bricks and their joints at once, stretched along the courses; then
    // smaller, fainter ones inside them so no stretch of wall reads evenly.
    const mottle = (count, size, strength) => {
      for (let i = 0; i < count; i += 1) {
        const bx = rand() * width;
        const by = rand() * height;
        const br = brick * size * (0.5 + rand());
        const stretch = 1.4 + rand() * 1.4;
        const bright = rand() < 0.55;
        const a = strength * (0.5 + rand());
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, br);
        g.addColorStop(0, bright ? `rgba(255,206,160,${a})` : `rgba(24,9,4,${a})`);
        g.addColorStop(0.6, bright ? `rgba(255,206,160,${a * 0.45})` : `rgba(24,9,4,${a * 0.45})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(stretch, 1);
        ctx.fillStyle = g;
        ctx.fillRect(-br, -br, br * 2, br * 2);
        ctx.restore();
      }
    };
    const area = width * height;
    mottle(Math.round(area / (brick * brick * 3)), 1.6, 0.16 * mottleStrength);
    mottle(Math.round(area / (brick * brick * 0.8)), 0.55, 0.1 * mottleStrength);

    // Fine grain, so the faces aren't flat fills.
    for (let i = 0; i < (width * height) / 60; i += 1) {
      ctx.fillStyle = rand() < 0.5 ? "rgba(255,225,190,0.05)" : "rgba(0,0,0,0.07)";
      ctx.fillRect(rand() * width, rand() * height, 1, 1);
    }
  }), [width, height, seed, brick, course, courseVariance, mortar, hue, sat, light, spread.hue, spread.sat, spread.light, mortarLight, mottleStrength, resolution]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-wall={name}
      className={`pointer-events-none absolute ${className}`}
      style={{ width, height, ...style }}
    />
  );
}
