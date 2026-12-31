import LazyGuideText from "../components/organisms/LazyGuideText";
import { type PageData } from "../types/page.types";

const files = import.meta.glob<PageData>("../generated/pages/*/*.ts", {
  import: "default",
});

/**
 * Loads the texts and the API of one page, or returns null if the address is wrong.
 * The build writes the result into the HTML file, so the browser calls it only for the next page.
 */
export async function loadPage(
  folder: "components" | "data-table",
  slug: string,
): Promise<PageData | null> {
  const load = files[`../generated/pages/${folder}/${slug}.ts`];
  if (load == null) return null;
  const page = await load();
  // Without the wait, the first render shows no text: the HTML of the build lacks the section, and
  // a link to one of its headings finds nothing. After a load in the browser, `preload` is gone.
  if (page.doc.guide != null) await LazyGuideText.preload?.();
  return page;
}
