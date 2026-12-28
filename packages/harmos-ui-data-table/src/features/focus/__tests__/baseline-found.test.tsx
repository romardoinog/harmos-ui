import { createRef } from "react";
import { act, cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import { type FocusTarget } from "../types";

type Row = {
  id: number;
  first: string;
  note: string;
  last: string;
  city: string;
};

const ROWS: ReadonlyArray<Row> = [
  { id: 1, first: "Ann", note: "new", last: "Berg", city: "Oslo" },
];

afterEach(cleanup);

/** The group title whose first column is `field`. */
const groupAbove = (field: string): FocusTarget => ({
  kind: "columnGroup",
  level: 0,
  field,
});

/** Shows the group titles, and moves the focus to the one above a column. */
async function focusGroup(
  field: string,
  columnGroupingModel: DataTableProps<Row>["columnGroupingModel"],
) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Row>>();
  render(
    <DataTable<Row>
      label="People"
      rows={ROWS}
      columns={[
        { field: "first" },
        { field: "note" },
        { field: "last" },
        { field: "city" },
      ]}
      columnGroupingModel={columnGroupingModel}
      apiRef={apiRef}
    />,
  );
  const api = apiRef.current;
  if (api == null) throw new Error("The table gave no api.");
  await act(async () => api.setColumnHeaderFocus(field));
  await user.keyboard("{ArrowUp}");
  const getFocused = () => api.getState().focused;
  expect(getFocused()).toEqual(groupAbove(field));
  return { user, getFocused };
}

describe("the arrow keys on the titles of column groups", () => {
  it.each([
    { key: "ArrowRight", from: "first", to: "last" },
    { key: "ArrowLeft", from: "last", to: "first" },
  ])(
    "go with $key to the other title of a group that a column splits",
    async ({ key, from, to }) => {
      const { user, getFocused } = await focusGroup(from, [
        { groupId: "p", children: [{ field: "first" }, { field: "last" }] },
        { groupId: "w", children: [{ field: "city" }] },
      ]);

      await user.keyboard(`{${key}}`);

      expect(getFocused()).toEqual(groupAbove(to));
    },
  );

  it("stop once at a group over two neighbour columns", async () => {
    const { user, getFocused } = await focusGroup("first", [
      { groupId: "p", children: [{ field: "first" }, { field: "note" }] },
      { groupId: "w", children: [{ field: "last" }, { field: "city" }] },
    ]);

    await user.keyboard("{ArrowRight}");

    expect(getFocused()).toEqual(groupAbove("last"));
  });
});
