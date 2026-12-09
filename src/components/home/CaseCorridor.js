"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import Tag from "@/components/Tag";
import StepButton from "@/components/home/StepButton";
import {
  END_FRAME_H,
  END_FRAME_W,
  MoreWorkDoorsFrame,
  MoreWorkDoorsMobile,
} from "@/components/home/MoreWorkDoors";
import { ROOM_ART, ROOM_BACKGROUND, ROOM_H, ROOM_W } from "@/components/home/RoomArt";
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
// On phones the crop centres on the product instead of the frame.
const MOBILE_FOCUS_X = 607;
// Extra sideways travel of each product per room of distance (about 11% of a stride), so the
// products move a little faster than the walls during a walk and settle in place on arrival.
const PARALLAX = 260;
// The corridor's own dark (the gap between rooms, behind the closing frame), and how far into
// each room's sides it fades in.
const CORRIDOR_DARK = "#020304";
const EDGE_FADE = 260;

const EASE_IN_OUT = "cubic-bezier(.65,0,.35,1)";
const EASE_OUT = "cubic-bezier(.2,.7,.2,1)";

function useStageFit(ref) {
  const [fit, setFit] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const mobile = w <= MOBILE_MAX_WIDTH;
      // Fit the room's height, so a wide, short window shows the whole room and more of the
      // wall to the sides (the artboard is far wider than the frame), rather than zooming in
      // and cutting off the top and bottom. Only past MAX_VIEW_W of frame width does it start
      // to fill the width instead. Narrow windows are height-fitted either way.
      const s = mobile ? Math.max(w / FRAME_W, h / FRAME_H) : Math.max(h / FRAME_H, w / MAX_VIEW_W);
      const ox = mobile
        ? Math.min(0, Math.max(w - FRAME_W * s, w / 2 - MOBILE_FOCUS_X * s))
        : (w - FRAME_W * s) / 2;
      const oy = (h - FRAME_H * s) / 2;
      // The closing frame is contained rather than cropped, so its title and footer stay on screen.
      const es = Math.min(w / END_FRAME_W, h / END_FRAME_H);
      setFit({ s, ox, oy, mobile, w, h, es, eox: (w - END_FRAME_W * es) / 2, eoy: (h - END_FRAME_H * es) / 2 });
    };
    const ro = new ResizeObserver(update);
    ro.observe(el);
    update();
    return () => ro.disconnect();
  }, [ref]);
  return fit;
}

function RoomCopy({ room, visible, lit, delayIn }) {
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
      <div className={`flex flex-col ${room.titleGap ?? ""}`}>
        <h2 className={`${dsFonts.display.className} m-0 w-max max-w-[22rem] text-5xl font-bold leading-[1.25]`}>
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
      <div className={`${dsFonts.body.className} text-sm leading-[normal]`}>
        <p className="m-0">{room.summary}</p>
        {room.metric ? (
          <p className="m-0">
            <span className={`${dsFonts.display.className} text-4xl font-semibold leading-[normal]`}>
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
  const fit = useStageFit(rootRef);
  const state = lit ? "on" : "off";

  // Copy fades in once the lights are up (0.6s) or once the walk has nearly arrived.
  const [prev, setPrev] = useState({ index, lit });
  const [delayIn, setDelayIn] = useState(0.6);
  if (prev.index !== index || prev.lit !== lit) {
    setDelayIn(prev.index !== index ? (CORRIDOR_DURATION_MS / 1000) * 0.6 : 0.6);
    setPrev({ index, lit });
  }

  const copyStyle = !fit
    ? { visibility: "hidden" }
    : fit.mobile
      ? { left: 24, right: 24, bottom: "calc(40px + env(safe-area-inset-bottom, 0px))" }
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
              transition: `transform ${CORRIDOR_DURATION_MS}ms ${EASE_IN_OUT}`,
            }}
          >
            {rooms.map((room, i) => {
              const Art = ROOM_ART[room.id];
              return (
                <div
                  key={room.id}
                  aria-hidden="true"
                  className="absolute top-0 overflow-clip"
                  style={{
                    left: ROOM_X + i * ROOM_STRIDE + (room.artOffsetX ?? 0),
                    width: ROOM_W,
                    height: ROOM_H,
                    backgroundImage: ROOM_BACKGROUND,
                  }}
                >
                  <Art shift={(i - index) * PARALLAX} here={i === index} lit={lit} />
                  {/* The wall's gradient is still brown at the artboard's edges; fade them into the
                      corridor's dark so a walk to the next room or the closing frame has no hard
                      step. Settled, these edges are off screen. */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{ background: `linear-gradient(90deg, ${CORRIDOR_DARK}, transparent ${EDGE_FADE}px, transparent calc(100% - ${EDGE_FADE}px), ${CORRIDOR_DARK})` }}
                  />
                </div>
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
            transition: `transform ${CORRIDOR_DURATION_MS}ms ${EASE_IN_OUT}`,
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
        <MoreWorkDoorsMobile projects={moreWork} active={atEnd && lit} />
      ) : null}

      {fit?.mobile && !atEnd ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/85 via-black/50 to-transparent" />
      ) : null}

      {/* Hidden copy must not block the closing frame underneath; shown copy re-enables itself. */}
      <div className="pointer-events-none absolute grid" style={copyStyle}>
        {rooms.map((room, i) => (
          <RoomCopy key={room.id} room={room} visible={i === index} lit={lit} delayIn={delayIn} />
        ))}
      </div>
    </div>
  );
}
