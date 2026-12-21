import Link from "next/link";
import Image from "next/image";
import { useId, useState, useSyncExternalStore } from "react";
import PaintedWall from "@/components/home/PaintedWall";
import TreeWind from "@/components/home/TreeWind";
import { CORRIDOR_DURATION_MS } from "@/lib/pushIn";

// Room artwork, positioned in Figma's coordinates on each 2358×1080 "Case" artboard
// (Portfolio Website › Section 1: Desktop 41 / 39 / 42). Layers keep Figma's stacking order.

export const ROOM_W = 2358;
export const ROOM_H = 1080;
const BASE = "/home/rooms";
const EASE_IN_OUT = "cubic-bezier(.65,0,.35,1)";
const EASE_OUT = "cubic-bezier(.2,.7,.2,1)";

// Same radial wall gradient on every room. `ext` carries it on that many artboard px above and
// below the artboard (for a box of ROOM_H + 2·ext placed ext px higher), so a phone that shows
// space above and below the room sees the same wall there.
export const roomBackground = (ext = 0) =>
  `url("data:image/svg+xml;utf8,<svg viewBox='0 ${-ext} 2358 ${1080 + 2 * ext}' xmlns='http://www.w3.org/2000/svg' preserveAspectRatio='none'><rect x='0' y='${-ext}' height='100%' width='100%' fill='url(%23grad)'/><defs>${WALL_GRADIENT}`;
const WALL_GRADIENT = `<radialGradient id='grad' gradientUnits='userSpaceOnUse' cx='0' cy='0' r='10' gradientTransform='matrix(93.68 -52.65 94.659 84.072 1205 590)'><stop stop-color='rgba(97,34,16,1)' offset='0.3974'/><stop stop-color='rgba(73,26,13,1)' offset='0.54805'/><stop stop-color='rgba(50,19,10,1)' offset='0.6987'/><stop stop-color='rgba(26,11,7,1)' offset='0.84935'/><stop stop-color='rgba(14,7,6,1)' offset='0.92467'/><stop stop-color='rgba(2,3,4,1)' offset='1'/></radialGradient></defs></svg>")`;
export const ROOM_BACKGROUND = roomBackground(0);

/** An absolutely placed box in artboard pixels. */
function Box({ x, y, w, h, className = "", style, children }) {
  return (
    <div
      className={`absolute ${className}`}
      style={{ left: x, top: y, width: w, height: h, ...style }}
    >
      {children}
    </div>
  );
}

/** Vector layer exported from Figma; drawn at its exact box. */
function Svg({ src, imgClassName = "", ...box }) {
  return (
    <Box {...box}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, no optimisation needed */}
      <img alt="" src={src} className={`absolute inset-0 block size-full max-w-none ${imgClassName}`} draggable={false} />
    </Box>
  );
}

/** Raster layer; next/image serves a resized WebP instead of the multi-MB PNG export. */
function Raster({ src, sizes = "600px", className = "", imgClassName = "object-cover", ...box }) {
  return (
    <Box {...box} className={className}>
      <Image alt="" src={src} fill sizes={sizes} className={`pointer-events-none ${imgClassName}`} />
    </Box>
  );
}

const LIGHT = { src: `${BASE}/light.svg`, x: 859, y: -11.78, w: 1548.5, h: 1094.28 };

/**
 * The light patch with the tree's shadow cut out of it, so the wall itself shows through
 * as the shadow. (Drawn as its own layer, the exported silhouette was cut square by its
 * Figma frame and its gradient didn't quite match the wall, so it read as pasted on.)
 */
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (cb) => {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
// The swaying tree is drawn by script, so reduced motion is checked here rather than in CSS.
function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => false);
}

