// A bare footprint. On hover of the parent `group/step`, the resting print falls behind
// and a second print lands ahead of it, like taking a step.

export function Foot({ mirrored = false, className = "" }) {
  return (
    <svg
      viewBox="-0.2 -0.2 10.4 18.4"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="currentColor" transform={mirrored ? "translate(10 0) scale(-1 1)" : undefined}>
        <circle cx="7" cy="2.4" r="1.6" />
        <circle cx="4.5" cy="1.5" r="1.1" />
        <circle cx="2.7" cy="2.2" r="0.95" />
        <circle cx="1.3" cy="3.5" r="0.8" />
        <circle cx="0.65" cy="5.05" r="0.65" />
        <path d="M5.2 5.6C7.9 5.6 9.3 7.4 8.9 10.3 8.6 12.4 7.6 13.6 7.6 15.3 7.6 17 6.5 18 5 18 3.4 18 2.4 16.9 2.6 15.2 2.8 13.4 1.4 12 1.5 9.7 1.6 7.1 3 5.6 5.2 5.6Z" />
      </g>
    </svg>
  );
}

const STEP = "transition-[opacity,translate,scale] duration-300 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none";

export default function FootprintIcon() {
  return (
    <span className="relative inline-block h-[22px] w-[20px] shrink-0" aria-hidden="true">
      {/* Resting print: centred; on hover it becomes the trailing foot. */}
      <Foot
        className={`${STEP} absolute bottom-0 left-[3px] h-[16px] w-[9px] group-hover/step:-translate-x-[3px] group-hover/step:translate-y-[2px] group-hover/step:opacity-45 group-focus-visible/step:-translate-x-[3px] group-focus-visible/step:translate-y-[2px] group-focus-visible/step:opacity-45`}
      />
      {/* Stepping print: lands ahead and to the right. */}
      <Foot
        mirrored
        className={`${STEP} absolute right-0 top-0 h-[16px] w-[9px] translate-y-[5px] scale-125 opacity-0 delay-75 group-hover/step:translate-y-[-1px] group-hover/step:scale-100 group-hover/step:opacity-100 group-focus-visible/step:translate-y-[-1px] group-focus-visible/step:scale-100 group-focus-visible/step:opacity-100`}
      />
    </span>
  );
}
