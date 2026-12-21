"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { whenIdle } from "@/lib/idleQueue";

// The case rooms' walls (PaintedWall, BrickWall) used to be painted on canvases on every visit.
// The paint relies on canvas blurs, and in Chrome each blur pass runs on the GPU process, which
// also draws Chrome's own tabs: painting seven walls froze the whole browser for a moment after
// the homepage loaded. The walls never change, so they are now saved images.
//
// To change a wall or re-export the images: open the homepage with ?paintwalls, which paints them
// on canvases as before (each canvas carries its image name in data-wall), adjust, then save each
// canvas at a device pixel ratio of 2 as public/home/<WALLS_DIR>/<name>.webp. The images are cached
// for a month under unhashed names, so a new export needs a new WALLS_DIR.
const WALLS_DIR = "walls-v1";

const noSubscribe = () => () => {};

/** True with ?paintwalls in the URL: paint the walls on canvases instead of showing the images. */
export function usePaintWalls() {
  return useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).has("paintwalls"),
    () => false,
  );
}

/**
 * A saved wall image. It loads after the hero's entrance (see idleQueue), as the painting did, so
 * it doesn't compete with the hero for the network.
 */
export default function WallImage({ name, className = "", style }) {
  const [src, setSrc] = useState(null);
  useEffect(() => whenIdle(() => setSrc(`/home/${WALLS_DIR}/${name}.webp`)), [name]);
  if (!src) return null;
  return (
    // A fixed-size layer under masks and blend modes; next/image's wrapper and sizing would only get in the way.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden="true"
      decoding="async"
      draggable={false}
      className={`pointer-events-none absolute max-w-none select-none ${className}`}
      style={style}
    />
  );
}
