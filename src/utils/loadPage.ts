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
  return load == null ? null : load();
}
