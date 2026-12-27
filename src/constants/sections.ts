/** The two halves of the site, one per package. Each one has its own menu. */
export const SECTIONS = [
  { id: "components", title: "Harmos UI", path: "/components" },
  { id: "data-table", title: "Data table", path: "/data-table" },
] as const;

/** The name of one half of the site. */
export type SectionId = (typeof SECTIONS)[number]["id"];

/** Returns the half of the site that an address belongs to. Every other page belongs to Harmos UI. */
export function getSectionId(pathname: string): SectionId {
  return /^\/data-table(\/|$)/.test(pathname) ? "data-table" : "components";
}
