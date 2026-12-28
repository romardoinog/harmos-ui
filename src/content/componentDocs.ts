import { GROUPS, type GroupName } from "../constants/groups";
import { type ComponentDoc } from "../types/docs.types";

const files = import.meta.glob<ComponentDoc>(
  ["./components/*.ts", "!./components/*.test.ts"],
  { eager: true, import: "default" },
);

/** Every component page, in alphabetical order. */
export const COMPONENT_DOCS: ReadonlyArray<ComponentDoc> = Object.values(
  files,
).sort((a, b) => a.title.localeCompare(b.title));

const docsBySlug = new Map(COMPONENT_DOCS.map((doc) => [doc.slug, doc]));

/** Returns the page of a component, or null if the address is wrong. */
export function getComponentDoc(slug: string): ComponentDoc | null {
  return docsBySlug.get(slug) ?? null;
}

/** The component pages per group, for the menu and the start page. */
export const DOCS_BY_GROUP: ReadonlyArray<{
  group: GroupName;
  docs: ReadonlyArray<ComponentDoc>;
}> = GROUPS.map((group) => ({
  group,
  docs: COMPONENT_DOCS.filter((doc) => doc.group === group),
}));
