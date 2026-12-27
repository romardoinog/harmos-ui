import { describe, expect, it } from "vitest";

import { type DataTableProps } from "../../../types/props";
import { type DataTableInitialState } from "../../../types/state";
import { type ComputedColumnsModel } from "../../computed-columns/types";
import { needsFormulas } from "../create-formulas";

const PLAIN: DataTableProps = {
  label: "Items",
  columns: [{ field: "price", type: "number" }],
  rows: [],
};

const MODEL: ComputedColumnsModel = [
  {
    field: "double",
    headerName: "Double",
    formula: "=price*2",
    type: "number",
  },
];

// A stored state can hold anything, so it comes from JSON.
const DAMAGED: DataTableInitialState = JSON.parse(
  '{"computedColumns":{"model":"broken"}}',
);

describe("needsFormulas", () => {
  it.each<{ name: string; props: Partial<DataTableProps>; expected: boolean }>([
    { name: "a table without formulas", props: {}, expected: false },
    {
      name: "a column with `allowFormulas`",
      props: { columns: [{ field: "total", allowFormulas: true }] },
      expected: true,
    },
    {
      name: "a `computedColumns` prop",
      props: { computedColumns: MODEL },
      expected: true,
    },
    {
      name: "an empty `computedColumns` prop",
      props: { computedColumns: [] },
      expected: false,
    },
    {
      name: "computed columns in `initialState`",
      props: { initialState: { computedColumns: { model: MODEL } } },
      expected: true,
    },
    {
      name: "an empty model in `initialState`",
      props: { initialState: { computedColumns: { model: [] } } },
      expected: false,
    },
    {
      name: "a model in `initialState` that is a string",
      props: { initialState: DAMAGED },
      expected: false,
    },
  ])("is $expected for $name", ({ props, expected }) => {
    expect(needsFormulas({ ...PLAIN, ...props })).toBe(expected);
  });
});
