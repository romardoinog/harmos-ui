import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/*
 * Writes `skills/harmos-ui/references/` from the pages of this site: the list of the components,
 * the list of the data table features, a form in a dialog, the server contract of the data table,
 * the examples of both packages, and the theme guide of `@romardoinog/harmos-ui`. With `--check`,
 * it writes nothing and fails if a file is stale.
 */

const ROOT = join(import.meta.dirname, "..");
const OUTPUT = join(ROOT, "../skills/harmos-ui/references");
/** The folder of the installed packages. */
const PACKAGES = join(ROOT, "node_modules/@romardoinog");

/** A Markdown link to `./AGENTS.md`, with or without an anchor. The file is not in `references/`. */
const AGENTS_LINK = /\[[^[\]]*\]\(\.\/AGENTS\.md[^()]*\)/g;
/** A Markdown link to a page of this site. The skill has no address of the site, so only the text stays. */
const SITE_LINK = /\[([^[\]]*)\]\(\/[^()]*\)/g;

/** The part of a page of the site that a list needs. */
interface Page {
  title: string;
  group: string;
  summary: string;
  api: ReadonlyArray<string>;
  examples: ReadonlyArray<unknown>;
  /** The place inside the group. Only the data table pages have it. */
  order?: number;
}

interface Groups {
  GROUPS: ReadonlyArray<string>;
  DATA_TABLE_GROUPS: ReadonlyArray<string>;
}

async function load<Module>(path: string): Promise<Module> {
  return import(pathToFileURL(path).href);
}

/** Loads the pages of a content folder. A page without examples explains no part, so it stays out. */
async function readPages(folder: string): Promise<ReadonlyArray<Page>> {
  const base = join(ROOT, "src/content", folder);
  const files = readdirSync(base).filter((file) => file.endsWith(".ts"));
  const pages = await Promise.all(
    files.map(async (file) => {
      const page = await load<{ default: Page }>(join(base, file));
      return page.default;
    }),
  );
  return pages
    .filter(({ examples }) => examples.length > 0)
    .sort(
      (a, b) =>
        (a.order ?? 0) - (b.order ?? 0) || a.title.localeCompare(b.title),
    );
}

/** Returns the pages as one list per group. */
function toLists(
  groups: ReadonlyArray<string>,
  pages: ReadonlyArray<Page>,
  toLine: (page: Page) => string,
): string {
  const sections: Array<string> = [];
  for (const group of groups) {
    const lines = pages.filter((page) => page.group === group).map(toLine);
    if (lines.length > 0) sections.push(`## ${group}\n\n${lines.join("\n")}`);
  }
  return sections.join("\n\n");
}

function toComponentLine({ title, api, summary }: Page): string {
  const names = api.map((name) => `\`${name}\``).join(", ");
  return `- **${title}** (${names}): ${summary}`;
}

/** Returns the text of a Markdown file that an installed package ships in its root folder. */
function readPackageDoc(packageName: string, fileName: string): string {
  return readFileSync(join(PACKAGES, packageName, fileName), "utf8");
}

const [groups, components, features] = await Promise.all([
  load<Groups>(join(ROOT, "src/constants/groups.ts")),
  readPages("components"),
  readPages("data-table"),
]);

const FILES: Readonly<Record<string, string>> = {
  "components.md": `# Components of HARMOS UI

Every name in brackets is an export of \`@romardoinog/harmos-ui\`. The first one is the main one.

${toLists(groups.GROUPS, components, toComponentLine)}
`,
  "data-table.md": `# Features of the data table

\`DataTable\` of \`@romardoinog/harmos-ui-data-table\` has every feature below. For a few rows to read, use \`Table\` of \`@romardoinog/harmos-ui\`.

${toLists(groups.DATA_TABLE_GROUPS, features, ({ title, summary }) => `- **${title}**: ${summary}`)}
`,
  "dialog-form.md": `# A form in a dialog

Put the form into \`DialogContent\`, and connect the button to it with \`form\`. The form is then the part that scrolls, and the title and the buttons stay in view. A click outside closes the dialog, so set \`disableBackdropClose\` to keep a long text safe.

For fields with error messages, take the checks from the first example of [examples.md](./examples.md).

\`\`\`tsx
${readFileSync(join(ROOT, "src/examples/dialog/WithForm.tsx"), "utf8").trim()}
\`\`\`
`,
  // The page starts at the second heading level, because the site writes its title above it.
  "server-contract.md": readFileSync(
    join(ROOT, "src/content/data-table/data-source.md"),
    "utf8",
  )
    .replace(/^## Server contract/, "# The server contract of the data table")
    .replace(/^### /gm, "## ")
    .replace(SITE_LINK, "$1"),
  "examples.md": readPackageDoc("harmos-ui", "EXAMPLES.md"),
  "data-table-examples.md": readPackageDoc(
    "harmos-ui-data-table",
    "EXAMPLES.md",
  ),
  "theme.md": readPackageDoc("harmos-ui", "CUSTOMIZING.md").replace(
    AGENTS_LINK,
    "`node_modules/@romardoinog/harmos-ui/AGENTS.md`",
  ),
};

const isCheck = process.argv.includes("--check");
const stale: Array<string> = [];
mkdirSync(OUTPUT, { recursive: true });
for (const [name, text] of Object.entries(FILES)) {
  const file = join(OUTPUT, name);
  if (!isCheck) writeFileSync(file, text);
  else if (!existsSync(file) || readFileSync(file, "utf8") !== text) {
    stale.push(name);
  }
}
if (stale.length > 0) {
  console.error(`Stale: ${stale.join(", ")}. Run \`bun run skill:build\`.`);
  process.exit(1);
}
console.log(
  `${isCheck ? "Checked" : "Wrote"} ${components.length} components, ${features.length} data table features, the server contract, the examples and the theme file.`,
);
