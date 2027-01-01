import { beforeAll, describe, expect, it } from "vitest";

import buttonDoc from "../content/components/button";
import dataSourceDoc from "../content/data-table/data-source";
import sortingDoc from "../content/data-table/sorting";
import { getMarkdownPages, type MarkdownPage } from "./getMarkdownPages";
import { loadExampleCode } from "./loadExampleCode";

import { readFileSync } from "node:fs";
import { join } from "node:path";

let pages: ReadonlyArray<MarkdownPage> = [];

beforeAll(async () => {
  pages = await getMarkdownPages();
});

const getText = (path: string) =>
  pages.find((page) => page.path === path)?.text;

/** Reads the version from the `package.json` of a package, so a new version does not break the test. */
const readVersion = (folder: string): string => {
  const path = join(
    import.meta.dirname,
    "../../../packages",
    folder,
    "package.json",
  );
  const manifest: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (
    typeof manifest !== "object" ||
    manifest == null ||
    !("version" in manifest) ||
    typeof manifest.version !== "string"
  ) {
    throw new Error(`The file ${path} has no version.`);
  }
  return manifest.version;
};

describe("the versions in a Markdown copy", () => {
  it("names the versions of the two packages in the installation page", () => {
    const core = readVersion("harmos-ui");
    const table = readVersion("harmos-ui-data-table");

    const text = getText("/guides/installation.md");

    expect(text).toContain(
      `This site documents version ${core} of \`@romardoinog/harmos-ui\` and version ${table} of \`@romardoinog/harmos-ui-data-table\`.`,
    );
    expect(text).not.toContain("{{version:");
  });
});

describe("the longer text in a Markdown copy", () => {
  it("stands between the example Fresh values and the API of the data source page", async () => {
    const text = getText("/data-table/data-source.md");
    const example = dataSourceDoc.examples.find(
      ({ title }) => title === "Fresh values",
    );

    expect(text).toBeDefined();
    expect(example).toBeDefined();
    if (text == null || example == null) return;

    const code = await loadExampleCode("data-table/data-source", example.file);
    const lastExample = `### ${example.title}\n\n${example.text}\n\n\`\`\`tsx\n${code}\n\`\`\``;

    const start = text.indexOf(lastExample);
    const api = text.indexOf("\n## API Reference\n");

    expect(start).toBeGreaterThanOrEqual(0);
    expect(api).toBeGreaterThan(start);

    // What follows the last example, so a failure shows the heading that stands there.
    const rest = text.slice(start + lastExample.length);

    expect(rest).toMatch(/^\n\n## Server contract\n/);
    expect(text.indexOf("\n## API Reference\n")).toBeGreaterThan(
      text.indexOf("\n## Server contract\n"),
    );
  });

  it("is not in the copy of a page without it", () => {
    const text = getText("/data-table/sorting.md");

    expect(text).toBeDefined();
    expect(text).not.toContain("## Server contract");
  });

  it("stands trimmed, with one empty line before the API", () => {
    const guide = dataSourceDoc.guide.trim();

    expect(guide).not.toBe("");
    expect(getText("/data-table/data-source.md")).toContain(
      `\n\n${guide}\n\n## API Reference\n`,
    );
  });

  it.each([
    {
      path: "/data-table/sorting.md",
      folder: "data-table/sorting",
      examples: sortingDoc.examples,
    },
    {
      path: "/components/button.md",
      folder: "button",
      examples: buttonDoc.examples,
    },
  ])(
    "adds no empty part between the examples and the API of $path",
    async ({ path, folder, examples }) => {
      const text = getText(path);
      const example = examples.at(-1);

      expect(text).toBeDefined();
      expect(example).toBeDefined();
      if (text == null || example == null) return;

      const code = await loadExampleCode(folder, example.file);
      const lastExample = `### ${example.title}\n\n${example.text}\n\n\`\`\`tsx\n${code}\n\`\`\``;
      const start = text.indexOf(lastExample);

      expect(start).toBeGreaterThanOrEqual(0);
      expect(text.slice(start + lastExample.length)).toMatch(
        /^\n\n## API Reference\n/,
      );
    },
  );
});
