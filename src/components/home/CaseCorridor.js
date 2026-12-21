"use client";

import Link from "next/link";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import Tag from "@/components/Tag";
import FootprintIcon from "@/components/home/FootprintIcon";
import StepButton from "@/components/home/StepButton";
import {
  END_FRAME_H,
  END_FRAME_W,
  MoreWorkDoorsFrame,
  MoreWorkDoorsMobile,
} from "@/components/home/MoreWorkDoors";
import {
  FloorLightExtension,
  ROOM_ART,
  ROOM_BACKGROUND,
  ROOM_H,
  ROOM_W,
  roomBackground,
} from "@/components/home/RoomArt";
import { dsFonts } from "@/lib/designSystem";
import { CORRIDOR_DURATION_MS, MOBILE_MAX_WIDTH } from "@/lib/pushIn";

// Figma frames are 1440×1024. A settled room sits at x = -761 on that frame, and the
// next room waits one stride to the right (2358 artboard + 65px of dark gap).
const FRAME_W = 1440;
const FRAME_H = 1024;
const ROOM_X = -761;
export const ROOM_STRIDE = 2423;
// The widest stretch of a room (in frame px, centred on the frame) a wide window may show. The
// room's right side fades into the corridor's dark by x = 1597, so this stays dark past there.
const MAX_VIEW_W = 2100;
const COPY_X = 965;
const COPY_Y = 436;
// Phones (Figma "iPhone 17 - 2"): the whole room is drawn small, so the light, its tree and the
// product keep their desktop relationship, with the copy underneath. The screen spans this many
// artboard px across, starting at this artboard x, with the artboard's top this far down.
const MOBILE_VIEW_W = 804;
const MOBILE_LEFT_X = 878;
const MOBILE_ROOM_TOP = 0.19;
// The lowest product edge on any artboard (StockNews), kept above the copy.
const MOBILE_PRODUCT_BOTTOM = 821;
// How far the wall gradient carries on above and below the artboard, in artboard px.
const MOBILE_WALL_EXT = 1400;
// Phones: the copy's gap above the bottom edge (plus the safe area), and the side margins.
const MOBILE_COPY_BOTTOM = 48;
// Same left edge as the hero copy, so the text doesn't jump sideways stepping in.
const MOBILE_COPY_LEFT = 40;
const MOBILE_SIDE = 24;
// Extra sideways travel of each product per room of distance (about 11% of a stride), so the
// products move a little faster than the walls during a walk and settle in place on arrival.
const PARALLAX = 260;
// The corridor's own dark (the gap between rooms, behind the closing frame), and how far into
// each room's sides it fades in.
const CORRIDOR_DARK = "#020304";
const EDGE_FADE = 260;

const EASE_IN_OUT = "cubic-bezier(.65,0,.35,1)";
const EASE_OUT = "cubic-bezier(.2,.7,.2,1)";

function useStageFit(ref, copyRef) {
  const [fit, setFit] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const copyEl = copyRef.current;
    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const mobile = w <= MOBILE_MAX_WIDTH;
      // Fit the room's height, so a wide, short window shows the whole room and more of the
      // wall to the sides (the artboard is far wider than the frame), rather than zooming in
      // and cutting off the top and bottom. Only past MAX_VIEW_W of frame width does it start
      // to fill the width instead. Narrow windows are height-fitted either way.
      let s, ox, oy;
      let copyH = 0;
      if (mobile) {
        s = w / MOBILE_VIEW_W;
        ox = -(ROOM_X + MOBILE_LEFT_X) * s;
        // The room sits MOBILE_ROOM_TOP down, or higher if the copy needs the room's lower part.
        copyH = copyEl?.offsetHeight ?? 0;
        const copyTop = h - MOBILE_COPY_BOTTOM - copyH - 20;
        oy = Math.min(h * MOBILE_ROOM_TOP, copyTop - MOBILE_PRODUCT_BOTTOM * s);
      } else {
        s = Math.max(h / FRAME_H, w / MAX_VIEW_W);
        ox = (w - FRAME_W * s) / 2;
        oy = (h - FRAME_H * s) / 2;
      }
      // The closing frame is contained rather than cropped, so its title and footer stay on screen.
      const es = Math.min(w / END_FRAME_W, h / END_FRAME_H);
      setFit({ s, ox, oy, mobile, w, h, copyH, es, eox: (w - END_FRAME_W * es) / 2, eoy: (h - END_FRAME_H * es) / 2 });
    };
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (copyEl) ro.observe(copyEl);
    update();
    return () => ro.disconnect();
  }, [ref, copyRef]);
  return fit;
}

