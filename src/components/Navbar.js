"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/about", label: "About" },
  { href: "/design", label: "Design" },
  { href: "mailto:yvettehuang.design@gmail.com", label: "Contact" },
];

// Floating glass capsule (Figma "Floating Header": 553×64, 19px from the top, radius 99,
// fill #0B0B0B at 10%, Glass effect with light at -45°). CSS can't refract, so the glass
// is approximated with a light backdrop blur and an edge highlight from the top-left and
// bottom-right. Once the page scrolls, the fill darkens so the links stay legible over
// light sections (e.g. the white StockNews case study sections).
export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      aria-label="Main"
      className={`fixed left-1/2 top-[calc(12px+env(safe-area-inset-top,0px))] z-50 flex h-16 w-[min(553px,calc(100%-24px))] -translate-x-1/2 min-[761px]:top-[calc(19px+env(safe-area-inset-top,0px))] min-[761px]:w-[min(553px,calc(100%-32px))] items-center justify-between rounded-full pl-5 pr-2.5 text-white shadow-[0_10px_30px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-[4px] backdrop-saturate-150 transition-colors duration-300 min-[480px]:pl-[60px] min-[480px]:pr-6 ${
        isScrolled ? "bg-[#0B0B0B]/60 backdrop-blur-md" : "bg-[#0B0B0B]/10"
      } before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:p-px before:content-[''] before:[background:linear-gradient(135deg,rgba(255,255,255,0.45),rgba(255,255,255,0.06)_32%,rgba(255,255,255,0.03)_68%,rgba(255,255,255,0.32))] before:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]`}
    >
      <Link
        href="/"
        className="relative block shrink-0 rounded-md outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-white/50"
      >
        <Image
          src="/yen_logo.svg"
          alt="Yen"
          width={56}
          height={42}
          className="h-[42px] w-auto object-contain"
          priority
          unoptimized
        />
      </Link>

      <ul className="flex items-center gap-1 text-base">
        {LINKS.map(({ href, label }) => (
          <li key={label}>
            <Link
              href={href}
              className="block rounded-full px-2.5 py-1.5 outline-none transition-colors hover:text-white/70 focus-visible:ring-2 focus-visible:ring-white/50 min-[480px]:px-4"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
