/** Turns a heading into the id that a link uses: `"Dark mode" → "dark-mode"`. */
export function getSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
