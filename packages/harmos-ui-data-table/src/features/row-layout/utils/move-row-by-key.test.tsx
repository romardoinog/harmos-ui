import { createRef } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../../rows/types";

type Item = { id: RowId; name: string; path?: ReadonlyArray<string> };

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, name: "one" },
  { id: 2, name: "two" },
  { id: 3, name: "three" },
  { id: 4, name: "four" },
];

afterEach(cleanup);

/** Puts the focus on the cell of a row, presses Alt with a key and returns the methods. */
async function pressAltOn(
  id: RowId,
  key: string,
  props: Partial<DataTableProps<Item>>,
) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  const onRowOrderChange = vi.fn();
  render(
    <DataTable<Item>
      label="Items"
      apiRef={apiRef}
      rows={ITEMS}
      columns={[{ field: "name" }]}
      rowReordering
      onRowOrderChange={onRowOrderChange}
      {...props}
    />,
  );
  const api = apiRef.current;
  if (api == null) throw new Error("no api");
  act(() => api.setCellFocus(id, "name"));
  await user.keyboard(`{Alt>}{${key}}{/Alt}`);
  return { api, onRowOrderChange };
}

const onPage = (page: number): Partial<DataTableProps<Item>> => ({
  pageSizeOptions: [2],
  initialState: { pagination: { paginationModel: { page, pageSize: 2 } } },
});

describe("Alt and an arrow", () => {
  it.each<{
    name: string;
    id: RowId;
    key: string;
    props: Partial<DataTableProps<Item>>;
  }>([
    {
      name: "the last row of a page",
      id: 2,
      key: "ArrowDown",
      props: onPage(0),
    },
    { name: "the last row of a page", id: 2, key: "End", props: onPage(0) },
    {
      name: "the first row of a page",
      id: 3,
      key: "ArrowUp",
      props: onPage(1),
    },
    { name: "the first row of a page", id: 3, key: "Home", props: onPage(1) },
    {
      name: "a pinned row",
      id: "pinned",
      key: "ArrowDown",
      props: { pinnedRows: { top: [{ id: "pinned", name: "pinned" }] } },
    },
    {
      name: "a row of a tree",
      id: 1,
      key: "ArrowDown",
      props: {
        rows: ITEMS.map((item) => ({ ...item, path: [item.name, "leaf"] })),
        treeData: true,
        getTreeDataPath: ({ path = [] }) => path,
        defaultGroupingExpansionDepth: -1,
      },
    },
  ])("leaves $name in place with $key and says so", async (move) => {
    const { api, onRowOrderChange } = await pressAltOn(
      move.id,
      move.key,
      move.props,
    );

    expect(await screen.findByText(ROWS_LABELS.rowNotMoved)).toBeDefined();
    expect(api.getAllRowIds()).toEqual([1, 2, 3, 4]);
    expect(onRowOrderChange).not.toHaveBeenCalled();
  });

  it("moves a row inside of the second page and keeps the focus on it", async () => {
    const { api, onRowOrderChange } = await pressAltOn(
      3,
      "ArrowDown",
      onPage(1),
    );

    expect(api.getSortedRowIds()).toEqual([1, 2, 4, 3]);
    expect(api.getState().focused).toEqual({
      kind: "cell",
      id: 3,
      field: "name",
    });
    // The index counts the rows of every page.
    expect(onRowOrderChange).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ oldIndex: 2, targetIndex: 3 }),
    );
  });

  it("leaves the key to the page without rowReordering", async () => {
    const { api } = await pressAltOn(1, "ArrowDown", { rowReordering: false });

    expect(api.getSortedRowIds()).toEqual([1, 2, 3, 4]);
    expect(screen.queryByText(ROWS_LABELS.rowNotMoved)).toBeNull();
  });
});