// `here` is the room in view with its lights on. Only then is the swaying canvas mounted, so no
// tree animates behind the hero or in a room that has been walked away from.
function LightPatch({ tree, here }) {
  const reduced = useReducedMotion();
  const [swaying, setSwaying] = useState(false);
  const sway = here && !reduced;
  // Full layer minus the tree (layers listed top to bottom, each composited onto the one below).
  const at = `${tree.x - LIGHT.x}px ${tree.y - LIGHT.y}px`;
  return (
    <>
      <Svg
        {...LIGHT}
        className={LIGHT_CLASS}
        style={{
          maskImage: `linear-gradient(#000, #000), url(${tree.src})`,
          maskPosition: `0 0, ${at}`,
          maskSize: `100% 100%, ${tree.w}px ${tree.h}px`,
          maskRepeat: "no-repeat",
          maskComposite: "exclude, add",
          // Hidden while the canvas copy (with the swaying tree) is on screen, so the two
          // cut-outs never show through each other.
          visibility: sway && swaying ? "hidden" : undefined,
        }}
      />
      {sway ? (
        <TreeWind light={LIGHT} tree={tree} wind={tree.wind} className={LIGHT_CLASS} onReady={setSwaying} />
      ) : null}
    </>
  );
}

// The wall meets the floor at about y 871 (where the light patch bends from the wall onto the
// floor), so the painted wall stops there.
const WALL_H = 871;

// The painted brick wall over the whole room. Off: the light stays a clean, flat patch.
const PAINTED_WALL = true;

// The light patch's shape (light.svg), in its own px.
const LIGHT_PATH =
  "M54.6179 17.1504C-91.5091 142.863 89.8679 646.782 198.822 883.028L698.5 1094.28H1548.5L796.5 881.281C793.295 833.177 237.277 -139.99 54.6179 17.1504Z";

/**
 * The brick wall around the light, brought out of the dark by the sun's spill: a soft glow of
 * bricks round the patch's wall part, not on the floor. It lies under the light, so the light
 * covers it, but it shows through the tree's shadow (a hole cut in the light) and sways with it.
 * Nothing in its mask follows the light's shape: bricks are lighter than the dark wall on average,
 * so any extra under the patch would tint the shadow and trace the light's outline in it. Two
 * round glows instead, the second over the top of the patch where the trees hang, so the shadows
 * and the wall beside them carry the same texture. Same seed and grid as the painted layer, so the
 * bricks run on into the light.
 */
// Phones show the wall above the artboard too, where there is no painted layer (painting it taller
// would cost a lot of canvas memory), so there the painted layers fade in from the artboard's top.
const MOBILE_TOP_FADE = "linear-gradient(transparent, #000 180px)";

function WallBricks({ seed, mobile }) {
  if (!PAINTED_WALL) return null;
  const bricks = (
    <PaintedWall
      variant="bricks"
      width={ROOM_W}
      height={WALL_H}
      seed={seed}
      soften={{ path: LIGHT_PATH, x: LIGHT.x, y: LIGHT.y }}
      className={LIGHT_CLASS}
      style={{
        maskImage: [
          "radial-gradient(ellipse 820px 600px at 1240px 420px, rgba(0,0,0,0.44) 0%, rgba(0,0,0,0.24) 50%, transparent 100%)",
          "radial-gradient(ellipse 620px 440px at 1040px 110px, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.16) 55%, transparent 100%)",
        ].join(", "),
      }}
    />
  );
  // Nothing in this layer blends with what's under it, so a masked wrapper is safe here.
  return mobile ? (
    <div className="absolute left-0 top-0" style={{ width: ROOM_W, height: WALL_H, maskImage: MOBILE_TOP_FADE }}>
      {bricks}
    </div>
  ) : (
    bricks
  );
}

/**
 * One painted layer over the whole wall, dark wall and light patch alike, multiplied on (see
 * PaintedWall): it shows in the sun and all but vanishes in the dark, and lines up across the edge
 * of the light. It fades out just above the floor.
 */
function RoomWall({ seed, mobile }) {
  if (!PAINTED_WALL) return null;
  return (
    <div
      className={`absolute left-0 top-0 ${LIGHT_CLASS}`}
      style={{
        width: ROOM_W,
        height: WALL_H,
        mixBlendMode: "multiply",
        // The mask sits on the multiplied element itself: a masked wrapper would cut it off from
        // the wall it multiplies onto.
        maskImage: mobile
          ? "linear-gradient(transparent, #000 180px, #000 calc(100% - 24px), transparent)"
          : "linear-gradient(#000 calc(100% - 24px), transparent)",
      }}
    >
      <PaintedWall width={ROOM_W} height={WALL_H} seed={seed} />
    </div>
  );
}

