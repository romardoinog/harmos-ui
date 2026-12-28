import { beforeAll, describe, expect, it } from "vitest";

import { renderAllPages } from "./renderPage";

/** Returns the level of each heading in the HTML, in order. */
function getHeadingLevels(html: string): Array<number> {
  return Array.from(html.matchAll(/<h([1-6])\b/g), (match) => Number(match[1]));
}

describe("the order of the headings of each page", () => {
  let levelsByAddress: ReadonlyMap<string, Array<number>> = new Map();

  // The hook renders about 170 pages, which takes longer than the default of 10 seconds.
  beforeAll(async () => {
    const pages = await renderAllPages();
    levelsByAddress = new Map(
      Array.from(pages, ([address, html]) => [address, getHeadingLevels(html)]),
    );
  }, 180_000);

  it("the first heading of every address is an h1", () => {
    const wrong = Array.from(levelsByAddress)
      .filter(([, levels]) => levels[0] !== 1)
      .map(([address, levels]) => `${address}: h${levels[0] ?? "?"}`);

    expect(levelsByAddress.size).toBeGreaterThan(100);
    expect(wrong).toEqual([]);
  });

  it("every address has exactly one h1", () => {
    const wrong = Array.from(levelsByAddress)
      .filter(
        ([, levels]) => levels.filter((level) => level === 1).length !== 1,
      )
      .map(
        ([address, levels]) =>
          `${address}: ${levels.filter((level) => level === 1).length} h1`,
      );

    expect(wrong).toEqual([]);
  });

  it("no heading is more than one level below the heading before it", () => {
    const wrong: Array<string> = [];
    for (const [address, levels] of levelsByAddress) {
      for (const [index, level] of levels.entries()) {
        const before = levels[index - 1];
        if (before != null && level > before + 1) {
          wrong.push(`${address}: h${before} then h${level}`);
          break;
        }
      }
    }

    expect(wrong).toEqual([]);
  });
});
