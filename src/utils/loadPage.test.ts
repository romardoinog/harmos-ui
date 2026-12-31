import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import LazyGuideText from "../components/organisms/LazyGuideText";
import componentPagination from "../content/components/pagination";
import dataSourceDoc from "../content/data-table/data-source";
import dataTablePagination from "../content/data-table/pagination";
import { loadPage } from "./loadPage";

describe("the loader of a page", () => {
  it.each([
    ["components" as const, componentPagination],
    ["data-table" as const, dataTablePagination],
  ])(
    "returns the page of its own folder for a slug that both folders have: %s",
    async (folder, doc) => {
      const page = await loadPage(folder, "pagination");

      expect(page?.doc).toEqual(doc);
      expect(page?.api.importCode).toEqual(expect.any(String));
    },
  );

  it.each([
    ["components" as const, "no-such-page"],
    ["data-table" as const, "no-such-page"],
    ["components" as const, "sorting"],
    ["data-table" as const, "button"],
    ["components" as const, "__proto__"],
    ["components" as const, "constructor"],
    ["components" as const, "../components/button"],
    ["data-table" as const, "../components/button"],
  ])("returns null in %s for %j", async (folder, slug) => {
    expect(await loadPage(folder, slug)).toBeNull();
  });
});

describe("the Markdown parser of a page", () => {
  // The first import of the Markdown parser takes seconds when every test file runs at once.
  // It loads here, so no test pays for it inside its own time limit.
  beforeAll(async () => {
    await import("../components/organisms/GuideText");
  }, 30_000);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    { folder: "data-table" as const, slug: "data-source", calls: 1 },
    { folder: "data-table" as const, slug: "sorting", calls: 0 },
    { folder: "components" as const, slug: "button", calls: 0 },
    { folder: "data-table" as const, slug: "no-such-page", calls: 0 },
  ])(
    "is loaded $calls times for $folder/$slug",
    async ({ folder, slug, calls }) => {
      const preload = vi.spyOn(LazyGuideText, "preload");

      await loadPage(folder, slug);

      expect(preload).toHaveBeenCalledTimes(calls);
    },
  );

  // In a browser, the router removes `preload` after the first load, so a second visit has none.
  it("is not needed again to return the page after its first load in a browser", async () => {
    const { preload } = LazyGuideText;
    LazyGuideText.preload = undefined;
    try {
      const page = await loadPage("data-table", "data-source");

      expect(page?.doc).toEqual(dataSourceDoc);
    } finally {
      LazyGuideText.preload = preload;
    }
  });
});
