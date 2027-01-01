import { beforeAll, describe, expect, it, vi } from "vitest";

import { COMPONENT_DOCS } from "../content/componentDocs";
import buttonDoc from "../content/components/button";
import { DATA_TABLE_DOCS } from "../content/dataTableDocs";
import { GUIDE_DOCS } from "../content/guideDocs";
import { API } from "../generated/api";
import { type ComponentDoc } from "../types/docs.types";
import { getMarkdownPages, type MarkdownPage } from "./getMarkdownPages";
import { loadExampleCode } from "./loadExampleCode";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PROPS_TABLE_HEAD = "| Name | Type | Default | Description |";
const FENCE_OPEN = /^\s*(`{3,}|~{3,})/;
const FORBIDDEN_NAMES = /\bMUI\b|@mui|Material UI/i;
const RELATIVE_LINK = /\]\(\s*<?\.\/|^\s{0,3}\[[^\]]+\]:\s*<?\.\//;

/** Counts cells in a Markdown table row, counting only `|` with no `\` before it. */
function countTableCells(row: string): number {
  let pipes = 0;
  for (let index = 0; index < row.length; index += 1) {
    if (row[index] === "|" && row[index - 1] !== "\\") pipes += 1;
  }
  return pipes - 1;
}

/** Checks whether a line closes an open fenced code block. */
function isFenceClose(
  line: string,
  fence: { char: string; length: number },
): boolean {
  const trimmed = line.trim();
  if (trimmed.length < fence.length) return false;
  for (const character of trimmed) {
    if (character !== fence.char) return false;
  }
  return true;
}

/** Strips the top `# ...` heading and rewrites relative file links as the agent guide pages do. */
function readPackageAgentGuide(packageName: string, folder: string): string {
  const path = join(ROOT, "node_modules", packageName, "AGENTS.md");
  return readFileSync(path, "utf8")
    .replace(/^# .+\n+/, "")
    .replaceAll("](./", `](${folder}/`)
    .trim();
}

/** Finds lines naming `MUI`, `@mui` or `Material UI` with their 1-based line numbers. */
function findForbiddenNames(source: string, text: string): Array<string> {
  const matches: Array<string> = [];
  for (const [index, line] of text.split("\n").entries()) {
    if (FORBIDDEN_NAMES.test(line)) {
      matches.push(`${source}:${index + 1}: ${line.trim()}`);
    }
  }
  return matches;
}

/** Finds lines with a Markdown link starting with `./` outside code blocks. */
function findRelativeLinks(source: string, text: string): Array<string> {
  const matches: Array<string> = [];
  let fence: { char: string; length: number } | null = null;

  for (const [index, line] of text.split("\n").entries()) {
    if (fence != null) {
      if (isFenceClose(line, fence)) fence = null;
      continue;
    }
    const open = line.match(FENCE_OPEN)?.[1];
    if (open != null) {
      fence = { char: open[0] ?? "`", length: open.length };
      continue;
    }
    const withoutCode = line.replace(/(`+)(?!`)(?:(?!\1).)*\1/g, "");
    if (RELATIVE_LINK.test(withoutCode)) {
      matches.push(`${source}:${index + 1}: ${line.trim()}`);
    }
  }

  return matches;
}

let pages: ReadonlyArray<MarkdownPage> = [];
let pagesByPath = new Map<string, MarkdownPage>();

beforeAll(async () => {
  pages = await getMarkdownPages();
  pagesByPath = new Map(pages.map((page) => [page.path, page]));
});

describe("getMarkdownPages", () => {
  it("returns one entry per component, data table page and guide with unique .md paths", () => {
    const expectedPaths = [
      ...GUIDE_DOCS.map((doc) => `/guides/${doc.slug}.md`),
      ...COMPONENT_DOCS.map((doc) => `/components/${doc.slug}.md`),
      ...DATA_TABLE_DOCS.map((doc) => `/data-table/${doc.slug}.md`),
    ];
    const actualPaths = pages.map((page) => page.path);

    expect(actualPaths.every((path) => path.endsWith(".md"))).toBe(true);
    expect(new Set(actualPaths).size).toBe(actualPaths.length);
    expect([...actualPaths].sort()).toEqual([...expectedPaths].sort());
  });

  it("starts each text with # <title> and ends it with exactly one line break", () => {
    const titlesByPath = new Map<string, string>([
      ...GUIDE_DOCS.map(
        (doc) => [`/guides/${doc.slug}.md`, doc.title] as const,
      ),
      ...COMPONENT_DOCS.map(
        (doc) => [`/components/${doc.slug}.md`, doc.title] as const,
      ),
      ...DATA_TABLE_DOCS.map(
        (doc) => [`/data-table/${doc.slug}.md`, doc.title] as const,
      ),
    ]);

    const problems: Array<string> = [];
    for (const { path, text } of pages) {
      const title = titlesByPath.get(path);
      if (title == null || !text.startsWith(`# ${title}\n`)) {
        problems.push(`${path}: does not start with "# ${title ?? "?"}"`);
      }
      if (!text.endsWith("\n") || text.endsWith("\n\n")) {
        problems.push(`${path}: does not end with exactly one line break`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("writes /components/button.md with summary, import, examples, props table and native props note", async () => {
    const buttonPage = pagesByPath.get("/components/button.md");

    expect(buttonPage).toBeDefined();
    if (buttonPage == null) return;

    const { text } = buttonPage;
    expect(text).toContain(buttonDoc.summary);
    expect(text).toContain(
      '```tsx\nimport { Button } from "@romardoinog/harmos-ui";\n```',
    );

    expect(buttonDoc.examples.length).toBeGreaterThan(0);
    for (const example of buttonDoc.examples) {
      const code = await loadExampleCode("button", example.file);
      expect(text).toContain(
        `### ${example.title}\n\n${example.text}\n\n\`\`\`tsx\n${code}\n\`\`\``,
      );
    }

    expect(text).toContain(`## API Reference\n\n### Button`);
    expect(text).not.toMatch(/^## API$/m);
    expect(text).toContain(`${PROPS_TABLE_HEAD}\n|---|---|---|---|`);

    const buttonApi = API.components.Button;
    expect(buttonApi).toBeDefined();
    if (buttonApi == null) return;

    for (const prop of buttonApi.props) {
      expect(text).toContain(`| \`${prop.name}\` |`);
    }

    expect(text).toContain(
      "It also takes every other prop of its `button` element, for example `id`, `aria-label` and event handlers.",
    );
  });

  it("omits ## Examples on pages without examples", () => {
    const docsWithoutExamples = [
      ...COMPONENT_DOCS.filter((doc) => doc.examples.length === 0).map(
        (doc) => `/components/${doc.slug}.md`,
      ),
      ...DATA_TABLE_DOCS.filter((doc) => doc.examples.length === 0).map(
        (doc) => `/data-table/${doc.slug}.md`,
      ),
    ];

    expect(docsWithoutExamples).toContain("/data-table/reference.md");

    for (const path of docsWithoutExamples) {
      const page = pagesByPath.get(path);
      expect(page).toBeDefined();
      expect(page?.text).not.toMatch(/^## Examples$/m);
    }
  });

  it("keeps the same cell count on every row of every props table", () => {
    let tableCount = 0;
    const problems: Array<string> = [];

    for (const { path, text } of pages) {
      const lines = text.split("\n");
      let fence: { char: string; length: number } | null = null;

      for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index] ?? "";
        if (fence != null) {
          if (isFenceClose(line, fence)) fence = null;
          continue;
        }
        const open = line.match(FENCE_OPEN)?.[1];
        if (open != null) {
          fence = { char: open[0] ?? "`", length: open.length };
          continue;
        }
        if (line !== PROPS_TABLE_HEAD) continue;

        tableCount += 1;
        const headCells = countTableCells(line);
        let rowIndex = index + 1;
        while (rowIndex < lines.length && (lines[rowIndex] ?? "") !== "") {
          const row = lines[rowIndex] ?? "";
          const rowCells = countTableCells(row);
          if (rowCells !== headCells) {
            problems.push(
              `${path}:${rowIndex + 1} (${rowCells} cells, expected ${headCells}): ${row}`,
            );
          }
          rowIndex += 1;
        }
        index = rowIndex - 1;
      }
    }

    expect(tableCount).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });

  it("wraps a code block that holds a fence in a longer fence", async () => {
    const tripleFenceCode = 'const snippet = "```tsx\\n<Button />\\n```";';
    const quadFenceCode = 'const snippet = "````md\\n```tsx\\n```\\n````";';
    const fixtureDocs: ReadonlyArray<ComponentDoc> = [
      {
        slug: "fence-demo",
        title: "Fence demo",
        group: "Inputs",
        summary: "Shows code blocks that hold backtick fences.",
        api: [],
        examples: [
          {
            file: "TripleFence",
            title: "Triple fence",
            text: "Holds three backticks.",
          },
          {
            file: "QuadFence",
            title: "Quad fence",
            text: "Holds four backticks.",
          },
        ],
      },
    ];

    vi.resetModules();
    vi.doMock("../content/componentDocs", () => ({
      COMPONENT_DOCS: fixtureDocs,
    }));
    vi.doMock("../content/dataTableDocs", () => ({
      DATA_TABLE_DOCS: [],
    }));
    vi.doMock("../content/guideDocs", () => ({
      GUIDE_DOCS: [],
    }));
    vi.doMock("./loadExampleCode", () => ({
      loadExampleCode: async (_folder: string, file: string) =>
        file === "TripleFence" ? tripleFenceCode : quadFenceCode,
    }));

    try {
      const fresh = await import("./getMarkdownPages");
      const result = await fresh.getMarkdownPages();

      expect(result).toHaveLength(1);
      const text = result[0]?.text ?? "";
      expect(text).toContain(`\`\`\`\`tsx\n${tripleFenceCode}\n\`\`\`\``);
      expect(text).toContain(`\`\`\`\`\`tsx\n${quadFenceCode}\n\`\`\`\`\``);
    } finally {
      vi.doUnmock("../content/componentDocs");
      vi.doUnmock("../content/dataTableDocs");
      vi.doUnmock("../content/guideDocs");
      vi.doUnmock("./loadExampleCode");
      vi.resetModules();
    }
  });

  it("includes each package AGENTS.md in its agent guide", () => {
    const componentsGuide = pagesByPath.get("/guides/agent-guide.md");
    const dataTableGuide = pagesByPath.get("/data-table/agent-guide.md");

    expect(componentsGuide).toBeDefined();
    expect(dataTableGuide).toBeDefined();

    const componentsText = readPackageAgentGuide(
      "@romardoinog/harmos-ui",
      "/harmos-ui",
    );
    const dataTableText = readPackageAgentGuide(
      "@romardoinog/harmos-ui-data-table",
      "/harmos-ui-data-table",
    );

    expect(componentsGuide?.text).toContain(componentsText);
    expect(dataTableGuide?.text).toContain(dataTableText);
  });

  it("has no Markdown link starting with ./ outside of code blocks", () => {
    const matches = pages.flatMap(({ path, text }) =>
      findRelativeLinks(path, text),
    );

    expect(matches).toEqual([]);
  });

  it("does not name MUI, @mui or Material UI in any Markdown page or public/llms.txt", () => {
    const matches = pages.flatMap(({ path, text }) =>
      findForbiddenNames(path, text),
    );
    const llmsText = readFileSync(join(ROOT, "public/llms.txt"), "utf8");
    matches.push(...findForbiddenNames("public/llms.txt", llmsText));

    expect(matches).toEqual([]);
  });

  it("does not name Harmos UI in any Markdown page except the agent guides, or in public/llms.txt", () => {
    const oldBrand = /Harmos\s+UI/;
    const skipped = new Set([
      "/guides/agent-guide.md",
      "/data-table/agent-guide.md",
    ]);
    const matches = pages
      .filter(({ path, text }) => !skipped.has(path) && oldBrand.test(text))
      .map(({ path }) => path);
    const llmsText = readFileSync(join(ROOT, "public/llms.txt"), "utf8");
    if (oldBrand.test(llmsText)) matches.push("public/llms.txt");

    expect(matches).toEqual([]);
  });

  it("starts the generated Markdown of /components/fab with # Fab", () => {
    const text = pagesByPath.get("/components/fab.md")?.text;

    expect(text).toBeDefined();
    expect(text?.split("\n")[0]).toBe("# Fab");
  });

  it("writes no Built with line on the page of Calendar, which has nothing to list", () => {
    const text = pagesByPath.get("/components/calendar.md")?.text;

    expect(text).toBeDefined();
    const lines = (text ?? "").split("\n");
    expect(lines).toContain("### Calendar");
    expect(lines.filter((line) => line.startsWith("Built with:"))).toEqual([]);
  });

  it("writes the Built with line under the description of DatePicker", () => {
    const text = pagesByPath.get("/components/date-picker.md")?.text;
    const description = API.components.DatePicker?.description;

    expect(text).toBeDefined();
    expect(description).toBeDefined();
    const lines = (text ?? "").split("\n").filter((line) => line !== "");
    const start = lines.indexOf("### DatePicker");
    expect(lines.slice(start, start + 3)).toEqual([
      "### DatePicker",
      description,
      "Built with: [Calendar](/components/calendar#api-Calendar)",
    ]);
  });
});
