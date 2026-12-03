import HeroPushIn from "@/components/home/HeroPushIn";

// The case rooms behind the doorway, walked left to right after the push-in.
const caseRooms = [
  {
    id: "stocknews",
    title: "StockNews.AI",
    tags: ["AI Product", "Fintech SaaS", "0 → 1"],
    titleGap: "gap-1",
    summary: "Redesigned an AI-powered financial news platform from 0→1.",
    metric: "58%",
    metricLabel: "increase in free-to-paid conversion.",
    href: "/work/stocknews",
  },
  {
    id: "design-system",
    title: "Building Design System",
    tags: ["Design System", "Figma → Storybook"],
    summary:
      "Built a design system from scratch while shipping a live product redesign. Reduced engineer handoff cycle by 25%.",
    href: "/work/design-system",
  },
  {
    id: "wondera",
    title: "Wondera",
    tags: ["AI Product", "Mobile", "Consumer App"],
    summary: "Designed the mobile experience for an AI-powered karaoke app.",
    metric: "18%",
    metricLabel: "increase in Daily Active Users.",
    href: "/work/wondera",
    // Figma places this artboard 2px left of the other two.
    artOffsetX: -2,
  },
];

// Cards on the closing frame, beside the Design and About doors.
const moreWork = [
  {
    title: "Gizmu",
    tags: ["AR", "Mobile", "Interaction Design"],
    description: "AR interaction game that turns everyday objects into music",
    imageSrc: "/homepage_gizmu.png",
    imageAlt: "Gizmu AR mobile game mockup",
    href: "/work/gizmu",
    mediaClassName: "bg-[linear-gradient(134.5deg,#D37DB8_12%,#7A4A7C_45%,#2B2145_92%)]",
    imageClassName: "object-contain p-2",
  },
  {
    title: "NYU Langone",
    tags: ["Service Design", "Healthcare"],
    description: "Care journey research for gender-expansive patients.",
    imageSrc: "/morework_langone.png",
    imageAlt: "NYU Langone research project mockup",
    mediaClassName: "bg-[linear-gradient(47.4deg,#382673_61%,#6A24A2_109%)]",
    imageClassName: "object-contain object-center scale-110 -translate-y-0.5",
  },
  {
    title: "jlin CIS",
    tags: ["Brand Identity", "CIS", "Logo Design"],
    description: "Brand identity for an industrial automation company",
    imageSrc: "/morework_jlin.png",
    imageAlt: "jlin CIS brand identity photography",
    mediaClassName: "bg-[#1a1a1a]",
    imageClassName: "object-cover",
  },
  {
    title: "NYU Albert",
    tags: ["UX Redesign", "Higher Ed"],
    description: "Course enrollment system redesign for NYU students.",
    imageSrc: "/homepage_nyualbert.png",
    imageAlt: "NYU Albert course enrollment system mockup",
    mediaClassName: "bg-[linear-gradient(133.3deg,#6A24A2_26%,#0B2848_99%)]",
    imageClassName: "object-contain p-4",
  },
];

export default function Home() {
  return (
    <div className="relative min-h-screen bg-black font-sans text-zinc-50">
      <main className="relative z-10">
        <HeroPushIn rooms={caseRooms} moreWork={moreWork} />
      </main>
    </div>
  );
}
