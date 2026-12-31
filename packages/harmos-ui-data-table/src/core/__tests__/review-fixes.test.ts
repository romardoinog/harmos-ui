import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { type FilterModel } from "../../features/filtering/types";
import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { type PaginationModel } from "../../features/pagination/types";
import { type SortModel } from "../../features/sorting/types";
import { type DataTableColumn } from "../../types/column";
import { type DataTableProps } from "../../types/props";
import { type DataTableInitialState } from "../../types/state";
import createTable from "../create-table";

beforeAll(async () => {
  await loadFormulaRuntime();
});

const COLUMNS: ReadonlyArray<DataTableColumn> = [
  { field: "name" },
  { field: "n", type: "number" },
];

/** The id of each row is one more than its `n`. */
const ROWS = Array.from({ length: 100 }, (_, index) => ({
  id: index + 1,
  name: `row ${index}`,
  n: index,
}));

const BASE: DataTableProps = { label: "Items", columns: COLUMNS, rows: ROWS };

const AT_LEAST_10: FilterModel = {
  items: [{ id: 1, field: "n", operator: ">=", value: 10 }],
};
const AT_LEAST_50: FilterModel = {
  items: [{ id: 1, field: "n", operator: ">=", value: 50 }],
};
const UNDER_5: FilterModel = {
  items: [{ id: 1, field: "n", operator: "<", value: 5 }],
};
const BY_N_DOWN: SortModel = [{ field: "n", sort: "desc" }];
const THIRD_PAGE: PaginationModel = { page: 2, pageSize: 10 };

const stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
});

interface HeldModels {
  filterModel?: FilterModel;
  sortModel?: SortModel;
  paginationModel?: PaginationModel;
}

/** An app that keeps some models in its own state and passes each new value back as a prop. */
function createApp(held: HeldModels) {
  const models: HeldModels = { ...held };
  let isDirty = false;
  const base: DataTableProps = {
    ...BASE,
    onFilterModelChange: (filterModel) => {
      if (held.filterModel === undefined) return;
      models.filterModel = filterModel;
      isDirty = true;
    },
    onSortModelChange: (sortModel) => {
      if (held.sortModel === undefined) return;
      models.sortModel = sortModel;
      isDirty = true;
    },
    onPaginationModelChange: (paginationModel) => {
      if (held.paginationModel === undefined) return;
      models.paginationModel = paginationModel;
      isDirty = true;
    },
  };
  const controller = createTable({ ...base, ...models });
  stops.push(controller.start());

  // A render can make the table ask for one more change, as in React.
  function render() {
    for (let turn = 0; turn < 10 && isDirty; turn++) {
      isDirty = false;
      controller.updateProps({ ...base, ...models });
    }
  }

  const { api, selectors } = controller.table;
  return {
    api,
    render,
    pageIds: () => selectors.pageRowIds(),
    /** The app changes a model that it holds. */
    set(next: HeldModels) {
      Object.assign(models, next);
      isDirty = true;
      render();
    },
  };
}

describe("restoreState with a saved page and models of the app", () => {
  const filtered: DataTableInitialState = {
    filter: { filterModel: AT_LEAST_10 },
    pagination: { paginationModel: THIRD_PAGE },
  };
  const sorted: DataTableInitialState = {
    sorting: { sortModel: BY_N_DOWN },
    pagination: { paginationModel: THIRD_PAGE },
  };

  it.each<{
    name: string;
    held: HeldModels;
    saved: DataTableInitialState;
    firstId: number;
  }>([
    {
      name: "a controlled filter",
      held: { filterModel: { items: [] } },
      saved: filtered,
      firstId: 31,
    },
    {
      name: "a controlled page that is already on the saved page",
      held: { paginationModel: THIRD_PAGE },
      saved: filtered,
      firstId: 31,
    },
    {
      name: "a controlled filter and a controlled page on the saved page",
      held: { filterModel: { items: [] }, paginationModel: THIRD_PAGE },
      saved: filtered,
      firstId: 31,
    },
    {
      name: "a controlled sort",
      held: { sortModel: [] },
      saved: sorted,
      firstId: 80,
    },
    {
      name: "a saved sort and a controlled page on the saved page",
      held: { paginationModel: THIRD_PAGE },
      saved: sorted,
      firstId: 80,
    },
    {
      name: "a controlled filter that left one page before",
      held: { filterModel: UNDER_5 },
      saved: filtered,
      firstId: 31,
    },
    {
      name: "a controlled page and a controlled filter that left one page",
      held: {
        filterModel: UNDER_5,
        paginationModel: { page: 0, pageSize: 10 },
      },
      saved: filtered,
      firstId: 31,
    },
    {
      name: "a controlled page on another page",
      held: { paginationModel: { page: 0, pageSize: 25 } },
      saved: filtered,
      firstId: 31,
    },
    {
      name: "no controlled model",
      held: {},
      saved: filtered,
      firstId: 31,
    },
  ])("opens the saved page with $name", ({ held, saved, firstId }) => {
    const app = createApp(held);

    app.api.restoreState(saved);
    app.render();

    expect(app.api.getPaginationModel()).toEqual(THIRD_PAGE);
    expect(app.pageIds()[0]).toBe(firstId);
  });

  it.each<{ name: string; held: HeldModels }>([
    { name: "a controlled filter", held: { filterModel: { items: [] } } },
    { name: "no controlled model", held: {} },
  ])(
    "opens the first page for a saved filter without a page, with $name",
    ({ held }) => {
      const app = createApp(held);
      app.api.setPaginationModel(THIRD_PAGE);

      app.api.restoreState({ filter: { filterModel: AT_LEAST_10 } });
      app.render();

      expect(app.api.getPaginationModel().page).toBe(0);
    },
  );

  it.each<{ name: string; before: FilterModel }>([
    { name: "a new filter", before: { items: [] } },
    // A saved state from storage is a new object with the content of the prop.
    {
      name: "the filter that the app has already",
      before: structuredClone(AT_LEAST_10),
    },
  ])(
    "opens the first page for the next filter of the app after it restored $name",
    ({ before }) => {
      const app = createApp({ filterModel: before });
      app.api.restoreState(filtered);
      app.render();
      app.api.setPage(3);
      app.render();

      app.set({ filterModel: AT_LEAST_50 });

      expect(app.api.getPaginationModel().page).toBe(0);
    },
  );

  it("opens the first page when a person filters after a restore", () => {
    const app = createApp({});
    app.api.restoreState(filtered);

    app.api.setFilterModel(AT_LEAST_50);

    expect(app.api.getPaginationModel().page).toBe(0);
  });
});

