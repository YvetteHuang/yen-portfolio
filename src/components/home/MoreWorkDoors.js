"use client";

import Link from "next/link";
import { useState } from "react";
import { walkIntoLight } from "@/components/DoorwayLight";
import Footer from "@/components/Footer";
import MoreWorkCard from "@/components/MoreWorkCard";
import BrickWall from "@/components/home/BrickWall";
import { Foot } from "@/components/home/FootprintIcon";
import { dsFonts } from "@/lib/designSystem";

// Closing frame of the homepage corridor (Figma: Section 1 › "Desktop - 47 · doors v3 advised").
// Everything is placed in the frame's 1440×1024 coordinates. Figma's warm wall behind it is
// left out: it slid in as a separate red block that did not continue from the last room.
export const END_FRAME_W = 1440;
export const END_FRAME_H = 1024;

const DIR = "/home/rooms/doors";

// Figma's cards are MoreWorkCard at 0.8405 scale (281px wide vs 333px).
const CARD_SCALE = 0.8405;

// Boxes are the exported SVGs' own (already expanded for blur) bounds.
const DOORS = [
  {
    label: "Design",
    href: "/design",
    cx: 895,
    bloom: { src: `${DIR}/design-bloom.svg`, x: 764.5, y: 373.5, w: 265, h: 353 },
    opening: {
      src: `${DIR}/design-opening.svg`, x: 831, y: 455, w: 128.09, h: 211.4,
      // The exported arch, for the jamb and for clipping the light inside it.
      arch: "M0 211.4C0 72 6.1899 0 65.2999 0C124.41 0 128.09 72 128.09 211.4H0Z",
    },
    floorText: { src: `${DIR}/design-floor-text.png`, x: 840, y: 706, w: 109.33, h: 14.73 },
  },
  {
    label: "About me",
    href: "/about",
    cx: 1235.8,
    bloom: { src: `${DIR}/about-bloom.svg`, x: 1108.78, y: 394.5, w: 252.4, h: 332.4 },
    opening: {
      src: `${DIR}/about-opening.svg`, x: 1171.59, y: 455, w: 128.5, h: 211.4,
      arch: "M0 211.4C0 72 6.6 0 65.71 0C124.82 0 128.5 72 128.5 211.4H0Z",
    },
    floorText: { src: `${DIR}/about-floor-text.png`, x: 1157, y: 706, w: 164.94, h: 14.69 },
  },
];

function Layer({ src, x, y, w, h, className = "" }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static vector art at fixed design size
    <img
      alt=""
      src={src}
      draggable={false}
      className={`pointer-events-none absolute block max-w-none ${className}`}
      style={{ left: x, top: y, width: w, height: h }}
    />
  );
}

const STEP_EASE = "ease-[cubic-bezier(.2,.7,.2,1)]";
const EASE_OUT = "cubic-bezier(.2,.7,.2,1)";

/**
 * Arrival timing: the corridor walk takes 1.8s and `active` flips when it starts, so the
 * doors gather light over the second half of the walk and the cards follow once it lands.
 * Leaving drops everything back quickly and without delay.
 */
function arrive(active, { delay = 0, duration = 1.4, from }) {
  return {
    ...(active ? { opacity: 1, scale: "1" } : from),
    transition: active
      ? `opacity ${duration}s ease ${delay}s, scale ${duration}s ${EASE_OUT} ${delay}s, translate ${duration}s ${EASE_OUT} ${delay}s`
      : "opacity .4s ease, scale .4s ease, translate .4s ease",
  };
}

/**
 * Two footprints on the lit floor, walking into the doorway on hover: the near foot lands
 * first, then the far one, a little smaller for perspective.
 */
function DoorSteps({ cx }) {
  const steps = [
    { x: cx - 20, y: 738, w: 15, h: 27, rotate: -6, delay: "group-hover/door:delay-0 group-focus-within/door:delay-0", mirrored: false },
    { x: cx + 3, y: 672, w: 12, h: 21, rotate: 5, delay: "group-hover/door:delay-[260ms] group-focus-within/door:delay-[260ms]", mirrored: true },
  ];
  return steps.map((step, i) => (
    <div
      key={i}
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{ left: step.x, top: step.y, width: step.w, height: step.h, rotate: `${step.rotate}deg` }}
    >
      <Foot
        mirrored={step.mirrored}
        className={`size-full scale-125 text-[#3A2414]/0 transition-[color,scale] duration-300 ${STEP_EASE} ${step.delay} group-hover/door:scale-100 group-hover/door:text-[#3A2414]/70 group-focus-within/door:scale-100 group-focus-within/door:text-[#3A2414]/70 motion-reduce:transition-none`}
      />
    </div>
  ));
}

