import CaseStudyPage from "@/components/caseStudy/CaseStudyPage";
import ProcessPage from "@/components/caseStudy/ProcessPage";
import { loadCaseStudy } from "@/lib/caseStudyContent";
import { designWorkNeighbors, listDesignWorkSlugs } from "@/lib/designWorkContent";

// One page per Design project that has content/drafts/<slug>.md.
export const dynamicParams = false;

export function generateStaticParams() {
  return listDesignWorkSlugs().map((slug) => ({ slug }));
}

function overviewSummary(study) {
  const overview = study.sections.find((section) => section.name.toLowerCase() === "overview");
  const text = overview?.intro.find((block) => block.type === "markdown")?.source ?? "";
  return text
    .replace(/\[(待確認|待補)\]/g, "")
    .replace(/[*_`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const study = loadCaseStudy(slug);
  const { title, subtitle, description } = study.frontmatter;
  return {
    title: `${title} | Yen Huang`,
    description: description || overviewSummary(study) || subtitle || `${title} by Yen Huang.`,
  };
}

export default async function DesignWorkPage({ params }) {
  const { slug } = await params;
  const study = loadCaseStudy(slug);
  // `layout: case-study` upgrades a project to the full case study layout.
  if (study.frontmatter.layout === "case-study") return <CaseStudyPage study={study} />;
  const { prev, next } = designWorkNeighbors(slug);
  return <ProcessPage study={study} prev={prev} next={next} />;
}
