import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { type DataTableApi } from "../../../types/api";

interface Person {
  id: number;
  first: string;
  second: string;
}

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, first: "Ann", second: "Nan" },
  { id: 2, first: "Ben", second: "Neb" },
  { id: 3, first: "Cid", second: "Dic" },
  { id: 4, first: "Dee", second: "Eed" },
];

afterEach(cleanup);

describe("the fill handle with selected cells on another page", () => {
  it("stands at the focused cell of the open page", () => {
    const apiRef = createRef<DataTableApi<Person>>();
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={[
          { field: "first", editable: true },
          { field: "second", editable: true },
        ]}
        apiRef={apiRef}
        cellSelection
        cellSelectionFillHandle
        pageSizeOptions={[2]}
        initialState={{ pagination: { paginationModel: { pageSize: 2 } } }}
      />,
    );
    const api = apiRef.current;
    if (api == null) throw new Error("The table gave no api.");
    act(() =>
      api.selectCellRange(
        { id: 1, field: "first" },
        { id: 2, field: "second" },
      ),
    );
    expect(api.getSelectedCellsAsArray()).toHaveLength(4);

    act(() => api.setPage(1));
    act(() => api.setCellFocus(3, "first"));

    const cell = api.getCellElement(3, "first");
    if (cell == null) throw new Error("There is no cell of row 3.");
    const label = EDITING_LABELS.fillHandle;
    expect(within(cell).queryAllByLabelText(label)).toHaveLength(1);
    expect(screen.queryAllByLabelText(label)).toHaveLength(1);
  });
});