type Controller = ReturnType<typeof createTable>;

/** Reads the state, the shown rows and each shown cell, so a late error of a bad value shows. */
function readTable({ table }: Controller) {
  const { api, selectors } = table;
  const fields = api.getVisibleColumns().map((column) => column.field);
  const rows = selectors
    .visibleRowIds()
    .map((id) =>
      fields.map((field) => api.getCellParams(id, field)?.formattedValue),
    );
  return { state: api.exportState(), fields, rows };
}

function startWith(initialState: DataTableInitialState) {
  return readTable(createTable({ ...BASE, initialState }));
}

function restoreInto(saved: DataTableInitialState) {
  const controller = createTable(BASE);
  controller.table.api.restoreState(saved);
  return readTable(controller);
}

/** The parts that stay good next to a damaged one. */
const GOOD: DataTableInitialState = {
  density: "compact",
  sorting: { sortModel: BY_N_DOWN },
  filter: { filterModel: AT_LEAST_10 },
  pagination: { paginationModel: { pageSize: 10 } },
};

const DAMAGED_PARTS = [
  '{"filter":{"filterModel":{}}}',
  '{"filter":{"filterModel":{"items":"ab"}}}',
  '{"filter":{"filterModel":{"items":[null]}}}',
  '{"filter":{"filterModel":{"items":[{"operator":"contains"}]}}}',
  '{"filter":{"filterModel":{"__proto__":{"items":[]}}}}',
  '{"sorting":{"sortModel":[null]}}',
  '{"sorting":{"sortModel":"name"}}',
  '{"sorting":{"sortModel":[{"field":5,"sort":"asc"}]}}',
  '{"sorting":{"sortModel":{"constructor":1}}}',
  '{"columns":{"orderedFields":5}}',
  '{"columns":{"orderedFields":[null]}}',
  '{"columns":{"orderedFields":{"prototype":["name"]}}}',
  '{"pinnedColumns":{"start":5}}',
  '{"pinnedColumns":{"end":[5]}}',
  '{"rowGrouping":{"model":"name"}}',
  '{"rowGrouping":{"model":[5]}}',
  '{"rowSelection":{"model":{"type":"include","ids":5}}}',
  '{"detailPanel":{"expandedRowIds":5}}',
  '{"pivoting":{"model":{},"active":true}}',
  '{"computedColumns":{"model":[{"field":"a"}]}}',
  '{"computedColumns":{"model":"a"}}',
  '{"computedColumns":{"model":[{"constructor":"a","prototype":"b"}]}}',
];

/** Returns the good state with one damaged part, and the same state without that part. */
function withDamage(json: string) {
  const damaged: DataTableInitialState = JSON.parse(json);
  const rest: DataTableInitialState = { ...GOOD };
  for (const key of Object.keys(damaged)) Reflect.deleteProperty(rest, key);
  return { saved: { ...GOOD, ...damaged }, rest };
}

