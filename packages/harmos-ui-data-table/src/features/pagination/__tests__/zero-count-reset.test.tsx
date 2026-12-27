import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import createTable from "../../../core/create-table";
import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";

interface Item {
  id: number;
  name: string;
}

const COLUMNS = [{ field: "name", headerName: "Name" }];

function makeItems(count: number): ReadonlyArray<Item> {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `Item ${index + 1}`,
  }));
}

function isDisabled(element: HTMLElement) {
  return (
    element.hasAttribute("disabled") ||
    element.getAttribute("aria-disabled") === "true"
  );
}

afterEach(cleanup);

describe("resetting the page when the known row count falls to zero", () => {
  it("resets to page 0 and disables Previous and Next when 7 rows become empty", () => {
    const apiRef = createRef<DataTableApi<Item>>();
    const initial = {
      pagination: { paginationModel: { page: 1, pageSize: 5 } },
    };
    const { rerender } = render(
      <DataTable<Item>
        label="Items"
        rows={makeItems(7)}
        columns={COLUMNS}
        apiRef={apiRef}
        pageSizeOptions={[5]}
        initialState={initial}
      />,
    );

    expect(apiRef.current?.getPaginationModel().page).toBe(1);

    rerender(
      <DataTable<Item>
        label="Items"
        rows={[]}
        columns={COLUMNS}
        apiRef={apiRef}
        pageSizeOptions={[5]}
        initialState={initial}
      />,
    );

    expect(apiRef.current?.getPaginationModel().page).toBe(0);
    expect(
      isDisabled(
        screen.getByRole("button", { name: SHELL_LABELS.previousPage }),
      ),
    ).toBe(true);
    expect(
      isDisabled(screen.getByRole("button", { name: SHELL_LABELS.nextPage })),
    ).toBe(true);
  });

  it("keeps page 1 when rowCount falls from 7 to 0 while loading", () => {
    const props: DataTableProps = {
      label: "Items",
      rows: makeItems(2),
      columns: COLUMNS,
      paginationMode: "server",
      rowCount: 7,
      initialState: {
        pagination: { paginationModel: { page: 1, pageSize: 5 } },
      },
    };
    const controller = createTable(props);
    controller.start();
    const { api } = controller.table;

    expect(api.getPaginationModel().page).toBe(1);

    controller.updateProps({ ...props, rows: [], rowCount: 0, loading: true });

    expect(api.getPaginationModel().page).toBe(1);
  });

  it("keeps page 2 when the table starts with empty rows and no loading", () => {
    const controller = createTable({
      label: "Items",
      rows: [],
      columns: COLUMNS,
      initialState: {
        pagination: { paginationModel: { page: 2, pageSize: 5 } },
      },
    });
    controller.start();

    expect(controller.table.api.getPaginationModel().page).toBe(2);
  });
});
