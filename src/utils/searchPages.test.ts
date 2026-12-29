import { describe, expect, it } from "vitest";

import { type SearchResult } from "../types/page.types";
import { searchPages } from "./searchPages";

const COMPONENTS_OVERVIEW: SearchResult = {
  kind: "overview",
  slug: "components",
  hash: null,
  title: "Components",
  summary: "Every page of the components and the data table, by group.",
};

const DATA_TABLE_OVERVIEW: SearchResult = {
  kind: "overview",
  slug: "data-table",
  hash: null,
  title: "Data table",
  summary: "A running table, every feature and the install.",
};

describe("searchPages", () => {
  it("ranks the Data table overview first for 'data table'", () => {
    const results = searchPages("data table");

    expect(results[0]).toEqual(DATA_TABLE_OVERVIEW);
  });

  it("includes the Data table overview for 'data grid'", () => {
    const results = searchPages("data grid");

    expect(results).toContainEqual(DATA_TABLE_OVERVIEW);
  });

  it("returns matches holding every word in 'sort multiple' including both multi-column sorting props", () => {
    const results = searchPages("sort multiple");

    expect(results.length).toBeGreaterThan(0);
    for (const result of results) {
      const text = `${result.title} ${result.summary}`.toLowerCase();
      expect(text).toContain("sort");
      expect(text).toContain("multiple");
    }

    const titles = results.map((result) => result.title);
    expect(titles).toContain("multipleColumnsSortingMode");
    expect(titles).toContain("disableMultipleColumnsSorting");
  });

  it.each(["column group", "date"])(
    "returns all matches without cutting at 8 for %j",
    (query) => {
      const results = searchPages(query);

      expect(results.length).toBeGreaterThan(8);
    },
  );

  it.each(["zzz-no-such-match", "data zzz-no-such-match"])(
    "returns an empty list when no entry matches %j",
    (query) => {
      expect(searchPages(query)).toEqual([]);
    },
  );

  it.each(["", "   ", "\t\n "])(
    "returns the 8 starting pages beginning with the two overviews for empty query %j",
    (query) => {
      const results = searchPages(query);

      expect(results).toHaveLength(8);
      expect(results[0]).toEqual(COMPONENTS_OVERVIEW);
      expect(results[1]).toEqual(DATA_TABLE_OVERVIEW);
    },
  );

  it("ranks the exact Components overview first for 'components'", () => {
    const results = searchPages("components");

    expect(results.length).toBeGreaterThan(1);
    expect(results[0]).toEqual(COMPONENTS_OVERVIEW);
  });

  it.each(["  Data Table  ", "DATA TABLE"])(
    "ignores case and leading or trailing whitespace for %j",
    (query) => {
      const results = searchPages(query);

      expect(results[0]).toEqual(DATA_TABLE_OVERVIEW);
    },
  );

  it("ranks exact title matches before prefix matches and prefix matches before other matches", () => {
    const query = "button";
    const results = searchPages(query);
    const ranks = results.map((result) => {
      const title = result.title.toLowerCase();
      if (title === query) return 0;
      if (title.startsWith(query)) return 1;
      return 2;
    });

    expect(ranks).toContain(0);
    expect(ranks).toContain(1);
    expect(ranks).toContain(2);

    let previous = -1;
    for (const rank of ranks) {
      expect(rank).toBeGreaterThanOrEqual(previous);
      previous = rank;
    }
  });
});

describe("searchPages with the export names and aliases", () => {
  it.each([
    ["alert dialog", "AlertDialog"],
    ["alertdialog", "AlertDialog"],
    ["floating action button", "Fab"],
    ["fab", "Fab"],
    ["toggle button", "ToggleButton"],
    ["text field", "TextField"],
    ["input otp", "InputOTP"],
    ["Alert Dialog", "AlertDialog"],
  ])("ranks %j first as %j", (query, title) => {
    expect(searchPages(query)[0]?.title).toBe(title);
  });

  it("ranks Alert before AlertDialog for 'alert'", () => {
    const results = searchPages("alert");
    const titles = results.map((result) => result.title);

    expect(titles).toContain("Alert");
    expect(titles).toContain("AlertDialog");
    expect(results[0]?.title).toBe("Alert");
    expect(titles.indexOf("Alert")).toBeLessThan(titles.indexOf("AlertDialog"));
  });

  it("includes all button components for 'button'", () => {
    const titles = searchPages("button").map((result) => result.title);

    expect(titles).toEqual(
      expect.arrayContaining([
        "Button",
        "ButtonGroup",
        "IconButton",
        "ToggleButton",
        "Fab",
      ]),
    );
  });
});
