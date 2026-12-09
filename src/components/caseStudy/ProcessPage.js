import Image from "next/image";
import Link from "next/link";
import CaseStudyBlocks, { Inline } from "@/components/caseStudy/CaseStudyBlocks";
import { dsFonts, dsLayout, dsSpacing, dsType } from "@/lib/designSystem";

// Lightweight layout for Design page work (`layout: process`, format:
// content/drafts/design-work-template.md): title, meta, Overview, then
// free-form sections of video / gallery / compare / note blocks.

const THEMES = {
  dark: {
    page: "bg-black text-zinc-100",
    muted: "text-zinc-400",
    label: "text-zinc-500",
    border: "border-white/10",
    pill: "border-white/[0.16] text-white/70",
    link: "text-zinc-300 hover:text-white",
    placeholder: "border-white/20 text-zinc-400",
  },
  light: {
    page: "bg-white text-zinc-900",
    muted: "text-zinc-600",
    label: "text-zinc-500",
    border: "border-zinc-200",
    pill: "border-zinc-300 text-zinc-600",
    link: "text-zinc-600 hover:text-black",
    placeholder: "border-zinc-300 text-zinc-500",
  },
};

const sectionTitleClass = `${dsFonts.display.className} text-[1.75rem] font-semibold leading-tight tracking-tight min-[720px]:text-[2.25rem]`;

const asList = (value) => (Array.isArray(value) ? value : value ? [value] : []);

function Hero({ hero, title, theme }) {
  if (!hero) return null;
  return (
    <div className="relative mt-10 aspect-video w-full overflow-hidden rounded-lg min-[1024px]:mt-14">
      {hero.exists ? (
        <Image
          src={hero.src}
          alt={`${title} hero visual`}
          fill
          priority
          className="object-cover"
          sizes="(max-width: 1280px) 100vw, 1052px"
        />
      ) : (
        <div
          className={`absolute inset-0 flex items-center justify-center rounded-lg border border-dashed ${theme.placeholder}`}
          role="img"
          aria-label={`${title} hero visual`}
        >
          <p className="text-center text-sm">
            <span className="block font-medium">Hero image</span>
            <span className="mt-1 block font-mono text-xs">{hero.src}</span>
          </p>
        </div>
      )}
    </div>
  );
}

