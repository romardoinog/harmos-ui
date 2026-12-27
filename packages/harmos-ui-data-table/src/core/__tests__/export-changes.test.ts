import { describe, expect, it } from "vitest";

import { type DataTableProps } from "../../types/props";
import { type DataTableInitialState } from "../../types/state";
import createTable from "../create-table";

const PROPS: DataTableProps = {
  label: "People",
  rows: [{ id: 1, name: "Ana", price: 1 }],
  columns: [{ field: "name" }, { field: "price", type: "number" }],
};

const STORED: DataTableInitialState = {
  columns: { columnVisibilityModel: { price: false } },
  sorting: { sortModel: [{ field: "name", sort: "desc" }] },
  pagination: { paginationModel: { page: 0, pageSize: 10 } },
  density: "compact",
};

const setup = (initialState?: DataTableInitialState) =>
  createTable({ ...PROPS, initialState }).table.api;

describe("exportState with onlyChanges", () => {
  it("keeps the settings of initialState that differ from the defaults", () => {
    const api = setup(STORED);

    expect(api.exportState({ onlyChanges: true })).toMatchObject(STORED);
  });

  it("keeps the earlier changes when a stored difference is passed back", () => {
    const first = setup();
    first.setColumnVisibility("price", false);
    const second = setup(first.exportState({ onlyChanges: true }));

    second.setDensity("compact");

    expect(second.exportState({ onlyChanges: true })).toMatchObject({
      columns: { columnVisibilityModel: { price: false } },
      density: "compact",
    });
  });

  it("leaves out a setting that is back at its default", () => {
    const api = setup({ density: "compact" });

    api.setDensity("standard");

    expect(api.exportState({ onlyChanges: true }).density).toBeUndefined();
  });

  it("is empty for a table that shows its defaults", () => {
    expect(setup().exportState({ onlyChanges: true })).toEqual({});
  });
});
