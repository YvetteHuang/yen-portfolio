"use client";

import { useEffect, useRef } from "react";
import { blurLayer } from "@/lib/blurLayer";
import { whenIdle } from "@/lib/idleQueue";
import WallImage, { usePaintWalls } from "@/components/home/WallImage";

// The room's wall, painted rather than built: one flat layer of soft watercolour patches, a few
// bricks picked out with a brush, broken hairline joints and a faint paper grain. It is multiplied
// onto everything beneath it, so it is the same wall in the dark and in the sun: on the dark wall
// it all but disappears, on the cream light patch it shows, and the bricks line up across the
// edge of the light because there is only one layer.
//
// Brick sizes come from CSS variables (see globals.css), in px at a 1440px-wide window, where a
// room is drawn at 1:1. Change them on <html> in the browser's dev tools to try sizes: the wall
// redraws when <html>'s style changes or the window is resized.
//
//   --room-brick-small   height of the low courses
//   --room-brick-large   height of the tall courses (the hero's are 1.5 times the low ones)
//   --room-brick-length  brick length (about 3 times the low course)
//   --room-wall-strength how dark the paint goes, 1 = as designed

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

function readVars(el) {
  const css = getComputedStyle(el);
  const num = (name, fallback) => {
    const v = parseFloat(css.getPropertyValue(name));
    return Number.isFinite(v) && v > 0 ? v : fallback;
  };
  return {
    small: num("--room-brick-small", 22),
    large: num("--room-brick-large", 33),
    length: num("--room-brick-length", 66),
    strength: num("--room-wall-strength", 1),
  };
}

// Multiply colours: white leaves the light untouched, anything below white darkens it by that much.
// The light patch is #FEF7E4; the joints sit about 10% below it.
const BASE = [253, 250, 246]; // the wall's own tone, a hair under white so a brick can read lighter
const PATCH = [214, 176, 146]; // watercolour patches, laid thinly
const BRICK_DARK = [244, 234, 224];
const BRICK_LIGHT = [255, 255, 255];
const JOINT = [236, 222, 208]; // about 10% under the light at full strength

const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

