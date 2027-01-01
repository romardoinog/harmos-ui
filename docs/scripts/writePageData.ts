import { ROOT, runWithVite } from "./runWithVite";

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/*
 * Writes the data that the browser loads per page into `src/generated`: one file for each page
 * with examples, the list of the pages for the menu, the cards of the component pages, and the
 * entries of the search. Run it after `generateApi.ts`, because the pages show the API data.
 */

const OUTPUT = join(ROOT, "src/generated");
const PAGES = join(OUTPUT, "pages");

// Bun would run the file of a normal type import, and `import.meta.glob` fails outside of Vite.
type SiteModule = typeof import("../src/utils/getSiteData");
type PageFile = ReturnType<SiteModule["getSiteData"]>["files"][number];

/** Returns the code of one page. It imports the texts, so `vite dev` shows a changed text at once. */
const getPageCode = ({ folder, slug, ...data }: PageFile): string => {
  return `import doc from "../../../content/${folder}/${slug}";
import { type PageData } from "../../../types/page.types";

const PAGE: PageData = { doc, ...${JSON.stringify(data)} };

export default PAGE;
`;
};

// The data loads first, so an error in a page keeps the files of the last run.
const { files, componentPages, dataTablePages, componentCards, searchEntries } =
  await runWithVite("/src/utils/getSiteData.ts", (module: SiteModule) =>
    module.getSiteData(),
  );

// A page can have a new address, so the files of the last run go first.
rmSync(PAGES, { recursive: true, force: true });
for (const folder of new Set(files.map((file) => file.folder))) {
  mkdirSync(join(PAGES, folder), { recursive: true });
}
for (const file of files) {
  writeFileSync(join(PAGES, file.folder, `${file.slug}.ts`), getPageCode(file));
}
writeFileSync(
  join(OUTPUT, "pageList.ts"),
  `import { type DataTableGroupName, type GroupName } from "../constants/groups";
import { type ListedPage } from "../types/page.types";

/** Every component page, in alphabetical order. */
export const COMPONENT_PAGES: ReadonlyArray<ListedPage<GroupName>> = ${JSON.stringify(componentPages)};

/** Every data table page, in the order of the menu. */
export const DATA_TABLE_PAGES: ReadonlyArray<ListedPage<DataTableGroupName>> = ${JSON.stringify(dataTablePages)};
`,
);
writeFileSync(
  join(OUTPUT, "componentCards.ts"),
  `import { type GroupName } from "../constants/groups";
import { type ComponentCardData } from "../types/page.types";

/** The card of every component page on the overview, in alphabetical order. */
export const COMPONENT_CARDS: ReadonlyArray<ComponentCardData<GroupName>> = ${JSON.stringify(componentCards)};
`,
);
writeFileSync(
  join(OUTPUT, "searchEntries.ts"),
  `import { type SearchEntry } from "../types/page.types";

/** Everything that the search can find: the pages, then the names of the data table. */
export const SEARCH_ENTRIES: ReadonlyArray<SearchEntry> = ${JSON.stringify(searchEntries)};
`,
);
console.log(
  `Wrote the data of ${files.length} pages and ${searchEntries.length} entries of the search.`,
);