// The wall above and below a room on phones, with the same dark fade into its sides as the room.
const MOBILE_WALL_BACKGROUND = [
  `linear-gradient(90deg, ${CORRIDOR_DARK}, transparent ${EDGE_FADE}px, transparent calc(100% - ${EDGE_FADE}px), ${CORRIDOR_DARK})`,
  roomBackground(MOBILE_WALL_EXT),
].join(", ");

/**
 * Phones: where you are among the cases, and that they go on sideways. One dot per case (the
 * current one drawn long), then a small ring for More Work, kept a step quieter than the cases.
 * Hidden on the closing page, whose footer takes the bottom of the screen.
 */
/**
 * On a mouse or trackpad, hovering a room's product (data-case-link, see RoomArt) swaps the
 * cursor for a "View case study" label that follows the pointer. Moved with transforms only, at
 * most once a frame. A wheel or key walk hides it until the pointer moves again, since the
 * product under it changes.
 */
function CaseCursor({ rootRef }) {
  const ref = useRef(null);
  useEffect(() => {
    const root = rootRef.current;
    const el = ref.current;
    if (!root || !el || !window.matchMedia("(pointer: fine)").matches) return;
    let x = 0;
    let y = 0;
    let raf = 0;
    const show = (on) => {
      el.dataset.on = on ? "1" : "";
    };
    const place = () => {
      raf = 0;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    const onMove = (e) => {
      x = e.clientX;
      y = e.clientY;
      show(e.target instanceof Element && e.target.closest("[data-case-link]") !== null);
      if (!raf) raf = requestAnimationFrame(place);
    };
    const hide = () => show(false);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", hide);
    window.addEventListener("wheel", hide, { passive: true });
    window.addEventListener("keydown", hide);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", hide);
      window.removeEventListener("wheel", hide);
      window.removeEventListener("keydown", hide);
    };
  }, [rootRef]);
  return (
    <div ref={ref} aria-hidden="true" data-on="" className="group/cursor pointer-events-none fixed left-0 top-0 z-30">
      <span className="flex -translate-x-1/2 -translate-y-1/2 scale-90 items-center gap-2.5 whitespace-nowrap rounded-full border border-white/25 bg-[#07080B]/80 px-[18px] py-2.5 text-sm font-medium text-white opacity-0 transition-[opacity,scale] duration-200 ease-out group-data-[on=1]/cursor:scale-100 group-data-[on=1]/cursor:opacity-100 motion-reduce:transition-none">
        View case study
        <FootprintIcon />
      </span>
    </div>
  );
}

function ProgressDots({ count, index, visible }) {
  return (
    <div
      role="img"
      aria-label={index < count ? `Case ${index + 1} of ${count}` : "More work"}
      className="pointer-events-none absolute inset-x-0 flex items-center justify-center gap-2 transition-opacity duration-500 motion-reduce:duration-200"
      style={{ bottom: "calc(22px + env(safe-area-inset-bottom, 0px))", opacity: visible ? 1 : 0 }}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="block h-1.5 rounded-full bg-white transition-[width,opacity] duration-500 ease-out motion-reduce:transition-none"
          style={{ width: i === index ? 20 : 6, opacity: i === index ? 0.95 : 0.4 }}
        />
      ))}
      <span className="block size-[5px] rounded-full border border-white/40" />
    </div>
  );
}