// Where the camera aims inside an opening (frame px): low in the straight part of the arch, so
// the doorway's light covers the whole screen by the end of the walk.
const OPENING_AIM_Y = 610;
// Walking through: slow to start, then quickening, until the doorway fills the screen. The
// light overlay takes over for the last stretch (DoorwayLight), then dims to the next page.
const PUSH_MS = 1300;
const PUSH_SCALE = 18;
const LIGHT_DELAY_MS = 1150;

/**
 * Plain clicks walk into the light instead of jumping straight to the page. Modified clicks
 * (new tab, etc.) keep the link's normal behaviour.
 */
function enterDoor(e, href, { delay = 0, onEnter } = {}) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  onEnter?.();
  walkIntoLight({ href, delay });
}

function Door({ door, onEnter, delay = LIGHT_DELAY_MS }) {
  const { opening } = door;
  const height = 340;
  return (
    <Link
      href={door.href}
      aria-label={door.label}
      onClick={(e) => enterDoor(e, door.href, { delay, onEnter })}
      className="absolute rounded-t-full outline-none focus-visible:ring-2 focus-visible:ring-[#FEF7E4]/60 focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
      // Hit area: the opening and the lit floor in front of it.
      style={{ left: opening.x - 40, top: opening.y, width: opening.w + 80, height }}
    >
      <span className="sr-only">{door.label}</span>
    </Link>
  );
}

// Where the wall meets the floor (frame px), just under the openings.
const FLOOR_Y = 666;
// The brick wall only needs to cover the doors' side of the frame; the cards sit on the left.
const BRICK_LEFT = 560;
// Brick course height (brick plus mortar), shared by the wall and the jambs: the hero's bricks
// read about this size next to a doorway (an arched window there is five or six courses tall).
const COURSE = 36;

/**
 * The doorway has depth, seen in perspective. The back edge of the opening is the same arch,
 * shrunk towards your eye (the vanishing point, left of and a little above both doors), so you
 * see the right-hand jamb and a sliver of the arch's underside. Where the jamb stands on the floor
 * its foot runs back towards that point, so it meets the floor at a slant; the floor between the
 * front and back edges is lit like the floor outside, so it reads as one floor, not a step.
 * The door further from you shows more of its jamb, the nearer one a steeper foot. The jamb is lit
 * by the room beyond: brightest at the back edge, falling off towards you.
 */
const EYE = { x: 720, y: 500 }; // frame px
const DEPTH_SCALE = 0.955; // back edge of the opening relative to the front
// Lines on the floor running out of a doorway towards you lean away from the vanishing point, and
// the further right of it they start, the more they lean: the About door's light leans more than
// the Design door's, and each light's right edge more than its left. Lean = px across per px down.
const LEAN_RUN = 1000;
const floorLean = (x) => (x - EYE.x) / LEAN_RUN;
// How fast the floor light widens on each side as it comes towards you (px across per px down,
// before the lean): the core as exported, the soft glow a touch wider.
const CORE_FAN = 0.666;
const SOFT_FAN = 0.75;

/** A door's name on the lit floor, in the same perspective as its light. */
function FloorLabel({ door }) {
  const { opening, floorText: t } = door;
  const centre = opening.x + opening.w / 2;
  const lean = floorLean(centre);
  return (
    <div
      className="absolute"
      style={{
        left: t.x + lean * (t.y + t.h / 2 - FLOOR_Y),
        top: t.y,
        width: t.w,
        height: t.h,
        // Same sense as the light: what runs towards you leans right as it comes closer.
        transform: `skewX(${(Math.atan(lean) * 180) / Math.PI}deg)`,
      }}
    >
      <Layer {...t} x={0} y={0} />
    </div>
  );
}

/**
 * The light on the floor: a sharp core inside a wide soft glow (the Figma export's gradients and
 * blurs), fanning out of the opening and leaning right. Both edges run straight out from the
 * opening's bottom corners, the right one from the foot of the jamb. The shapes start above the
 * floor and are cut off at the floor line, so the blur never rounds the corners or creeps up the
 * wall: only the floor is lit.
 */
