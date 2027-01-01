import { type TocItem } from "../components/molecules/PageToc";
import { getSlug } from "./getSlug";
import { toTitleCase } from "./toTitleCase";

/** Reads the headings of a guide. A `##` inside a code block starts deeper, so it never matches. */
export function getToc(text: string): ReadonlyArray<TocItem> {
  return [...text.matchAll(/^## (.+)$/gm)].map(([, title = ""]) => ({
    id: getSlug(title),
    title: toTitleCase(title),
    depth: 0,
  }));
}
