import { COMPONENT_DOCS } from "../content/componentDocs";
import { type BuiltWithLink } from "../types/page.types";

/** The page of each documented name. A name on two pages gets the later one. */
const PAGE_SLUGS: ReadonlyMap<string, string> = new Map(
  COMPONENT_DOCS.flatMap(({ slug, api }) =>
    api.map((name) => [name, slug] as const),
  ),
);

/**
 * Returns a link to the API of each name, and leaves out a name that no page documents. It reads
 * every component page, so only a script and a test call it.
 */
export function getBuiltWithLinks(
  names: ReadonlyArray<string>,
): ReadonlyArray<BuiltWithLink> {
  const links: Array<BuiltWithLink> = [];
  for (const name of names) {
    const slug = PAGE_SLUGS.get(name) ?? null;
    if (slug == null) continue;
    links.push({ name, href: `/components/${slug}#api-${name}` });
  }
  return links;
}
