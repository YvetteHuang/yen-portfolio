import localFont from "next/font/local";

// Google Fonts' own latin files (variable weight, SIL Open Font License), kept in src/fonts so a
// deploy doesn't fail when Google Fonts can't be reached during the build. unicode-range is
// Google's: anything outside it (→, Chinese) uses the system font. next/font needs literals here.
const displayFont = localFont({
  src: [
    { path: "../fonts/source-serif-4-latin.woff2", weight: "400", style: "normal" },
    { path: "../fonts/source-serif-4-latin.woff2", weight: "600", style: "normal" },
    { path: "../fonts/source-serif-4-latin.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-ds-display",
  adjustFontFallback: "Times New Roman",
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

const bodyFont = localFont({
  src: "../fonts/inter-latin.woff2",
  weight: "300 700",
  style: "normal",
  variable: "--font-ds-body",
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

export const dsFonts = {
  display: displayFont,
  body: bodyFont,
};

export const dsBreakpoints = {
  mobileMin: 320,
  tabletMin: 720,
  desktopMin: 1024,
  largeDesktopMin: 1440,
};

export const dsType = {
  // Hero
  heroTitle:
    "text-[clamp(2.4rem,7vw,4rem)] min-[1024px]:text-[4.25rem] font-semibold leading-tight tracking-tight",
  heroLede:
    "text-[1.375rem] min-[720px]:text-[1.625rem] min-[1024px]:text-[2rem] font-light leading-[1.15]",

  // Headings
  sectionTitle:
    "text-[clamp(1.875rem,8vw,2.5rem)] min-[720px]:text-[2.75rem] min-[1024px]:text-[3rem] font-semibold leading-[1.14] tracking-tight",
  subheading:
    "text-[1rem] leading-6 min-[720px]:text-[1.125rem] min-[720px]:leading-7 font-bold uppercase",
  featureTitle:
    "text-[1rem] leading-6 min-[720px]:text-[1.125rem] min-[720px]:leading-7 font-bold",
  eyebrow:
    "text-[0.75rem] min-[720px]:text-[0.8125rem] uppercase tracking-[0.2em] leading-[1.6]",

  // Body
  body: "text-[1rem] leading-6 min-[720px]:text-[1.125rem] min-[720px]:leading-7",
  caption: "text-center text-[0.95rem] font-normal leading-snug",

  // Accents
  statValue:
    "text-[2.5rem] min-[1440px]:text-[3.25rem] font-semibold leading-none",
  quote:
    "text-[1.75rem] min-[720px]:text-[2.25rem] min-[1024px]:text-[2.5rem] font-semibold leading-[1.4] tracking-tight",
  annotationLabel:
    "text-center text-xs font-semibold uppercase tracking-[0.14em] min-[1024px]:text-sm",
  annotation:
    "text-center text-xs font-medium leading-snug min-[1024px]:text-base",
};

export const dsLayout = {
  pageFrame:
    "mx-auto w-full max-w-[1280px] px-6 min-[720px]:px-12 min-[1024px]:px-[114px]",
  caseStudyContentMax: "max-w-[1052px]",
  contentMax: "max-w-4xl",
  textMax: "max-w-3xl",
  caseStudySplit:
    "grid gap-6 min-[1024px]:grid-cols-[194px_minmax(0,1fr)] min-[1024px]:gap-10",
  caseStudySection:
    "mx-auto flex w-full max-w-[1280px] flex-col gap-10 px-6 py-16 min-[720px]:px-12 min-[1024px]:gap-10 min-[1024px]:px-[114px] min-[1024px]:py-20",
  caseStudySectionTightBottom:
    "mx-auto flex w-full max-w-[1280px] flex-col gap-10 px-6 pb-16 pt-16 min-[720px]:px-12 min-[1024px]:gap-10 min-[1024px]:px-[114px] min-[1024px]:pb-20 min-[1024px]:pt-20",
  caseStudySectionCompact:
    "mx-auto flex w-full max-w-[1280px] flex-col gap-10 px-6 py-10 min-[720px]:px-12 min-[1024px]:px-[114px]",
  caseStudyHeroSection:
    "relative flex w-full flex-col overflow-hidden border-b border-white/10",
  caseStudyHeroHeight: "min-h-[clamp(360px,60vw,980px)]",
  caseStudyHeroNavSpacer: "pointer-events-none h-20 shrink-0 lg:h-24",
  caseStudyHeroTitleBar:
    "relative z-20 flex w-full shrink-0 justify-center px-6",
  caseStudyHeroTitlePadding: "py-[0.42em]",
  caseStudyHeroMedia:
    "relative mx-auto flex min-h-0 w-full max-w-[1800px] flex-1 items-end justify-center px-2 pb-1 min-[720px]:px-4 min-[1024px]:pb-3",
};

export const dsDivider = {
  topOnDark: "border-t border-white/10",
  topSpacedOnDark: "border-t border-white/10 pt-10",
  rightOnDesktopOnDark: "min-[1024px]:border-r min-[1024px]:border-white/10",
  navbarBottomOnDark: "border-b border-white/10",
};

export const dsSpacing = {
  // Use these semantic spacing classes for consistent rhythm
  pageTopBottom: "pt-28 pb-24 md:pt-32",
  sectionGap: "space-y-20",
  sectionInnerTight: "space-y-6",
  sectionInner: "space-y-8",
  sectionTopSpaced: "pt-10 min-[1024px]:pt-12",
  paragraphGap: "space-y-5",
  cardPadding: "p-6 min-[1024px]:p-8",
  insetPadding: "p-5",
  dividerTop: dsDivider.topSpacedOnDark,
};

export const dsRadius = {
  sm: "rounded-md",
  md: "rounded-lg",
  lg: "rounded-2xl",
  full: "rounded-full",
};

export const dsSurface = {
  subtleCardOnDark: "border border-white/10 bg-white/[0.02]",
  elevatedCardOnDark: "border border-white/10 bg-white/[0.03]",
  drawerOnDark: "border border-white/10 bg-zinc-950/95 shadow-2xl backdrop-blur",
  // Frosted panel that lets colored bands behind it show through, blurred.
  glassOnDark:
    "border border-white/15 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl backdrop-saturate-150",
  mobilePreviewOnDark: "rounded-lg border border-white/10 bg-black/30",
  accentCardWondera: "border border-violet-400/30 bg-violet-500/10",
};

export const dsColors = {
  // Site accent pair, first used in the homepage background emitter.
  brand: {
    blueHex: "#82AAFF",
    pinkHex: "#FF78CD",
  },
  text: {
    primaryOnDark: "text-zinc-100",
    secondaryOnDark: "text-zinc-200",
    tertiaryOnDark: "text-zinc-300",
    mutedOnDark: "text-zinc-400",
    primaryOnLight: "text-zinc-900",
    secondaryOnLight: "text-zinc-700",
    tertiaryOnLight: "text-zinc-500",
    mutedOnLight: "text-zinc-400",
  },
  caseStudy: {
    before: "text-[#b83d3d]",
    after: "text-[#4ba871]",
    // Dark-background variants: #b83d3d is only ~3.3:1 on black, so the red is
    // lifted to ~5.8:1. The green already reads at ~7:1 and is kept as-is.
    beforeOnDark: "text-[#e05a5a]",
    afterOnDark: "text-[#4ba871]",
    eyebrow: {
      wondera: "text-violet-300",
      stocknews: "text-[#4271AA]",
      designSystem: "text-[#096AFA]",
    },
  },
  border: {
    subtleOnDark: "border-white/10",
  },
  surface: {
    panelOnDark: "bg-white/[0.02]",
    overlayOnDark: "bg-white/[0.03]",
  },
  wondera: {
    eyebrow: "text-violet-300",
    accentText: "text-violet-200",
    accentSoftText: "text-violet-100",
    accentBackgroundSoft: "bg-violet-500/10",
    accentBackgroundInteractive: "bg-violet-500/25",
    accentBackgroundInteractiveHover: "hover:bg-violet-500/35",
    accentBackgroundSelected: "bg-violet-400/20",
    accentBorderSoft: "border-violet-400/30",
    accentBorderInteractive: "border-violet-300/40",
    heroGradient:
      "bg-[linear-gradient(to_top_right,#6320EE_0%,#351A6B_52%,#161616_100%)]",
    quoteBandBackground: "bg-[#32167A]",
    flowFillHex: "#E5D9FF",
    flowInkHex: "#6233C1",
    flowTextHex: "#2A1146",
  },
  about: {
    // Pure black like the rest of the site, so it meets the footer seamlessly.
    groundBackground: "bg-black",
    inkText: "text-[#E8E8EC]",
    dimText: "text-[#71717C]",
    faintText: "text-[#44444D]",
    // Lines and accents follow the homepage corridor: wall browns at rest, window light when lit.
    lineBorder: "border-[#33231C]",
    // Accents use dsColors.brand; Tailwind needs the hex written out.
    accentText: "text-[#F0C79A]",
    accentGroupHoverText: "group-hover:text-[#F0C79A]",
    inkHoverText: "hover:text-[#E8E8EC]",
    accentFocusOutline:
      "focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F0C79A]",
    accentBorder: "border-[#F0C79A]",
    // Lit CV org lines and lit publications.
    litText: "text-[#C6C6D0]",
    sheetText: "text-[#D6D6DE]",
    // Frosted panels over the graph: the hover panel and the expanded sheet.
    glassPanel:
      "border border-white/[0.11] bg-white/[0.055] backdrop-blur-[16px] backdrop-saturate-[1.25]",
    glassSheet:
      "border border-white/[0.12] bg-white/[0.055] backdrop-blur-[22px] backdrop-saturate-[1.3]",
    // Mobile bottom sheet: nearly opaque, since it slides over the whole page.
    sheetBottom:
      "border-t border-white/[0.12] bg-[#0D0D11]/95 backdrop-blur-[22px] backdrop-saturate-[1.3]",
    // Thin, faint scrollbar for the glass sheet. Firefox and current Chrome
    // use the standard properties; the -webkit rules cover older Safari.
    thinScrollbar:
      "[scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.16)_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-[2px] [&::-webkit-scrollbar-thumb]:bg-white/[0.16] [&::-webkit-scrollbar-track]:bg-transparent",
    // Hex values for SVG attributes in the hero graph.
    graph: {
      inkHex: "#E8E8EC",
      dimHex: "#71717C",
      lineHex: "#3A2419",
      ringHex: "#57382A",
      coreLabelHex: "#F3F3F7",
      midLabelHex: "#C6C6D0",
      accentHex: "#F0C79A",
      // The one node outside the practice (Mushrooms) lights up in the forest green of the
      // palette's inspiration (cypress greens against red brick).
      accentAltHex: "#86B892",
      litDotHex: "#FFF6E8",
    },
  },
};
