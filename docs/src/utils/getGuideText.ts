import { PACKAGE_VERSIONS } from "../constants/versions";

const TEXTS = import.meta.glob<string>("../content/guides/*.md", {
  eager: true,
  import: "default",
  query: "?raw",
});

/** A place in a guide for the version of a package, for example `{{version:harmos-ui}}`. */
const VERSION_MARK = /\{\{version:([a-z-]+)\}\}/g;
/** The versions by any name, so that a mark with an unknown name finds none. */
const VERSIONS: Readonly<Record<string, string>> = PACKAGE_VERSIONS;

/**
 * Returns the Markdown of a guide, or null if the guide has no file in `src/content/guides`. Each
 * version mark holds the version of its package, so the text follows the two `package.json` files.
 */
export function getGuideText(slug: string): string | null {
  const text = TEXTS[`../content/guides/${slug}.md`] ?? null;
  if (text == null) return null;
  // A mark with an unknown name stays, so the page shows the mistake.
  return text.replace(
    VERSION_MARK,
    (mark, name: string) => VERSIONS[name] ?? mark,
  );
}