function FloorLight({ opening }) {
  const id = `floor-${Math.round(opening.x)}`;
  const x0 = opening.x;
  const x1 = opening.x + opening.w;
  const shape = (fan, from, to) => {
    const left = (y) => x0 + (floorLean(x0) - fan) * (y - FLOOR_Y);
    const right = (y) => x1 + (floorLean(x1) + fan) * (y - FLOOR_Y);
    return `M${left(from)} ${from} L${right(from)} ${from} L${right(to)} ${to} L${left(to)} ${to} Z`;
  };
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 overflow-visible"
      width={END_FRAME_W}
      height={END_FRAME_H}
      viewBox={`0 0 ${END_FRAME_W} ${END_FRAME_H}`}
    >
      <defs>
        <clipPath id={`${id}-floor`}>
          <rect x="0" y={FLOOR_Y} width={END_FRAME_W} height={END_FRAME_H - FLOOR_Y} />
        </clipPath>
        <filter id={`${id}-soft-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="13" />
        </filter>
        <filter id={`${id}-core-blur`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
        <linearGradient id={`${id}-soft`} gradientUnits="userSpaceOnUse" x1="0" y1={FLOOR_Y} x2="0" y2={FLOOR_Y + 160}>
          <stop stopColor="#FEF7E4" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#FEF7E4" stopOpacity="0.18" />
          <stop offset="1" stopColor="#FEF7E4" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-core`} gradientUnits="userSpaceOnUse" x1="0" y1={FLOOR_Y} x2="0" y2={FLOOR_Y + 128}>
          <stop stopColor="#FEF7E3" />
          <stop offset="0.3" stopColor="#F6E9CB" stopOpacity="0.6" />
          <stop offset="0.62" stopColor="#E8D3AA" stopOpacity="0.16" />
          <stop offset="0.88" stopColor="#E8D3AA" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}-floor)`}>
        <path d={shape(SOFT_FAN, FLOOR_Y - 40, FLOOR_Y + 160)} fill={`url(#${id}-soft)`} filter={`url(#${id}-soft-blur)`} />
        <path d={shape(CORE_FAN, FLOOR_Y - 10, FLOOR_Y + 128)} fill={`url(#${id}-core)`} filter={`url(#${id}-core-blur)`} />
      </g>
    </svg>
  );
}

/** A point on the back edge, in the opening's own coordinates. */
function backPoint(opening, x, y) {
  const vx = EYE.x - opening.x;
  const vy = EYE.y - opening.y;
  return [vx + (x - vx) * DEPTH_SCALE, vy + (y - vy) * DEPTH_SCALE];
}

function Jamb({ opening }) {
  const { w, h } = opening;
  const id = `jamb-${Math.round(opening.x)}`;
  const [backRight] = backPoint(opening, w, h / 2);
  const [backFootX, backFootY] = backPoint(opening, w, h);
  const [backLeftX] = backPoint(opening, 0, h);
  // Brick courses on the jamb run from the front edge towards the eye, in step with the wall.
  const first = COURSE - (opening.y % COURSE);
  const courses = [];
  for (let y = first; y < h; y += COURSE) courses.push(y);
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute overflow-visible"
      style={{ left: opening.x, top: opening.y, width: w, height: h }}
      viewBox={`0 0 ${w} ${h}`}
    >
      <defs>
        {/* Across the jamb: lit at the back edge, darker at the front. */}
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={backRight - 2} y1="0" x2={w} y2="0">
          <stop offset="0" stopColor="#E2B98A" />
          <stop offset="0.45" stopColor="#B07A50" />
          <stop offset="1" stopColor="#7A4429" />
        </linearGradient>
        {/* Light bouncing up off the lit floor onto the foot of the jamb, kept faint so the
            foot still reads against the floor. */}
        <linearGradient id={`${id}-floor`} gradientUnits="userSpaceOnUse" x1="0" y1={h * 0.6} x2="0" y2={h}>
          <stop offset="0" stopColor="#F3DDB4" stopOpacity="0" />
          <stop offset="1" stopColor="#F3DDB4" stopOpacity="0.3" />
        </linearGradient>
        {/* The floor inside the doorway, the same light as the floor light where it leaves. */}
        <linearGradient id={`${id}-sill`} gradientUnits="userSpaceOnUse" x1="0" y1={backFootY - 2} x2="0" y2={h}>
          <stop offset="0" stopColor="#FEF7E4" />
          <stop offset="1" stopColor="#FCF2DC" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <path d={opening.arch} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <path d={opening.arch} fill={`url(#${id})`} />
        {courses.map((y) => {
          const [bx, by] = backPoint(opening, w, y);
          return <line key={y} x1={w + 2} y1={y} x2={bx} y2={by} stroke="#3A1C10" strokeOpacity="0.3" strokeWidth="1.6" />;
        })}
        <rect x="0" y={h * 0.6} width={w} height={h * 0.4} fill={`url(#${id}-floor)`} />
        {/* Floor under the doorway: its right side is the jamb's slanted foot. It starts a little
            under the room's light, so no seam of the jamb shows between them. */}
        <path
          d={`M${backLeftX - 1} ${backFootY - 2} H${backFootX} V${backFootY} L${w + 1} ${h + 1} H${backLeftX - 1} Z`}
          fill={`url(#${id}-sill)`}
        />
      </g>
    </svg>
  );
}

