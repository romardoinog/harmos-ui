import { createRef } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

// The first test of the file meets the engine and the formula bar cold.

interface Item {
  id: number;
  price: number;
  total: string;
}

const ITEMS: ReadonlyArray<Item> = [{ id: 1, price: 5, total: "=price*2" }];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
];

afterEach(cleanup);

function renderItems(props: Partial<DataTableProps<Item>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  render(
    <DataTable
      label="Items"
      rows={ITEMS}
      columns={COLUMNS}
      apiRef={apiRef}
      {...props}
    />,
  );

  function cell(id: number, field: string) {
    const element = apiRef.current?.getCellElement(id, field);
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  }

  return { user, cell };
}

describe("formula parts that load on demand", () => {
  it("is busy until the results show, and then shows the formula bar", async () => {
    renderItems({ showFormulaBar: true });
    const grid = screen.getByRole("grid", { name: "Items" });
    expect(grid.getAttribute("aria-busy")).toBe("true");

    expect(await screen.findByRole("gridcell", { name: "10" })).toBeDefined();
    expect(
      screen.getByRole("grid", { name: "Items" }).getAttribute("aria-busy"),
    ).toBeNull();
    // The frame of the bar has the same label, so the selector picks the field.
    expect(
      await screen.findByLabelText("Formula", { selector: "input, textarea" }),
    ).toBeDefined();
  });

  it("opens the formula editor with the source and gives it the focus", async () => {
    const { user, cell } = renderItems();
    await screen.findByRole("gridcell", { name: "10" });

    await user.dblClick(cell(1, "total"));

    const editor = await screen.findByLabelText("Edit Total", {
      selector: "textarea",
    });
    expect(editor).toHaveProperty("value", "=price*2");
    await waitFor(() => expect(document.activeElement).toBe(editor));
  });
});
