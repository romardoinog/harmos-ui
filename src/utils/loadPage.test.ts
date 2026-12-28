import { describe, expect, it } from "vitest";

import componentPagination from "../content/components/pagination";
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
