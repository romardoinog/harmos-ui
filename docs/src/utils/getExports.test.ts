import { describe, expect, it } from "vitest";

import { type DataTablePageApi, type PageLink } from "../types/api.types";
import { getExports } from "./getExports";

const FEATURE_PAGE: DataTablePageApi = { tables: [], propPages: null };
const REFERENCE_PAGE: DataTablePageApi = {
  tables: [],
  propPages: new Map<string, PageLink>(),
};

function getPackages(items: ReadonlyArray<{ packageName: string }>) {
  return items.map(({ packageName }) => packageName);
}

describe("the components and functions of a page", () => {
  it("a component page gets the Toolbar of Harmos UI", () => {
    const { main, components, functions } = getExports(
      ["AppBar", "Toolbar"],
      null,
    );

    expect(main).toBeNull();
    expect(components.map(({ name }) => name)).toEqual(["AppBar", "Toolbar"]);
    expect(getPackages(components)).toEqual([
      "@romardoinog/harmos-ui",
      "@romardoinog/harmos-ui",
    ]);
    expect(functions).toEqual([]);
  });

  it("a data table page gets the Toolbar of the data table", () => {
    const { components } = getExports(["Toolbar"], FEATURE_PAGE);

    expect(getPackages(components)).toEqual([
      "@romardoinog/harmos-ui-data-table",
    ]);
  });

  it("a feature page leaves out DataTable and keeps the functions apart", () => {
    const { main, components, functions } = getExports(
      ["DataTable", "UndoButton", "useDataTable"],
      FEATURE_PAGE,
    );

    expect(main).toBeNull();
    expect(components.map(({ name }) => name)).toEqual(["UndoButton"]);
    expect(functions.map(({ name }) => name)).toEqual(["useDataTable"]);
  });

  it("the page with all names shows DataTable as the main component only", () => {
    const { main, components } = getExports(["DataTable"], REFERENCE_PAGE);

    expect(main?.name).toBe("DataTable");
    expect(components).toEqual([]);
  });

  it("a name that neither package has is left out", () => {
    expect(getExports(["NoSuchName"], null)).toEqual({
      main: null,
      components: [],
      functions: [],
    });
  });
});