/**
 * The product and its cast shadow, nudged sideways by `shift` artboard px. The corridor sets
 * it from the room's distance to the camera, so during a walk the product travels a little
 * further than the wall behind it and reads as standing in front of it.
 */
function Foreground({ shift = 0, here = true, shadow, href, children }) {
  // Sunlight is always on, so arrival is about focus instead: away from the camera the product
  // is slightly soft and lifted; as the walk lands it sharpens and settles onto its shadow.
  const walk = CORRIDOR_DURATION_MS / 1000;
  const settle = here
    ? { translate: "0 0", filter: "blur(0px)", transition: `translate 1s ${EASE_OUT} ${walk * 0.55}s, filter .9s ease ${walk * 0.45}s` }
    : { translate: "0 -12px", filter: "blur(3px)", transition: "translate .6s ease, filter .5s ease" };
  return (
    <div
      className="absolute inset-0 motion-reduce:!translate-none motion-reduce:!transition-none"
      style={{ translate: `${shift}px 0`, transition: `translate ${CORRIDOR_DURATION_MS}ms ${EASE_IN_OUT}` }}
    >
      <div
        className="absolute inset-0 motion-reduce:!transition-none"
        style={{ opacity: here ? 1 : 0.6, transition: here ? `opacity 1s ease ${walk * 0.55}s` : "opacity .6s ease" }}
      >
        {shadow}
      </div>
      <div
        className="absolute inset-0 motion-reduce:!translate-none motion-reduce:![filter:none] motion-reduce:!transition-none"
        style={settle}
      >
        {href ? (
          // The product opens its case too. Only the room in view's, and only the product's own
          // boxes: the anchor adds no box of its own. Keyboard and screen readers use the copy's
          // link instead. On a mouse or trackpad the cursor becomes CaseCursor's label.
          <Link
            href={href}
            tabIndex={-1}
            data-case-link=""
            draggable={false}
            className="contents cursor-pointer pointer-fine:cursor-none"
            style={{ pointerEvents: here ? undefined : "none" }}
          >
            {children}
          </Link>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

// Class hooks for the light-up sequence (see CaseCorridor).
const LIGHT_CLASS = "room-light";
const PRODUCT_CLASS = "room-product";

function StockNewsArt({ shift, here, lit = true, mobile = false, href }) {
  const dir = `${BASE}/stocknews`;
  return (
    <>
      <WallBricks seed={11} mobile={mobile} />
      <LightPatch here={here && lit} tree={{ src: `${dir}/tree.svg`, wind: { dir: 1, phase: 0 }, x: 859, y: -124, w: 406, h: 494 }} />
      <RoomWall seed={11} mobile={mobile} />
      <Foreground shift={shift} here={here} href={href} shadow={<Svg src={`${dir}/product-shadow.svg`} x={991} y={467.75} w={402} h={244.5} className={LIGHT_CLASS} />}>
        <Box x={1038} y={384} w={665.9} h={437} className={`overflow-clip ${PRODUCT_CLASS}`}>
          <Raster src={`${dir}/laptop.png`} x={38} y={34} w={534} h={325.61} sizes="1068px" />
          {/* Figma mirrors the phone horizontally and crops a wider render. */}
          <Box x={421.07} y={145.67} w={245.81} h={316.05} className="-scale-x-100 overflow-hidden">
            <Box x="-37.24%" y={0} w="181.25%" h="100%">
              <Image alt="" src={`${dir}/iphone.png`} fill sizes="900px" className="pointer-events-none" />
            </Box>
          </Box>
        </Box>
      </Foreground>
    </>
  );
}

const DS_SHADOW = "rounded-[3px] shadow-[0_2.4px_2.4px_rgba(0,0,0,0.25)]";
const DS_SHADOW_SMALL = "shadow-[0_1.35px_1.35px_rgba(0,0,0,0.25)]";

function DesignSystemArt({ shift, here, lit = true, mobile = false, href }) {
  const dir = `${BASE}/ds`;
  return (
    <>
      <WallBricks seed={23} mobile={mobile} />
      <LightPatch here={here && lit} tree={{ src: `${dir}/tree.svg`, wind: { dir: 1, phase: 2.1 }, x: 761, y: -183, w: 354, h: 494 }} />
      <RoomWall seed={23} mobile={mobile} />
      <Foreground shift={shift} here={here} href={href} shadow={<Svg src={`${dir}/product-shadow.svg`} x={938} y={437} w={515} h={301} className={LIGHT_CLASS} />}>
        <Box x={997} y={361} w={663} h={408.55} className={`overflow-clip ${PRODUCT_CLASS}`}>
          <Raster src={`${dir}/screen-1.png`} x={17.38} y={21.92} w={388.59} h={205.54} className={DS_SHADOW} imgClassName="object-cover rounded-[3px]" sizes="780px" />
          <Raster src={`${dir}/screen-2.png`} x={157.06} y={73.48} w={287.6} h={205.71} className={DS_SHADOW} imgClassName="object-cover rounded-[3px]" sizes="580px" />
          <Raster src={`${dir}/screen-3.png`} x={247.58} y={137.02} w={282.22} h={205.7} className={DS_SHADOW} imgClassName="object-cover rounded-[3px]" sizes="580px" />
          <Box x={401.64} y={185.92} w={243.98} h={209.81} className="overflow-clip">
            <Box x={85.42} y={0.28} w={154.62} h={204.58} className={DS_SHADOW_SMALL}>
              <div className="absolute inset-0 overflow-hidden">
                <Box x="-1.32%" y="-1.02%" w="102.64%" h="101.87%">
                  <Image alt="" src={`${dir}/typography.png`} fill sizes="320px" className="pointer-events-none" />
                </Box>
              </div>
            </Box>
            <Raster src={`${dir}/logo.png`} x={3.7} y={0.28} w={78.42} h={60.83} className={`${DS_SHADOW_SMALL} rounded-[3.4px]`} imgClassName="object-cover rounded-[3.4px]" sizes="160px" />
            <Box x={4.04} y={64.52} w={77.76} h={140.11} className={DS_SHADOW_SMALL}>
              <div className="absolute inset-0 overflow-hidden">
                <Box x="-2.64%" y="-1.26%" w="104.85%" h="102.52%">
                  <Image alt="" src={`${dir}/colors.png`} fill sizes="160px" className="pointer-events-none" />
                </Box>
              </div>
            </Box>
          </Box>
        </Box>
      </Foreground>
    </>
  );
}

function WonderaArt({ shift, here, lit = true, mobile = false, href }) {
  const dir = `${BASE}/wondera`;
  return (
    <>
      <WallBricks seed={37} mobile={mobile} />
      <LightPatch here={here && lit} tree={{ src: `${dir}/tree-mirrored.svg`, wind: { dir: -1, phase: 4.2 }, x: 799, y: -147, w: 484, h: 494 }} />
      <RoomWall seed={37} mobile={mobile} />
      <Foreground shift={shift} here={here} href={href} shadow={<Svg src={`${dir}/product-shadow.svg`} x={960.65} y={489.66} w={347.71} h={263.23} className={LIGHT_CLASS} />}>
        <Box x={942} y={307} w={705.95} h={539} className={`overflow-clip rounded-[23.85px] ${PRODUCT_CLASS}`}>
          <Box x={98.98} y={177.68} w={365.33} h={270.69}>
            <Raster src={`${dir}/phone1-shadow.png`} x={0} y={0} w={365.33} h={270.69} className="opacity-70" sizes="730px" />
            <Raster src={`${dir}/phone1-frame.png`} x={0} y={0} w={365.33} h={270.69} sizes="730px" />
            <Raster src={`${dir}/phone1-screen.png`} x={7.14} y={3.93} w={350.15} h={248.19} sizes="700px" />
          </Box>
          <Box x={243.27} y={91.82} w={419.91} h={426.74}>
            <Raster src={`${dir}/phone2-frame.png`} x={76.39} y={0.86} w={249.85} h={347.15} sizes="500px" />
            <Raster src={`${dir}/phone2-screen.png`} x={90.25} y={5.97} w={229.37} h={325.17} sizes="460px" />
          </Box>
        </Box>
      </Foreground>
    </>
  );
}

// The light's floor part (in light.svg's own px): its left edge runs from (198.8, 883) to
// (698.5, 1094.28), its right edge from (796.5, 881.28) to (1548.5, 1094.28), and it is cut
// square along the bottom, at the artboard's foot.
const FLOOR_Y = 1094.28;
const FLOOR_LEFT = { x: 698.5, dxdy: (698.5 - 198.822) / (1094.28 - 883.028) };
const FLOOR_RIGHT = { x: 1548.5, dxdy: (1548.5 - 796.5) / (1094.28 - 881.281) };
// How far below the cut the light runs on before it has faded out (artboard px).
const FLOOR_FADE = 320;
// The light.svg's own bottom rows come out a shade darker at the cut. The extension starts this
// far above the cut and blends in over it, so it covers them without a hard line of its own.
const FLOOR_BLEND = 14;

/**
 * Phones show the room whole, so the square cut at the foot of the light's floor part would sit
 * in the middle of the screen. This carries both of its edges on a little way and lets the light
 * fade out on the floor, the way a room's light ends in a corridor, instead of a hard line.
 * Placed in artboard px, like the room, and lit with it; it starts a little above the artboard's
 * foot, over the room, and blends in, so the two meet without a seam. `sideFade` darkens the
 * room's sides the same way the room's own overlay does (colour, width in px), so the overlap
 * matches mid-walk.
 */
export function FloorLightExtension({ sideFade }) {
  const cut = -LIGHT.y + ROOM_H; // the artboard's foot, in light px
  const y0 = cut - FLOOR_BLEND;
  const y1 = cut + FLOOR_FADE;
  const at = (edge, y) => edge.x + edge.dxdy * (y - FLOOR_Y);
  const points = [
    [at(FLOOR_LEFT, y0), y0],
    [at(FLOOR_RIGHT, y0), y0],
    [at(FLOOR_RIGHT, y1), y1],
    [at(FLOOR_LEFT, y1), y1],
  ]
    .map((p) => p.join(","))
    .join(" ");
  // Room x 0 and ROOM_W, in this svg's (light.svg's) px.
  const roomL = -LIGHT.x;
  const roomR = ROOM_W - LIGHT.x;
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={`absolute overflow-visible ${LIGHT_CLASS}`}
      style={{ left: LIGHT.x, top: LIGHT.y, width: 1, height: 1 }}
    >
      <defs>
        <linearGradient id={`${id}fade`} gradientUnits="userSpaceOnUse" x1="0" y1={y0} x2="0" y2={y1}>
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset={FLOOR_BLEND / (y1 - y0)} stopColor="#fff" />
          <stop offset={(FLOOR_BLEND + FLOOR_FADE * 0.45) / (y1 - y0)} stopColor="#fff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}mask`} maskUnits="userSpaceOnUse" x={roomL} y={y0 - 2} width={ROOM_W} height={y1 - y0 + 4}>
          <rect x={roomL} y={y0 - 2} width={ROOM_W} height={y1 - y0 + 4} fill={`url(#${id}fade)`} />
        </mask>
        {sideFade ? (
          <linearGradient id={`${id}sides`} gradientUnits="userSpaceOnUse" x1={roomL} y1="0" x2={roomR} y2="0">
            <stop offset="0" stopColor={sideFade.color} />
            <stop offset={sideFade.width / ROOM_W} stopColor={sideFade.color} stopOpacity="0" />
            <stop offset={1 - sideFade.width / ROOM_W} stopColor={sideFade.color} stopOpacity="0" />
            <stop offset="1" stopColor={sideFade.color} />
          </linearGradient>
        ) : null}
      </defs>
      <g mask={`url(#${id}mask)`}>
        <polygon points={points} fill="#FEF7E4" />
        {sideFade ? <polygon points={points} fill={`url(#${id}sides)`} /> : null}
      </g>
    </svg>
  );
}

export const ROOM_ART = {
  stocknews: StockNewsArt,
  "design-system": DesignSystemArt,
  wondera: WonderaArt,
};
