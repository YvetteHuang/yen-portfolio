import { dsFonts, dsSpacing, dsType } from "@/lib/designSystem";
import {
  designPageHero,
  featuredDesignProject,
  masonryDesignProjects,
} from "@/lib/designProjects";
import { DesignFeaturedCard, DesignMasonryCard } from "./DesignCards";

// Entrance: the page comes up in four quick steps, the same small rise as the About page.
const RISE = "motion-safe:animate-about-rise";
const step = (i) => ({ animationDelay: `${i * 90}ms` });

export default function DesignIndex() {
  return (
    <div className="min-h-screen bg-black text-white">
      <main className={`mx-auto w-full max-w-[1280px] px-6 md:px-10 ${dsSpacing.pageTopBottom}`}>
        <header className="mb-14 flex max-w-[64rem] flex-col gap-5 md:mb-16">
          <h1
            className={`${dsFonts.display.className} ${dsType.heroTitle} ${RISE} text-white`}
            style={step(0)}
          >
            {designPageHero.title}
          </h1>
          <p
            className={`${dsFonts.body.className} ${RISE} max-w-[64rem] text-base font-light leading-7 text-white/70 md:text-lg`}
            style={step(1)}
          >
            {designPageHero.lede}
          </p>
        </header>

        <div className="flex flex-col gap-9 min-[720px]:gap-10">
          {featuredDesignProject ? (
            <div className={RISE} style={step(2)}>
              <DesignFeaturedCard project={featuredDesignProject} />
            </div>
          ) : null}

          <div
            className={`${RISE} grid grid-cols-1 gap-9 min-[720px]:grid-cols-3 min-[720px]:grid-flow-dense min-[720px]:auto-rows-[18.75rem] min-[720px]:gap-9`}
            style={step(3)}
          >
            {masonryDesignProjects.map((project) => (
              <DesignMasonryCard key={project.slug} project={project} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