/** A closed blob with a wandering edge, for watercolour patches (filled and outlined). */
function blobPath(rand, cx, cy, rx, ry) {
  const n = 14;
  const phase = rand() * Math.PI * 2;
  const wob = [rand(), rand(), rand()];
  const path = new Path2D();
  for (let i = 0; i <= n; i += 1) {
    const t = (i / n) * Math.PI * 2;
    const k = 1 + 0.18 * Math.sin(2 * t + phase + wob[0] * 6) + 0.1 * Math.sin(3 * t + wob[1] * 6) + 0.06 * Math.sin(5 * t + wob[2] * 6);
    const x = cx + Math.cos(t) * rx * k;
    const y = cy + Math.sin(t) * ry * k;
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  path.closePath();
  return path;
}

/** A brick as if brushed in: the outline shivers a little and the ends aren't square. */
function brickPath(ctx, rand, x, y, w, h) {
  const j = () => (rand() - 0.5) * 1.4;
  const steps = Math.max(2, Math.round(w / 8));
  ctx.beginPath();
  ctx.moveTo(x + j(), y + j());
  for (let i = 1; i <= steps; i += 1) ctx.lineTo(x + (w * i) / steps + j(), y + j());
  ctx.lineTo(x + w + j(), y + h + j());
  for (let i = steps - 1; i >= 0; i -= 1) ctx.lineTo(x + (w * i) / steps + j(), y + h + j());
  ctx.closePath();
}

/**
 * The courses, as the hero builds them: low and tall rows in turn (tall = 1.5 x low), in running
 * bond. Drawn from its own random source, so the painted wall and the brick wall around the light
 * share every row and brick position for a given seed and line up across the edge of the light.
 */
function courses(v, height, seed) {
  const rand = random(seed ^ 0x5bd1e995);
  const rows = [];
  for (let y = 0, i = 0; y < height; i += 1) {
    const h = i % 2 === 0 ? v.small : v.large;
    rows.push({ y, h, offset: (i % 2) * v.length * 0.5 + rand() * v.length * 0.2 });
    y += h;
  }
  return rows;
}

function setUp(canvas, width, height, resolution) {
  const k = Math.min(2, window.devicePixelRatio || 1) * resolution;
  canvas.width = Math.round(width * k);
  canvas.height = Math.round(height * k);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(k, 0, 0, k, 0, 0);
  return ctx;
}

/**
 * The brick wall around the light, where the sun's spill brings it out of the dark: every brick
 * in the shared grid, each its own warm tone, with soft joints and broad mottled patches. Drawn
 * plainly (not multiplied); mask it to where it should show.
 */
/**
 * Behind the light, the bricks only show through the tree's shadow. There they are softened, as
 * if seen through the dusty haze of a sunlit room: a blurred copy of the bricks with pale powdery
 * patches laid over it, blended in under the light's shape with a wide soft edge. Done once,
 * when the wall is drawn, so the swaying shadow costs nothing extra.
 */
function softenUnderLight(canvas, rand, { path, x, y }, v) {
  const k = canvas.width / parseFloat(canvas.style.width || canvas.width);
  const layer = document.createElement("canvas");
  layer.width = canvas.width;
  layer.height = canvas.height;
  const l = layer.getContext("2d");
  l.filter = `blur(${2.5 * k}px)`;
  l.drawImage(canvas, 0, 0);
  l.filter = "none";
  l.setTransform(k, 0, 0, k, 0, 0);
  // Powder: broad, soft patches, as many a shade darker as lighter, so the haze evens the bricks
  // out without changing the wall's colour (a lighter cast here traced the light's outline in the
  // shadow).
  const w = canvas.width / k;
  const h = canvas.height / k;
  const count = (w * h) / (v.length * v.length * 3);
  for (let i = 0; i < count; i += 1) {
    const r = v.length * (0.8 + rand() * 1.8);
    const tone = rand() < 0.5 ? "190,110,76" : "40,14,7";
    const g = l.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(${tone},${0.06 + rand() * 0.08})`);
    g.addColorStop(1, `rgba(${tone},0)`);
    l.save();
    l.translate(rand() * w, rand() * h);
    l.scale(1.3 + rand(), 1);
    l.fillStyle = g;
    l.fillRect(-r, -r, r * 2, r * 2);
    l.restore();
  }
  // Keep it to the light's shape, with a soft edge.
  l.globalCompositeOperation = "destination-in";
  l.filter = `blur(${30 * k}px)`;
  l.translate(x, y);
  l.fillStyle = "#000";
  l.fill(new Path2D(path));
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}

function paintBricks(canvas, { width, height, seed, resolution, soften }) {
  const v = readVars(canvas);
  const ctx = setUp(canvas, width, height, resolution);
  const rand = random(seed ^ 0x2545f491);
  const rows = courses(v, height, seed);

  ctx.fillStyle = "hsl(16 42% 23%)"; // joints, close to the bricks so they read softly
  ctx.fillRect(0, 0, width, height);
  // Sharp on a layer, then softened in one blur (see blurLayer: a blur per brick froze Chrome).
  const bricks = blurLayer(ctx);
  for (const row of rows) {
    for (let x = -row.offset; x < width; x += v.length) {
      const lit = rand();
      const dl = lit < 0.12 ? 6 + rand() * 6 : lit < 0.3 ? -1 - rand() * 3 : (rand() - 0.5) * 10;
      bricks.ctx.fillStyle = `hsl(${16 + (rand() - 0.5) * 10} ${48 + (rand() - 0.5) * 16}% ${30 + dl}%)`;
      bricks.ctx.fillRect(x + 1, row.y + 1, v.length - 2, row.h - 2);
    }
  }
  bricks.flush(0.5);

  // Powdery faces: broad lighter and darker patches across several bricks and joints at once.
  const count = (width * height) / (v.length * v.length * 6);
  for (let i = 0; i < count; i += 1) {
    const r = v.length * (0.8 + rand() * 1.6);
    const bright = rand() < 0.55;
    const a = 0.08 + rand() * 0.1;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, bright ? `rgba(255,206,160,${a})` : `rgba(24,9,4,${a})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.translate(rand() * width, rand() * height);
    ctx.scale(1.4 + rand() * 1.4, 1);
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  }
  if (soften) softenUnderLight(canvas, rand, soften, v);
}

function paint(canvas, { width, height, seed, resolution }) {
  const v = readVars(canvas);
  const ctx = setUp(canvas, width, height, resolution);
  const rand = random(seed);
  const s = v.strength;

  ctx.fillStyle = rgba(BASE, 1);
  ctx.fillRect(0, 0, width, height);

  // 1. Watercolour: layers of soft, irregular patches, big first, each laid thinly so the
  // overlaps build up unevenly, with the faint darker rim pigment leaves where a wash dries.
  const washes = [
    { count: (width * height) / 60000, size: 5, alpha: 0.03, blur: 18 },
    { count: (width * height) / 25000, size: 2.6, alpha: 0.025, blur: 10 },
    { count: (width * height) / 9000, size: 1.2, alpha: 0.02, blur: 5 },
  ];
  // Each wash's patches and rims are laid sharp on two layers, then each layer is blurred once
  // (see blurLayer). The patches are faint, so stacking them before the blur looks the same.
  const fills = blurLayer(ctx);
  const rims = blurLayer(ctx);
  for (const wash of washes) {
    for (let i = 0; i < wash.count; i += 1) {
      const cx = rand() * width;
      const cy = rand() * height;
      const rx = v.length * wash.size * (0.6 + rand() * 0.8);
      const ry = rx * (0.35 + rand() * 0.35); // patches lie along the courses
      const a = wash.alpha * (0.5 + rand()) * s;
      const patch = blobPath(rand, cx, cy, rx, ry);
      fills.ctx.fillStyle = rgba(PATCH, a);
      fills.ctx.fill(patch);
      rims.ctx.lineWidth = 2;
      rims.ctx.strokeStyle = rgba(PATCH, a * 0.6);
      rims.ctx.stroke(patch);
    }
    fills.flush(wash.blur);
    rims.flush(wash.blur * 0.25);
  }

  const rows = courses(v, height, seed);

  // 2. A few bricks picked out (about one in ten), a touch lighter or darker than the wall,
  // brushed in with a soft, shivering edge. The lighter ones are laid thinner and softer still:
  // lifted out of the wash rather than painted on.
  const lightBricks = blurLayer(ctx);
  const darkBricks = blurLayer(ctx);
  for (const row of rows) {
    for (let x = -row.offset; x < width; x += v.length) {
      if (rand() > 0.1) continue;
      const light = rand() < 0.4;
      const layer = (light ? lightBricks : darkBricks).ctx;
      brickPath(layer, rand, x + 1, row.y + 1, v.length - 2, row.h - 2);
      layer.fillStyle = light ? rgba(BRICK_LIGHT, 0.45) : rgba(BRICK_DARK, Math.min(1, (0.55 + rand() * 0.35) * s));
      layer.fill();
    }
  }
  darkBricks.flush(0.6);
  lightBricks.flush(1.6);

  // 3. Joints, only in places: short broken runs of hairline along the courses and the odd head
  // joint, never a full grid.
  const joints = blurLayer(ctx);
  const j = joints.ctx;
  j.lineCap = "round";
  for (const row of rows) {
    let x = rand() * v.length;
    while (x < width) {
      const run = v.length * (0.3 + rand() * 1.4);
      if (rand() < 0.45) {
        j.beginPath();
        j.moveTo(x, row.y + (rand() - 0.5) * 0.8);
        j.lineTo(x + run, row.y + (rand() - 0.5) * 0.8);
        j.lineWidth = 0.8 + rand() * 0.6;
        j.strokeStyle = rgba(JOINT, Math.min(1, (0.75 + rand() * 0.25) * s));
        j.stroke();
      }
      x += run + v.length * (0.2 + rand() * 0.8);
    }
    for (let hx = -row.offset; hx < width; hx += v.length) {
      if (rand() > 0.22) continue;
      j.beginPath();
      j.moveTo(hx, row.y + row.h * rand() * 0.3);
      j.lineTo(hx + (rand() - 0.5), row.y + row.h * (0.6 + rand() * 0.4));
      j.lineWidth = 0.8 + rand() * 0.4;
      j.strokeStyle = rgba(JOINT, Math.min(1, (0.4 + rand() * 0.5) * s));
      j.stroke();
    }
  }
  joints.flush(0.3);

  // 4. Paper grain: a small noise tile, repeated.
  const tile = document.createElement("canvas");
  tile.width = 96;
  tile.height = 96;
  const t = tile.getContext("2d");
  const img = t.createImageData(96, 96);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = rand();
    img.data[i] = 120;
    img.data[i + 1] = 80;
    img.data[i + 2] = 50;
    img.data[i + 3] = n < 0.5 ? 0 : Math.round((n - 0.5) * 2 * 16 * s);
  }
  t.putImageData(img, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, "repeat");
  ctx.fillRect(0, 0, width, height);
}