function RoomCopy({ room, visible, lit, delayIn, mobile }) {
  const shown = visible && lit;
  return (
    <div
      aria-hidden={!shown}
      className="col-start-1 row-start-1 flex flex-col gap-4 text-white motion-reduce:!transition-opacity motion-reduce:!delay-0 motion-reduce:!duration-200"
      style={{
        opacity: shown ? 1 : 0,
        filter: shown ? "blur(0px)" : "blur(10px)",
        translate: shown ? "0 0" : "0 8px",
        // Incoming copy waits for its room; outgoing copy blurs away at once.
        transition: shown
          ? `opacity .7s ease ${delayIn}s, filter .9s ${EASE_OUT} ${delayIn}s, translate .9s ${EASE_OUT} ${delayIn}s`
          : "opacity .45s ease, filter .45s ease, translate .45s ease",
        pointerEvents: shown ? "auto" : "none",
      }}
    >
      {/* Phones: a little more room under the title, and a two-line title is balanced
          ("Building / Design System") and kept within the screen. */}
      <div className={`flex flex-col ${mobile ? "gap-2.5" : (room.titleGap ?? "")}`}>
        <h2
          className={`${dsFonts.display.className} m-0 font-bold ${
            mobile
              ? "max-w-full text-balance text-[2rem] leading-[1.15]"
              : "w-max max-w-[22rem] text-5xl leading-[1.25]"
          }`}
        >
          <Link
            href={room.href}
            tabIndex={shown ? 0 : -1}
            className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[#FEF7E4]/70"
          >
            {room.title}
          </Link>
        </h2>
        <ul className="m-0 flex list-none gap-2 p-0">
          {room.tags.map((tag) => (
            <li key={tag}>
              <Tag>{tag}</Tag>
            </li>
          ))}
        </ul>
      </div>
      {/* Phones: body-size copy with the metric as a bold line of text (Figma "iPhone 17 - 2"). */}
      <div
        className={`${dsFonts.body.className} ${mobile ? "flex flex-col gap-2 text-[0.9375rem] leading-[1.4]" : "text-sm leading-[normal]"}`}
      >
        <p className="m-0">{room.summary}</p>
        {room.metric ? (
          <p className="m-0">
            <span
              className={
                mobile
                  ? "font-semibold"
                  : `${dsFonts.display.className} text-4xl font-semibold leading-[normal]`
              }
            >
              {room.metric}
            </span>{" "}
            {room.metricLabel}
          </p>
        ) : null}
      </div>
      <StepButton href={room.href} tabIndex={shown ? 0 : -1} className="mt-2">
        {room.cta ?? "View case study"}
      </StepButton>
    </div>
  );
}

/**
 * The rooms behind the doorway, laid out left to right, then the closing "More Work + doors"
 * frame. `index` picks the stop in view (rooms.length = the closing frame); changing it walks
 * the camera sideways. `lit` turns the lights on (end of the push-in).
 */
export default function CaseCorridor({ rooms, moreWork = [], index, lit }) {
  const endIndex = rooms.length;
  const atEnd = index === endIndex;
  const rootRef = useRef(null);
  const copyRef = useRef(null);
  const fit = useStageFit(rootRef, copyRef);
  const state = lit ? "on" : "off";

  // Copy fades in once the lights are up (0.6s) or once the walk has nearly arrived.
  const [prev, setPrev] = useState({ index, lit });
  const [delayIn, setDelayIn] = useState(0.6);
  // A room picked while the lights come on (back from a case, or the skip link) is jumped to,
  // not walked to: nothing was on screen to walk from.
  const [instant, setInstant] = useState(false);
  if (prev.index !== index || prev.lit !== lit) {
    setDelayIn(prev.index !== index ? (CORRIDOR_DURATION_MS / 1000) * 0.6 : 0.6);
    setInstant(prev.index !== index && lit && !prev.lit);
    setPrev({ index, lit });
  }
  useEffect(() => {
    if (!instant) return;
    // Back to walking once the jump has been drawn.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => setInstant(false));
    });
    return () => cancelAnimationFrame(raf);
  }, [instant]);
  const slide = instant ? "none" : `transform ${CORRIDOR_DURATION_MS}ms ${EASE_IN_OUT}`;

  const copyStyle = !fit
    ? { visibility: "hidden" }
    : fit.mobile
      ? {
          left: MOBILE_COPY_LEFT,
          right: MOBILE_SIDE,
          // One column no wider than the box, so no line of copy can push past the screen's edge.
          gridTemplateColumns: "minmax(0, 1fr)",
          bottom: `calc(${MOBILE_COPY_BOTTOM}px + env(safe-area-inset-bottom, 0px))`,
        }
      : {
          left: fit.ox + COPY_X * fit.s,
          top: fit.oy + COPY_Y * fit.s,
          width: 329,
          transform: `scale(${fit.s})`,
          transformOrigin: "0 0",
        };

  return (
    <div
      ref={rootRef}
      data-state={state}
      inert={!lit}
      aria-hidden={!lit}
      className="case-corridor group/room absolute inset-0 z-[5] overflow-hidden bg-[#020304] opacity-0 transition-opacity duration-500 ease-out data-[state=on]:opacity-100 data-[state=off]:pointer-events-none motion-reduce:duration-200"
    >
      {fit ? (
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            width: FRAME_W,
            height: FRAME_H,
            transform: `translate(${fit.ox}px, ${fit.oy}px) scale(${fit.s})`,
          }}
        >
          <div
            className="absolute left-0 top-0 h-full motion-reduce:!transition-none"
            style={{
              transform: `translateX(${-index * ROOM_STRIDE}px)`,
              transition: slide,
            }}
          >
            {rooms.map((room, i) => {
              const Art = ROOM_ART[room.id];
              const left = ROOM_X + i * ROOM_STRIDE + (room.artOffsetX ?? 0);
              return (
                <Fragment key={room.id}>
                {fit.mobile ? (
                  // Phones show space above and below the room: the same wall carries on there.
                  <div
                    aria-hidden="true"
                    className="absolute"
                    style={{
                      left,
                      top: -MOBILE_WALL_EXT,
                      width: ROOM_W,
                      height: ROOM_H + 2 * MOBILE_WALL_EXT,
                      background: MOBILE_WALL_BACKGROUND,
                      backgroundSize: "100% 100%",
                    }}
                  />
                ) : null}
                <div
                  aria-hidden="true"
                  className="absolute top-0 overflow-clip"
                  style={{
                    left,
                    width: ROOM_W,
                    height: ROOM_H,
                    backgroundImage: ROOM_BACKGROUND,
                  }}
                >
                  <Art shift={(i - index) * PARALLAX} here={i === index} lit={lit} mobile={fit.mobile} href={room.href} />
                  {/* The wall's gradient is still brown at the artboard's edges; fade them into the
                      corridor's dark so a walk to the next room or the closing frame has no hard
                      step. Settled, these edges are off screen. */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{ background: `linear-gradient(90deg, ${CORRIDOR_DARK}, transparent ${EDGE_FADE}px, transparent calc(100% - ${EDGE_FADE}px), ${CORRIDOR_DARK})` }}
                  />
                </div>
                {fit.mobile ? (
                  // The light's floor, carried on a little below the room and faded out (see
                  // FloorLightExtension). Over the room, so it covers the room's soft bottom edge
                  // instead of meeting it. Kept to its own room, and darkened at the room's sides
                  // exactly like the room, so the two match where they overlap mid-walk.
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 overflow-clip"
                    style={{ left, width: ROOM_W, height: ROOM_H + MOBILE_WALL_EXT }}
                  >
                    <FloorLightExtension sideFade={{ color: CORRIDOR_DARK, width: EDGE_FADE }} />
                  </div>
                ) : null}
                </Fragment>
              );
            })}
          </div>
        </div>
      ) : null}

      {fit && !fit.mobile ? (
        // Slides with the rooms: one stride (in room scale) to the right per stop still to go.
        <div
          className="absolute inset-0 motion-reduce:!transition-none"
          style={{
            transform: `translateX(${(endIndex - index) * ROOM_STRIDE * fit.s}px)`,
            transition: slide,
          }}
        >
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{ transform: `translate(${fit.eox}px, ${fit.eoy}px) scale(${fit.es})` }}
          >
            <MoreWorkDoorsFrame projects={moreWork} active={atEnd && lit} />
          </div>
        </div>
      ) : null}

      {fit?.mobile ? (
        // Slides in with the rooms, like the desktop closing frame.
        <div
          className="absolute inset-0 motion-reduce:!transition-none"
          style={{
            transform: `translateX(${(endIndex - index) * ROOM_STRIDE * fit.s}px)`,
            transition: slide,
          }}
        >
          <MoreWorkDoorsMobile projects={moreWork} active={atEnd && lit} shown={lit} />
        </div>
      ) : null}

      {fit?.mobile ? (
        // The light's floor reaches under the copy: shade it in the wall's own dark brown. It fades
        // out (rather than going at once) on the way to the closing page, under the leaving copy.
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 transition-opacity duration-700 motion-reduce:duration-200"
          style={{
            height: fit.copyH + MOBILE_COPY_BOTTOM + 80,
            background: "linear-gradient(to top, rgba(20,8,6,.92) 0%, rgba(20,8,6,.75) 55%, transparent 100%)",
            opacity: atEnd ? 0 : 1,
            transitionDelay: atEnd ? `${(CORRIDOR_DURATION_MS / 1000) * 0.5}s` : "0s",
          }}
        />
      ) : null}

      {fit?.mobile ? <ProgressDots count={rooms.length} index={index} visible={lit && !atEnd} /> : null}
      {fit && !fit.mobile ? <CaseCursor rootRef={rootRef} /> : null}

      {/* Hidden copy must not block the closing frame underneath; shown copy re-enables itself. */}
      <div ref={copyRef} className="pointer-events-none absolute grid" style={copyStyle}>
        {rooms.map((room, i) => (
          <RoomCopy key={room.id} room={room} visible={i === index} lit={lit} delayIn={delayIn} mobile={!!fit?.mobile} />
        ))}
      </div>
    </div>
  );
}
