import Link from "next/link";
import FootprintIcon from "@/components/home/FootprintIcon";

const CLASS =
  "group/step inline-flex items-center gap-2.5 self-start rounded-full border border-white/25 px-[18px] py-2.5 text-sm font-medium text-white outline-none transition-colors hover:border-[#EFE8D8] focus-visible:border-[#EFE8D8]";

/** Pill button with the footprint that steps forward on hover. A link when given `href`. */
export default function StepButton({ href, children, className = "", ...props }) {
  const content = (
    <>
      {children}
      <FootprintIcon />
    </>
  );
  if (href) {
    return (
      <Link href={href} className={`${CLASS} ${className}`} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={`${CLASS} ${className}`} {...props}>
      {content}
    </button>
  );
}
