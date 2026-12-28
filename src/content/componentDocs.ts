import { type ComponentDoc } from "../types/docs.types";

const files = import.meta.glob<ComponentDoc>(
  ["./components/*.ts", "!./components/*.test.ts"],
  { eager: true, import: "default" },
);

/**
 * Every component page with its texts, in alphabetical order. Only a script and a test import it,
 * because it holds the text of every page. A component reads `pageGroups.ts` or calls `loadPage`.
 */
export const COMPONENT_DOCS: ReadonlyArray<ComponentDoc> = Object.values(
  files,
).sort((a, b) => a.title.localeCompare(b.title));
