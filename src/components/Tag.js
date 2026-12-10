import { dsFonts } from "@/lib/designSystem";

/**
 * Pill-style label used on project cards and case studies.
 *
 * @param {object} props
 * @param {import("react").ReactNode} props.children - Tag text
 * @param {"md"|"sm"} [props.size] - sm: a step smaller, for narrow cards
 * @param {string} [props.className] - Extra utility classes
 */
export default function Tag({ children, size = "md", className = "" }) {
  const sizing = size === "sm" ? "px-2 py-0.5 text-[0.6875rem] leading-4" : "px-3 py-1 text-sm";
  return (
    <span
      className={`glass-edge ${dsFonts.body.className} inline-flex items-center whitespace-nowrap rounded-full bg-white/10 ${sizing} font-normal text-white shadow-[inset_0_1px_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md ${className}`}
    >
      {children}
    </span>
  );
}
