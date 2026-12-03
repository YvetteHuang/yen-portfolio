// Camera push-in through the YEN building's doorway. All numbers come from the
// approved prototype (handoff/hero-pushin/reference/prototype.html); keep them in sync.

export const FRAME_COUNT = 120;
export const FRAME_W = 1920;
export const FRAME_H = 1366;
export const PUSH_DURATION_MS = 2600;
export const BACK_DURATION_SCALE = 0.85;
// Walking sideways from one case room to the next.
export const CORRIDOR_DURATION_MS = 1800;
export const INK = "#07080B";

// Building scale against the design canvas, shrunk about the footprint centre (frame 1, 0..1).
const BUILDING_SCALE = 0.86;
const ANCHOR = [0.7618, 0.6639];
// N doorway at frame 1, 0..1 of the frame.
const DOOR0 = [0.7818, 0.6827];

export const MOBILE_MAX_WIDTH = 760;
export const CASE_ON_AT = 0.9;

export const ASSET_BASE = "/home";
const pad = (i) => String(i + 1).padStart(4, "0");
export const buildingSrc = (i) => `${ASSET_BASE}/b/${pad(i)}.webp`;
export const shadowSrc = (i) => `${ASSET_BASE}/s/${pad(i)}.webp`;
export const HERO_SRC = `${ASSET_BASE}/hero.webp`;
export const BEAM_SRC = `${ASSET_BASE}/beam.webp`;
export const TREES_SRC = `${ASSET_BASE}/trees.webp`;

export const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export const smoothstep = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const frameIndex = (p) => Math.round(p * (FRAME_COUNT - 1));

/** Closest loaded frame to `f`, so the push can play before every frame has arrived. */
export function nearestFrame(frames, f) {
  for (let d = 0; d < FRAME_COUNT; d++) {
    if (frames[f - d]) return frames[f - d];
    if (frames[f + d]) return frames[f + d];
  }
  return null;
}

// At rest the hero fits the frame's height, so a wide window doesn't zoom in on the building.
// The frame keeps to the right (its left side is empty ink, under the copy), and the window may
// show up to this much frame width before it starts to crop the height instead.
const HERO_MAX_VIEW_W = 2560;
// The push-in frames reach the frame's left edge from about p = 0.4, so by then the camera has
// eased from the hero fit to covering the screen.
const COVER_BY = 0.4;

/**
 * Fit the 1920×1366 frame into a w×h viewport. `s/ox/oy` is the hero at rest (height fit on
 * desktop); `cover` fills the screen with the design's crop anchors, used as the push goes in.
 */
export function fitFrame(w, h, devicePixelRatio = 1) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const mobile = w <= MOBILE_MAX_WIDTH;
  const ppx = mobile ? 0.8 : 0.5;
  const ppy = mobile ? 0.9 : 0.86;
  const cs = Math.max(w / FRAME_W, h / FRAME_H);
  const cover = { s: cs, ox: (w - FRAME_W * cs) * ppx, oy: (h - FRAME_H * cs) * ppy };
  if (mobile) return { dpr, ...cover, cover, w, h, mobile };
  const s = Math.max(h / FRAME_H, w / HERO_MAX_VIEW_W);
  const dx = w - FRAME_W * s;
  return {
    dpr,
    s,
    ox: dx > 0 ? dx : dx * ppx,
    oy: (h - FRAME_H * s) * ppy,
    cover,
    w,
    h,
    mobile,
  };
}

/**
 * Draw one frame of the push-in at progress p (0 = hero, 1 = black doorway).
 * imgs: { beam, trees, hero, buildings: Image[], shadows: Image[] }
 */
export function drawPushIn(ctx, fit, p, imgs) {
  const { dpr, w, h, mobile, cover } = fit;
  const c = smoothstep(0, COVER_BY, p);
  const s = fit.s + (cover.s - fit.s) * c;
  const ox = fit.ox + (cover.ox - fit.ox) * c;
  const oy = fit.oy + (cover.oy - fit.oy) * c;
  const f = frameIndex(p);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, h);
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);

  // Building scale relaxes to 1 early in the push so the frames always cover the screen.
  const bs = BUILDING_SCALE + (1 - BUILDING_SCALE) * smoothstep(0, 0.32, p);
  const door = [
    ANCHOR[0] + (DOOR0[0] - ANCHOR[0]) * bs,
    ANCHOR[1] + (DOOR0[1] - ANCHOR[1]) * bs,
  ];

  // Light beam grows toward the door, then fades.
  const k = 1 + p * p * 9;
  const beamAlpha = 1 - smoothstep(0.3, 0.62, p);
  if (beamAlpha > 0 && imgs.beam) {
    ctx.save();
    ctx.globalAlpha = beamAlpha;
    ctx.translate(door[0] * FRAME_W, door[1] * FRAME_H);
    ctx.scale(k, k);
    ctx.translate(-door[0] * FRAME_W, -door[1] * FRAME_H);
    ctx.drawImage(imgs.beam, 0, 0, FRAME_W, FRAME_H);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(ANCHOR[0] * FRAME_W, ANCHOR[1] * FRAME_H);
  ctx.scale(bs, bs);
  ctx.translate(-ANCHOR[0] * FRAME_W, -ANCHOR[1] * FRAME_H);
  const shadow = imgs.shadows[f] || nearestFrame(imgs.shadows, f);
  if (shadow) {
    // Multiply only darkens, so the shadow vanishes naturally on the black ground.
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(shadow, 0, 0, FRAME_W, FRAME_H);
    ctx.globalCompositeOperation = "source-over";
  }
  const building =
    f === 0 && imgs.hero ? imgs.hero : imgs.buildings[f] || nearestFrame(imgs.buildings, f);
  if (building) ctx.drawImage(building, 0, 0, FRAME_W, FRAME_H);
  ctx.restore();

  // Foreground trees live in viewport space; they slide out right and fade as we push in.
  if (imgs.trees) {
    const ta = 1 - smoothstep(0.04, 0.3, p);
    if (ta > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const th = h * 1.04 * (1 + p * 1.6);
      const tw = (th * imgs.trees.width) / imgs.trees.height;
      const tx = w - tw * (mobile ? 0.55 : 0.74) + p * w * 0.9;
      const ty = h - th + 2;
      ctx.globalAlpha = ta;
      ctx.drawImage(imgs.trees, tx, ty, tw, th);
      ctx.globalAlpha = 1;
    }
  }

  const end = smoothstep(0.84, 1, p);
  if (end > 0) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = end;
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
}

/** Hero copy fades out over the first 12% of the push. */
export const heroCopyOpacity = (p) => 1 - smoothstep(0, 0.12, p);
