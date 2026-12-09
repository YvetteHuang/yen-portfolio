import fs from "node:fs";
import path from "node:path";
import { designProjects } from "@/lib/designProjects";

const CONTENT_DIR = path.join(process.cwd(), "content", "drafts");

// A Design page project gets its own page at /design/<slug> once
// content/drafts/<slug>.md exists. Order follows the Design page.
export function listDesignWorkSlugs() {
  return designProjects
    .map((project) => project.slug)
    .filter((slug) => fs.existsSync(path.join(CONTENT_DIR, `${slug}.md`)));
}

export function designWorkHref(slug) {
  return `/design/${slug}`;
}

export function designWorkNeighbors(slug) {
  const slugs = listDesignWorkSlugs();
  const index = slugs.indexOf(slug);
  const toLink = (neighborSlug) => {
    if (!neighborSlug) return null;
    const project = designProjects.find((item) => item.slug === neighborSlug);
    return { title: project.title, href: designWorkHref(neighborSlug) };
  };
  return { prev: toLink(slugs[index - 1]), next: toLink(slugs[index + 1]) };
}
