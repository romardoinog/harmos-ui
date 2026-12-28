const TEXTS = import.meta.glob<string>("../content/guides/*.md", {
  eager: true,
  import: "default",
  query: "?raw",
});

/** Returns the Markdown of a guide, or null if the guide has no file in `src/content/guides`. */
export function getGuideText(slug: string): string | null {
  return TEXTS[`../content/guides/${slug}.md`] ?? null;
}
