import { describe, expect, it } from "vitest";

import { COMPONENT_DOCS } from "../content/componentDocs";
import { DATA_TABLE_DOCS } from "../content/dataTableDocs";

import { posix } from "node:path";

/** The text of each example file by its name, for example `button/Basic`. */
const SOURCES: ReadonlyMap<string, string> = new Map(
  Object.entries(
    import.meta.glob<string>(
      ["../examples/**/*.tsx", "!../examples/**/*.test.tsx"],
      { eager: true, import: "default", query: "?raw" },
    ),
  ).map(([path, code]) => [
    path.slice("../examples/".length, -".tsx".length),
    code,
  ]),
);

/** The examples that a page names. */
const NAMED: ReadonlyArray<string> = [
  ...COMPONENT_DOCS.flatMap(({ slug, examples }) =>
    examples.map(({ file }) => `${slug}/${file}`),
  ),
  ...DATA_TABLE_DOCS.flatMap(({ slug, examples }) =>
    examples.map(({ file }) => `data-table/${slug}/${file}`),
  ),
];

/** The examples that the home page shows. */
const HOME: ReadonlyArray<string> = ["home/InviteCard", "home/Orders"];

/** The examples that another example imports. */
const IMPORTED: ReadonlySet<string> = new Set(
  Array.from(SOURCES).flatMap(([name, code]) =>
    Array.from(
      code.matchAll(/(?:from |import\()"(\.{1,2}\/[^"]+)"/g),
      (match) => posix.join(posix.dirname(name), match[1] ?? ""),
    ),
  ),
);

describe("the examples and the pages", () => {
  it("have a file for each example that a page names", () => {
    expect(NAMED).toContain("data-table/start/CustomCells");
    expect(NAMED.filter((name) => !SOURCES.has(name))).toEqual([]);
  });

  it("use each example file: a page, the home page or another example", () => {
    const used = new Set([...NAMED, ...HOME, ...IMPORTED]);

    expect(Array.from(SOURCES.keys())).toEqual(
      expect.arrayContaining([...HOME]),
    );
    expect(
      Array.from(SOURCES.keys()).filter((name) => !used.has(name)),
    ).toEqual([]);
  });
});