describe("a damaged saved state", () => {
  it.each(DAMAGED_PARTS)("drops %s from initialState", (json) => {
    const { saved, rest } = withDamage(json);

    expect(startWith(saved)).toEqual(startWith(rest));
  });

  it.each(DAMAGED_PARTS)("drops %s in restoreState", (json) => {
    const { saved, rest } = withDamage(json);

    expect(restoreInto(saved)).toEqual(restoreInto(rest));
  });

  it("keeps the current sort when the saved sort is damaged", () => {
    const { api } = createTable(BASE).table;
    api.setSortModel(BY_N_DOWN);

    api.restoreState(
      JSON.parse('{"sorting":{"sortModel":[null]},"density":"compact"}'),
    );

    expect(api.getSortModel()).toEqual(BY_N_DOWN);
    expect(api.getDensity()).toBe("compact");
  });

  it("keeps the widths of the table when the saved widths are a number", () => {
    const { api } = createTable(BASE).table;
    api.setColumnWidth("name", 300);

    api.restoreState(
      JSON.parse('{"columns":{"widths":5},"density":"compact"}'),
    );

    expect(api.getColumn("name")?.computedWidth).toBe(300);
    expect(api.getDensity()).toBe("compact");
  });

  it.each(["name", "constructor"])(
    "gives the column %s its own width again if the saved widths lack it",
    (field) => {
      const { api } = createTable({
        ...BASE,
        columns: [{ field }, { field: "n", width: 150 }],
      }).table;
      api.setColumnWidth(field, 300);

      api.restoreState({ columns: { widths: { n: 200 } } });

      expect(api.getColumn(field)?.computedWidth).toBe(100);
      expect(api.getColumn("n")?.computedWidth).toBe(200);
    },
  );

  it.each(["null", "5", '"abc"', "[]"])(
    "changes nothing for the saved state %s",
    (json) => {
      const untouched = readTable(createTable(BASE));

      expect(restoreInto(JSON.parse(json))).toEqual(untouched);
      expect(startWith(JSON.parse(json))).toEqual(untouched);
    },
  );

  it("takes nothing from the keys __proto__, constructor and prototype", () => {
    const page = '"pagination":{"paginationModel":{"pageSize":10}}';
    const part = '{"density":"compact"}';
    const saved = `{"__proto__":${part},"constructor":${part},"prototype":${part},${page}}`;
    const rest = `{${page}}`;

    expect(startWith(JSON.parse(saved))).toEqual(startWith(JSON.parse(rest)));
    expect(restoreInto(JSON.parse(saved))).toEqual(
      restoreInto(JSON.parse(rest)),
    );
    expect(Object.keys(Object.prototype)).toEqual([]);
  });

  const HOSTILE_NAMES = `{
    "columns": {
      "columnVisibilityModel": { "__proto__": false, "constructor": false },
      "orderedFields": ["__proto__", "constructor", "prototype"],
      "widths": { "__proto__": 50, "constructor": 50, "prototype": 50 }
    },
    "pinnedColumns": { "start": ["constructor", "__proto__"], "end": ["prototype"] },
    "sorting": { "sortModel": [{ "field": "constructor", "sort": "asc" }] },
    "filter": { "filterModel": { "items": [
      { "id": 1, "field": "__proto__", "operator": "contains", "value": "a" }
    ] } },
    "rowSelection": { "model": { "type": "include", "ids": ["__proto__"] } },
    "detailPanel": { "expandedRowIds": ["constructor"] },
    "aggregation": { "model": { "__proto__": "sum", "constructor": "sum" } },
    "density": "compact"
  }`;

  it.each([
    { name: "initialState", read: startWith },
    { name: "restoreState", read: restoreInto },
  ])(
    "ignores columns named after members of every object in $name",
    ({ read }) => {
      const { state, fields, rows } = read(JSON.parse(HOSTILE_NAMES));

      expect(fields).toEqual(["name", "n"]);
      expect(rows[0]).toEqual(["row 0", "0"]);
      expect(state.density).toBe("compact");
      expect(Object.keys(Object.prototype)).toEqual([]);
    },
  );

  const FULL: DataTableInitialState = {
    columns: {
      columnVisibilityModel: { n: false },
      orderedFields: ["n", "name"],
      widths: { name: 200 },
    },
    pinnedColumns: { start: ["name"], end: ["n"] },
    sorting: { sortModel: BY_N_DOWN },
    filter: { filterModel: AT_LEAST_10 },
    pagination: { paginationModel: { page: 1, pageSize: 10 } },
    density: "compact",
    detailPanel: { expandedRowIds: [11, "x"] },
    rowSelection: { model: { type: "include", ids: [11, 12] } },
    rowGrouping: { model: ["name"] },
    aggregation: { model: { n: "sum" } },
    pivoting: {
      model: {
        rows: [{ field: "name" }],
        columns: [],
        values: [{ field: "n", aggFunc: "sum" }],
      },
      active: false,
    },
    computedColumns: {
      model: [
        {
          field: "double",
          headerName: "Double",
          formula: "=n*2",
          type: "number",
        },
      ],
    },
    openPanel: "filters",
  };

  it.each([
    { name: "initialState", read: startWith },
    { name: "restoreState", read: restoreInto },
  ])("keeps every good part of a state in $name", ({ read }) => {
    const { state } = read(JSON.parse(JSON.stringify(FULL)));

    expect(state).toMatchObject({
      ...FULL,
      // A selected row can also select its group.
      rowSelection: {
        model: { type: "include", ids: expect.arrayContaining([11, 12]) },
      },
    });
  });
});