/**
 * `variant` "paint" (default): the painted layer, multiplied over the wall and the light.
 * "bricks": the plain brick wall on the same grid, for the dark wall around the light.
 * Shown as a saved image (see WallImage); painted on a canvas only with ?paintwalls.
 */
export default function PaintedWall(props) {
  const { x = 0, y = 0, width, height, seed = 1, variant = "paint", className = "", style } = props;
  const paintNow = usePaintWalls();
  const name = `${variant === "bricks" ? "bricks" : "paint"}-${seed}`;
  if (paintNow) return <PaintedWallCanvas {...props} name={name} />;
  return (
    <WallImage
      name={name}
      className={className}
      style={{ left: x, top: y, width, height, mixBlendMode: variant === "paint" ? "multiply" : undefined, ...style }}
    />
  );
}

function PaintedWallCanvas({ x = 0, y = 0, width, height, seed = 1, resolution = 0.75, variant = "paint", soften, name, className = "", style }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const draw = () => (variant === "bricks" ? paintBricks : paint)(canvas, { width, height, seed, resolution, soften });
    // The first paint waits until the hero has come in (see idleQueue): six of these at once
    // stalled the page's entrance by about a second.
    const cancel = whenIdle(draw);
    // Redraw when the sizes are changed on <html> (dev tools) or the window is resized.
    let last = JSON.stringify(readVars(canvas));
    const maybe = () => {
      const now = JSON.stringify(readVars(canvas));
      if (now !== last) {
        last = now;
        draw();
      }
    };
    const observer = new MutationObserver(maybe);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"] });
    window.addEventListener("resize", maybe);
    return () => {
      cancel();
      observer.disconnect();
      window.removeEventListener("resize", maybe);
    };
    // `soften` is a constant per room; re-running on every render would redraw the wall.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, seed, resolution, variant]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-wall={name}
      className={`pointer-events-none absolute ${className}`}
      style={{ left: x, top: y, width, height, mixBlendMode: variant === "paint" ? "multiply" : undefined, ...style }}
    />
  );
}