/** The room's light, seen through the back edge of the opening and clipped to the front arch. */
function OpeningLight({ opening, className }) {
  return (
    <div
      className="pointer-events-none absolute"
      style={{ left: opening.x, top: opening.y, width: opening.w, height: opening.h, clipPath: `path("${opening.arch}")` }}
    >
      <div
        className="absolute inset-0"
        style={{
          transformOrigin: `${EYE.x - opening.x}px ${EYE.y - opening.y}px`,
          transform: `scale(${DEPTH_SCALE})`,
        }}
      >
        <Layer {...opening} x={0} y={0} className={className} />
      </div>
    </div>
  );
}

/**
 * The wall the doors are cut into, so they don't float on black: a faint warm wash where the
 * doors light it, the floor plane a shade lighter than the wall, and a soft edge where they meet.
 * It all comes up with the doors' light.
 */
function Wall({ active }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{
        opacity: active ? 1 : 0,
        transition: active ? "opacity 1.2s cubic-bezier(.2,.7,.2,1) .95s" : "opacity .35s ease",
      }}
    >
      {/* Brick, the hero building's, showing only where the doors light the wall. */}
      <BrickWall
        seed={7}
        brick={126}
        course={COURSE}
        mortar={2.6}
        width={END_FRAME_W - BRICK_LEFT}
        height={FLOOR_Y}
        style={{
          left: BRICK_LEFT,
          top: 0,
          opacity: 0.62,
          maskImage: DOORS.map(
            (d) =>
              `radial-gradient(ellipse 230px 330px at ${d.cx - BRICK_LEFT}px 590px, #000 0%, rgba(0,0,0,0.55) 45%, transparent 100%)`,
          ).join(", "),
        }}
      />
      {/* Light from the two openings falling on the wall around them. */}
      <div
        className="absolute inset-0"
        style={{
          background: [
            "radial-gradient(ellipse 360px 300px at 895px 560px, rgba(120,52,28,0.30), rgba(70,28,16,0.12) 55%, transparent 100%)",
            "radial-gradient(ellipse 200px 300px at 1236px 560px, rgba(120,52,28,0.30), rgba(70,28,16,0.12) 55%, transparent 100%)",
            // Kept inside the frame's right edge, which can sit on screen when the frame is letterboxed.
            "radial-gradient(ellipse 420px 420px at 1010px 600px, rgba(60,22,12,0.35), transparent 100%)",
          ].join(", "),
        }}
      />
      {/* Floor: a touch lighter than the wall, fading towards you and to the sides. */}
      <div
        className="absolute"
        style={{
          left: 560,
          top: FLOOR_Y,
          width: 860,
          height: END_FRAME_H - FLOOR_Y,
          background: "radial-gradient(ellipse 50% 70% at 50% 0%, rgba(90,40,22,0.30), rgba(40,16,10,0.12) 60%, transparent 100%)",
        }}
      />
      {/* Where wall meets floor; it stops at the doorways, where the floor runs on inside. */}
      <div
        className="absolute"
        style={{
          left: 560,
          top: FLOOR_Y,
          width: 880,
          height: 1,
          background:
            "linear-gradient(90deg, transparent, rgba(254,226,190,0.10) 22%, rgba(254,226,190,0.16) 55%, rgba(254,226,190,0.06) 80%, transparent 95%)",
          maskImage: `linear-gradient(90deg, ${DOORS.flatMap(({ opening: o }) => [
            `#000 ${o.x - 560 - 2}px`,
            `transparent ${o.x - 560}px`,
            `transparent ${o.x + o.w - 560}px`,
            `#000 ${o.x + o.w - 560 + 2}px`,
          ]).join(", ")})`,
        }}
      />
    </div>
  );
}

/**
 * A room light switching on behind the doorway. Light doesn't travel visibly, so the opening,
 * the glow around it and the light on the floor all come up together: quickly, easing out,
 * the way a lamp reaches full brightness. Only opacity changes, so nothing grows or shrinks.
 */
function DoorArt({ door, active, delay, children }) {
  const light = {
    opacity: active ? 1 : 0,
    transition: active ? `opacity .7s cubic-bezier(.2,.7,.2,1) ${delay}s` : "opacity .35s ease",
  };
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0" style={light}>
        <FloorLight opening={door.opening} />
        <Layer
          {...door.bloom}
          className="transition-[filter] duration-500 group-hover/door:brightness-125 group-focus-within/door:brightness-125"
        />
        <Jamb opening={door.opening} />
        <OpeningLight
          opening={door.opening}
          className="transition-[filter] duration-500 group-hover/door:brightness-110 group-focus-within/door:brightness-110"
        />
      </div>
      <div className="absolute inset-0" style={arrive(active, { delay: delay + 0.5, duration: 0.6, from: { opacity: 0 } })}>
        {/* The label lies on the floor: it moves with the light so it stays centred, and its
            letters lean with the light's middle. */}
        <FloorLabel door={door} />
      </div>
      {children}
    </div>
  );
}

/** The closing frame at design size; the corridor scales it with the rooms. */
export function MoreWorkDoorsFrame({ projects, active }) {
  // The door being walked through: the camera pushes into it and everything else falls away.
  const [entering, setEntering] = useState(null);
  const target = DOORS.find((d) => d.label === entering);
  const away = entering ? { opacity: 0, transition: "opacity .5s ease" } : null;
  return (
    <section
      aria-label="More work"
      inert={!active}
      className="absolute left-0 top-0"
      style={{ width: END_FRAME_W, height: END_FRAME_H }}
    >
      <div
        className="absolute inset-0 motion-reduce:!transform-none"
        style={{
          transformOrigin: target ? `${target.cx}px ${OPENING_AIM_Y}px` : undefined,
          transform: target ? `scale(${PUSH_SCALE})` : undefined,
          transition: `transform ${PUSH_MS}ms cubic-bezier(.6,0,.85,.4)`,
        }}
      >
      <Wall active={active} />
      <div className="absolute inset-0" style={away ?? undefined}>
      <h2
        className={`${dsFonts.display.className} absolute m-0 text-[30.26px] font-semibold leading-[normal] text-white`}
        style={{ left: 74, top: 102, ...arrive(active, { delay: 1.0, duration: 0.8, from: { opacity: 0, translate: "0 10px" } }), translate: active ? "0 0" : "0 10px" }}
      >
        More Work
      </h2>

      <div
        className="absolute origin-top-left"
        style={{ left: 74, top: 151, transform: `scale(${CARD_SCALE})` }}
      >
        <ul className="m-0 grid list-none grid-cols-2 gap-x-[51.2px] gap-y-[33.3px] p-0">
          {projects.map((project, i) => (
            // One after another, in reading order, once the walk has landed.
            <li
              key={project.title}
              style={{
                ...arrive(active, { delay: 1.15 + i * 0.12, duration: 0.8, from: { opacity: 0 } }),
                translate: active ? "0 0" : "0 16px",
              }}
            >
              <MoreWorkCard {...project} surfaceClassName="bg-white/20" />
            </li>
          ))}
        </ul>
      </div>

      <div
        className="absolute flex items-center justify-center"
        style={{ left: 721, bottom: 0, width: 719, height: 198, ...arrive(active, { delay: 1.6, duration: 0.8, from: { opacity: 0 } }) }}
      >
        <Footer embedded />
      </div>
      </div>

      {DOORS.map((door, i) => (
        // Hovering or focusing the link (inside this wrapper) lights the door and walks the steps.
        <div key={door.label} className="group/door" style={entering && entering !== door.label ? away : undefined}>
          <DoorArt door={door} active={active} delay={0.95 + i * 0.25}>
            <DoorSteps cx={door.cx} />
          </DoorArt>
          <Door door={door} onEnter={() => setEntering(door.label)} />
        </div>
      ))}
      </div>
    </section>
  );
}

// Phones: the desktop doors themselves (wall, bricks, jambs, floor light, floor names and the
// footsteps), cut out of the desktop frame and scaled down to end the strip.
const MOBILE_DOORS_CROP = { x: 740, y: 330, w: 650, h: 520 }; // frame px
const MOBILE_DOORS_SCALE = 0.56;
// Every side fades out, so the cut-out has no edge against the dark page.
const MOBILE_DOORS_MASK = {
  maskImage:
    "linear-gradient(90deg, transparent, #000 8%, #000 93%, transparent), linear-gradient(transparent, #000 16%, #000 82%, transparent)",
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
};
// Walking through on a phone: a shorter push inside the cut-out, then the same light.
const MOBILE_PUSH_MS = 900;
const MOBILE_PUSH_SCALE = 3.2;
const MOBILE_LIGHT_DELAY_MS = 650;

function MobileDoors({ active }) {
  const [entering, setEntering] = useState(null);
  const target = DOORS.find((d) => d.label === entering);
  const { x, y, w, h } = MOBILE_DOORS_CROP;
  const k = MOBILE_DOORS_SCALE;
  return (
    <div
      className="relative overflow-hidden"
      style={{
        width: w * k,
        height: h * k,
        ...MOBILE_DOORS_MASK,
      }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: END_FRAME_W, height: END_FRAME_H, transform: `scale(${k}) translate(${-x}px, ${-y}px)` }}
      >
        <div
          className="absolute inset-0 motion-reduce:!transform-none"
          style={{
            transformOrigin: target ? `${target.cx}px ${OPENING_AIM_Y}px` : undefined,
            transform: target ? `scale(${MOBILE_PUSH_SCALE})` : undefined,
            transition: `transform ${MOBILE_PUSH_MS}ms cubic-bezier(.6,0,.85,.4)`,
          }}
        >
          <Wall active={active} />
          {DOORS.map((door, i) => (
            <div key={door.label} className="group/door">
              <DoorArt door={door} active={active} delay={0.6 + i * 0.25}>
                <DoorSteps cx={door.cx} />
              </DoorArt>
              <Door door={door} delay={MOBILE_LIGHT_DELAY_MS} onEnter={() => setEntering(door.label)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * The closing stop on phones: one sideways strip (the cards, then the two doors at its end) that
 * scrolls freely, unlike the rooms' one-screen steps, so it reads as a lighter list after the
 * cases. The footer stays put underneath. Swiping right with the strip at its start walks back
 * to the last room (see HeroPushIn). `shown` keeps it visible while it slides in with the rooms;
 * `active` is whether it is the stop in view.
 */
export function MoreWorkDoorsMobile({ projects, active, shown = active }) {
  return (
    // Fits the screen when it can; on a shorter screen it scrolls up and down instead of cutting
    // off the footer.
    <section
      aria-label="More work"
      inert={!active}
      data-end-page
      className={`absolute inset-0 overflow-y-auto overscroll-y-contain bg-[#030409] transition-opacity duration-500 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
        shown ? "opacity-100" : "opacity-0"
      } ${active ? "" : "pointer-events-none"}`}
    >
      <div className="flex min-h-full flex-col pb-[calc(20px+env(safe-area-inset-bottom,0px))] pt-[calc(6rem+env(safe-area-inset-top,0px))]">
      {/* Same type scale and left edge as the case rooms before it: the section title matches
          their titles, the cards sit a step below. */}
      <h2 className={`${dsFonts.display.className} m-0 px-10 text-[2rem] font-bold leading-[1.15] text-white`}>
        More Work
      </h2>
      <div className="flex flex-1 items-center">
        <ul
          data-end-scroll
          className="m-0 flex list-none items-stretch gap-4 overflow-x-auto overscroll-x-contain px-10 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {projects.map((project) => (
            <li key={project.title} className="flex shrink-0">
              {/* The desktop cards' size (0.84 of the base card), in clear glass: no white fill,
                  just the lit edge and a faint sheen, so the dark room shows through. */}
              <MoreWorkCard
                {...project}
                widthClassName="w-[17.5rem]"
                surfaceClassName="bg-[linear-gradient(135deg,rgba(255,255,255,0.09)_0%,rgba(255,255,255,0.02)_38%,rgba(255,255,255,0)_60%,rgba(255,255,255,0.04)_100%)]"
                mediaHeightClassName="h-[clamp(9rem,24svh,14.125rem)]"
                bodyClassName="gap-3 px-4 pb-5 pt-4"
                tagSize="sm"
                className="h-full"
                titleClassName="text-2xl leading-[1.15]"
                descriptionClassName="text-[0.9375rem] leading-[1.4]"
              />
            </li>
          ))}
          <li className="shrink-0 self-center pl-2">
            <MobileDoors active={active} />
          </li>
        </ul>
      </div>

      <Footer embedded />
      </div>
    </section>
  );
}
