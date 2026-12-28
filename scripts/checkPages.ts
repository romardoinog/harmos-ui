import { GUIDE_DOCS } from "../src/content/guideDocs";
import { type ComponentDoc, type DataTableDoc } from "../src/types/docs.types";
import { findBrokenLinks } from "./findBrokenLinks";
import { readPages } from "./readPages";

import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/*
 * Checks the build: every page of the site has its own HTML file in `dist/client`, every page
 * with a button for AI agents has its Markdown file, every redirect has its file, every link
 * leads somewhere, and `404.html` holds the "not found" page, so a static host can serve the
 * site. Run it after `vite build` and `writeNotFoundPage.ts`.
 */

const OUTPUT = new URL("../dist/client/", import.meta.url);
/** The heading of `NotFoundView`. A file with it holds no page. */
const NOT_FOUND_TEXT = "This page does not exist";
/** Each redirect of the router, from the old address to the new one. No page links to an old address. */
const REDIRECTS = [["/components/data-table", "/data-table"]] as const;

/** Returns the message of a page without a good HTML file, or null. */
function findProblem(path: string): string | null {
  const file = new URL(`.${path}/index.html`.replace("//", "/"), OUTPUT);
  if (!existsSync(file)) return `${path}: the build wrote no HTML file.`;
  const html = readFileSync(file, "utf8");
  if (!html.includes("<h1")) return `${path}: the HTML file has no heading.`;
  if (html.includes(NOT_FOUND_TEXT)) {
    return `${path}: the HTML file holds the "not found" page.`;
  }
  return null;
}

/** Returns the message of a page without a Markdown file, or null. The build copies the file from `public`. */
function findMarkdownProblem(path: string): string | null {
  if (existsSync(new URL(`.${path}.md`, OUTPUT))) return null;
  return `${path}: the build has no Markdown file. Run \`bun run api\` before the build.`;
}

/** Returns the message of a missing or wrong `404.html`, or null. A static host serves that file for an unknown address. */
function findNotFoundProblem(): string | null {
  const file = new URL("404.html", OUTPUT);
  if (!existsSync(file)) {
    return "404.html: the build wrote no page for an unknown address.";
  }
  if (!readFileSync(file, "utf8").includes(NOT_FOUND_TEXT)) {
    return '404.html: the file does not hold the "not found" page.';
  }
  return null;
}

/** Returns the message of a missing or wrong redirect, or null. The build writes one as a file that sends the browser on. */
function findRedirectProblem([from, to]: readonly [string, string]):
  | string
  | null {
  const file = new URL(`.${from}/index.html`, OUTPUT);
  if (existsSync(file) && readFileSync(file, "utf8").includes(`url=${to}"`)) {
    return null;
  }
  return `${from}: the build wrote no redirect to ${to}.`;
}

const [components, dataTablePages] = await Promise.all([
  readPages<ComponentDoc>("components"),
  readPages<DataTableDoc>("data-table"),
]);
const docPaths = [
  ...GUIDE_DOCS.map(({ slug }) => `/guides/${slug}`),
  ...components.map(({ slug }) => `/components/${slug}`),
  ...dataTablePages.map(({ slug }) => `/data-table/${slug}`),
];
const paths = ["/", "/components", "/data-table", ...docPaths];

if (!existsSync(OUTPUT)) {
  console.error(`There is no build in ${fileURLToPath(OUTPUT)}.`);
  process.exit(1);
}
const problems = [
  ...paths.map(findProblem),
  ...docPaths.map(findMarkdownProblem),
  ...REDIRECTS.map(findRedirectProblem),
  findNotFoundProblem(),
  ...findBrokenLinks(fileURLToPath(OUTPUT)),
].filter((problem) => problem != null);
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exit(1);
console.log(
  `Each of the ${paths.length} pages has its own HTML file, and ${docPaths.length} pages have a Markdown file.`,
);
