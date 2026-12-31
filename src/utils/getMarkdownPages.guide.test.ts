import { beforeAll, describe, expect, it } from "vitest";

import dataSourceDoc from "../content/data-table/data-source";
import { getMarkdownPages, type MarkdownPage } from "./getMarkdownPages";
import { loadExampleCode } from "./loadExampleCode";

let pages: ReadonlyArray<MarkdownPage> = [];

beforeAll(async () => {
  pages = await getMarkdownPages();
});

const getText = (path: string) =>
  pages.find((page) => page.path === path)?.text;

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
    const api = text.indexOf("\n## API\n");

    expect(start).toBeGreaterThanOrEqual(0);
    expect(api).toBeGreaterThan(start);

    // What follows the last example, so a failure shows the heading that stands there.
    const rest = text.slice(start + lastExample.length);

    expect(rest).toMatch(/^\n\n## Server contract\n/);
    expect(text.indexOf("\n## API\n")).toBeGreaterThan(
      text.indexOf("\n## Server contract\n"),
    );
  });

  it("is not in the copy of a page without it", () => {
    const text = getText("/data-table/sorting.md");

    expect(text).toBeDefined();
    expect(text).not.toContain("## Server contract");
  });
});