function MetaList({ frontmatter, theme }) {
  const items = [
    { label: "Year", value: frontmatter.year ? String(frontmatter.year) : null },
    { label: "Type", value: asList(frontmatter.type).join("\n") },
    { label: "Tools", value: asList(frontmatter.tools).join("\n") },
    { label: "Credits", value: frontmatter.credits },
  ].filter((item) => item.value);

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6 min-[1024px]:grid-cols-1">
      {items.map((item) => (
        <div key={item.label}>
          <dt className={`${dsType.eyebrow} font-semibold ${theme.label}`}>{item.label}</dt>
          <dd className="mt-1 text-base leading-7">
            <Inline text={item.value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

// Blocks under ### headings still render, each under a small heading.
function sectionBlocks(section) {
  return [
    ...section.intro,
    ...section.rows.flatMap((row) => [
      ...(row.label ? [{ type: "markdown", source: `### ${row.label}` }] : []),
      ...row.blocks,
      ...row.subs.flatMap((sub) => [{ type: "markdown", source: `**${sub.title}**` }, ...sub.blocks]),
    ]),
  ];
}

function OverviewSection({ section, frontmatter, theme, tone }) {
  const blocks = section ? sectionBlocks(section) : [];
  const text = blocks.filter((block) => block.type === "markdown");
  const media = blocks.filter((block) => block.type !== "markdown");

  return (
    <section id={section?.id ?? "overview"} className="mt-12 space-y-10 min-[1024px]:mt-16">
      <div className="grid gap-10 min-[1024px]:grid-cols-[minmax(0,1fr)_220px] min-[1024px]:gap-16">
        <div className="space-y-4">
          <p className={`${dsType.eyebrow} font-semibold ${theme.label}`}>
            {section?.name ?? "Overview"}
          </p>
          <CaseStudyBlocks
            blocks={text}
            className="space-y-5 text-[1.125rem] font-light leading-8 min-[720px]:text-[1.25rem]"
            tone={tone}
          />
        </div>
        <MetaList frontmatter={frontmatter} theme={theme} />
      </div>
      <CaseStudyBlocks blocks={media} className="space-y-10" tone={tone} />
    </section>
  );
}

function ContentSection({ section, theme, tone }) {
  return (
    <section id={section.id} className={`space-y-8 border-t pt-12 ${theme.border}`}>
      <h2 className={sectionTitleClass}>{section.title ?? section.name}</h2>
      <CaseStudyBlocks
        blocks={sectionBlocks(section)}
        className={`space-y-10 ${dsType.body} min-[1024px]:space-y-14`}
        tone={tone}
      />
    </section>
  );
}

function NeighborLink({ link, direction, theme }) {
  if (!link) return <div />;
  const next = direction === "next";
  return (
    <Link
      href={link.href}
      className={`group block transition-colors ${theme.link} ${next ? "text-right" : ""}`}
    >
      <span className={`${dsType.eyebrow} block ${theme.label}`}>{next ? "Next" : "Previous"}</span>
      <span className={`${dsFonts.display.className} mt-1 block text-xl font-semibold min-[720px]:text-2xl`}>
        {next ? `${link.title} →` : `← ${link.title}`}
      </span>
    </Link>
  );
}

export default function ProcessPage({ study, prev = null, next = null }) {
  const { frontmatter, hero, sections } = study;
  const tone = frontmatter.theme === "light" ? "light" : "dark";
  const theme = THEMES[tone];
  const overview = sections.find((section) => section.name.toLowerCase() === "overview");
  const rest = sections.filter((section) => section !== overview);

  return (
    <main className={`${dsFonts.body.className} min-h-screen ${theme.page}`}>
      <article className={`${dsLayout.pageFrame} ${dsSpacing.pageTopBottom}`}>
        <header className="space-y-4">
          <h1 className={`${dsFonts.display.className} ${dsType.heroTitle}`}>{frontmatter.title}</h1>
          {frontmatter.subtitle ? (
            <p className={`text-[1.25rem] font-light leading-snug min-[720px]:text-[1.5rem] ${theme.muted}`}>
              {frontmatter.subtitle}
            </p>
          ) : null}
          {asList(frontmatter.category).length ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {asList(frontmatter.category).map((category) => (
                <span key={category} className={`rounded-full border px-2.5 py-0.5 text-[0.75rem] ${theme.pill}`}>
                  {category}
                </span>
              ))}
            </div>
          ) : null}
        </header>

        <Hero hero={hero} title={frontmatter.title} theme={theme} />

        <OverviewSection section={overview} frontmatter={frontmatter} theme={theme} tone={tone} />

        <div className="mt-16 space-y-16 min-[1024px]:mt-24 min-[1024px]:space-y-24">
          {rest.map((section) => (
            <ContentSection key={section.id} section={section} theme={theme} tone={tone} />
          ))}
        </div>

        <footer className={`mt-20 space-y-10 border-t pt-10 min-[1024px]:mt-28 ${theme.border}`}>
          {prev || next ? (
            <nav aria-label="More design work" className="grid grid-cols-2 gap-6">
              <NeighborLink link={prev} direction="prev" theme={theme} />
              <NeighborLink link={next} direction="next" theme={theme} />
            </nav>
          ) : null}
          <Link
            href="/design"
            className={`inline-block text-base font-medium transition-colors min-[1024px]:text-lg ${theme.link}`}
          >
            Back to Design
          </Link>
        </footer>
      </article>
    </main>
  );
}
