import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../index";
import { EDITING_LABELS } from "../../labels/editing";
import { type DataTableApi } from "../../types/api";
import { type DataTableColumn } from "../../types/column";
import { type DataTableProps } from "../../types/props";
import { loadFormulaEditor } from "../editors/use-formula-editor-preload";

interface Item {
  id: number;
  name: string;
  price: number;
  qty: number;
  "unit price": number;
  total: string | number;
}

/** The rows stand at the positions 1, 2 and 3, and the columns are A to E. */
const ITEMS: ReadonlyArray<Item> = [
  {
    id: 11,
    name: "Apple",
    price: 10,
    qty: 3,
    "unit price": 1,
    total: "=price*qty",
  },
  { id: 12, name: "Pear", price: 7, qty: 5, "unit price": 2, total: 0 },
  { id: 13, name: "Plum", price: 4, qty: 6, "unit price": 3, total: 0 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name" },
  { field: "price", type: "number" },
  { field: "qty", type: "number" },
  { field: "unit price", type: "number" },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
];

const A1 = { formulaA1Notation: true };

// An edit that opens without the code of the formula editor keeps the field for a text.
beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

const queryEditor = () =>
  screen.queryByLabelText<HTMLTextAreaElement>(
    EDITING_LABELS.editCell("Total"),
    { selector: "textarea" },
  );

function editor() {
  const element = queryEditor();
  if (element == null) throw new Error("No formula is open.");
  return element;
}

function renderItems(props: Partial<DataTableProps<Item>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  render(
    <DataTable
      label="Items"
      rows={ITEMS}
      columns={COLUMNS}
      apiRef={apiRef}
      formulaReferencePicking
      disableFormulaAutocomplete
      {...props}
    />,
  );
  function cell(id: number, field: string) {
    const element = apiRef.current?.getCellElement(id, field) ?? null;
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  }
  return {
    user,
    cell,
    readTotal: (id: number) => apiRef.current?.getRow(id)?.total,
    /** Opens the total of the row 12, which is plain, and types a formula. */
    async type(formula: string) {
      await user.click(cell(12, "total"));
      await user.keyboard("=");
      await waitFor(() => expect(document.activeElement).toBe(editor()));
      if (formula !== "=") await user.keyboard(formula.slice(1));
    },
    drag: (from: HTMLElement, to: HTMLElement) =>
      user.pointer([
        { keys: "[MouseLeft>]", target: from },
        { target: to },
        { keys: "[/MouseLeft]", target: to },
      ]),
  };
}

const PRICE_11 = 'REF(COLUMN("price"),ROW(11))';
const QTY_13 = 'REF(COLUMN("qty"),ROW(13))';

describe("a click on a cell while a formula is open", () => {
  it.each<[string, number, string, string]>([
    ["=", 12, "unit price", '=FIELD("unit price")'],
    ["=", 11, "price", `=${PRICE_11}`],
    ["=2*", 11, "price", `=2*${PRICE_11}`],
    ["=ROUND(price,", 11, "price", `=ROUND(price,${PRICE_11}`],
    // The person has just typed this reference, so the click takes its place.
    ["=price", 12, "qty", "=qty"],
    ["=price+pri", 13, "qty", `=price+${QTY_13}`],
  ])("after %s writes the cell %i %s: %s", async (typed, id, field, text) => {
    const { user, cell, type } = renderItems();
    await type(typed);

    await user.click(cell(id, field));

    expect(editor().value).toBe(text);
  });

  it("writes an address with the A1 notation, and the field in the same row", async () => {
    const { user, cell, type } = renderItems(A1);
    await type("=");

    await user.click(cell(11, "price"));
    expect(editor().value).toBe("=B1");
    await user.keyboard("+");
    await user.click(cell(12, "qty"));

    expect(editor().value).toBe("=B1+qty");
  });

  it("replaces the reference of the last click", async () => {
    const { user, cell, type } = renderItems();
    await type("=1+");

    await user.click(cell(11, "price"));
    await user.click(cell(13, "qty"));

    expect(editor().value).toBe(`=1+${QTY_13}`);
  });

  it("replaces a stored reference only if the person selects it", async () => {
    const { user, cell } = renderItems();
    await user.dblClick(cell(11, "total"));
    await waitFor(() => expect(document.activeElement).toBe(editor()));
    expect(editor().value).toBe("=price*qty");

    act(() => editor().setSelectionRange(1, 6));
    await user.click(cell(11, "unit price"));

    expect(editor().value).toBe('=FIELD("unit price")*qty');
  });

  it.each<[string, string | number]>([
    ["=price*2", 14],
    ["=SUM(1,2)", 3],
  ])("ends the edit if %s needs no value", async (typed, result) => {
    const { user, cell, type, readTotal } = renderItems();
    await type(typed);

    await user.click(cell(11, "price"));

    await waitFor(() => expect(queryEditor()).toBeNull());
    expect(readTotal(12)).toBe(typed);
    expect(cell(12, "total").textContent).toBe(String(result));
  });
});

describe("a drag over cells while a formula is open", () => {
  it("writes the positions of a range", async () => {
    const { cell, type, drag } = renderItems();
    await type("=SUM(");

    await drag(cell(11, "price"), cell(13, "qty"));

    expect(editor().value).toBe(
      "=SUM(RANGE_REF(COLUMN_FROM(2),ROW_FROM(1),COLUMN_TO(3),ROW_TO(3))",
    );
  });

  it.each<[string, [number, string], [number, string]]>([
    ["down", [11, "price"], [13, "qty"]],
    ["up", [13, "qty"], [11, "price"]],
    ["to the left", [11, "qty"], [13, "price"]],
  ])("writes the same A1 range %s", async (_case, from, to) => {
    const { cell, type, drag } = renderItems(A1);
    await type("=SUM(");

    await drag(cell(...from), cell(...to));

    expect(editor().value).toBe("=SUM(B1:C3");
  });

  it.each(["=", "=2*("])(
    "writes only the first cell after %s, because no function takes a range there",
    async (typed) => {
      const { cell, type, drag } = renderItems(A1);
      await type(typed);

      await drag(cell(11, "price"), cell(13, "qty"));

      expect(editor().value).toBe(`${typed}B1`);
    },
  );
});

describe("a click with a key while a function is open", () => {
  it.each<[string, string]>([
    ["Shift", "=SUM(B1:C3"],
    ["Control", "=SUM(B1,C3"],
  ])("%s keeps the first cell: %s", async (key, expected) => {
    const { user, cell, type } = renderItems(A1);
    await type("=SUM(");
    await user.click(cell(11, "price"));

    await user.keyboard(`{${key}>}`);
    await user.click(cell(13, "qty"));
    await user.keyboard(`{/${key}}`);

    expect(editor().value).toBe(expected);
  });
});
