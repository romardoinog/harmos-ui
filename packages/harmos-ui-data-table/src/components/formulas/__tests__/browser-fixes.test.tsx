import { createRef } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { loadFormulaEditor } from "../../editors/use-formula-editor-preload";

type Item = { id: number; price: number; total: string };

const ITEMS: ReadonlyArray<Item> = [{ id: 11, price: 10, total: "=price*3" }];

const MESSAGE = "Too high";

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number", editable: true },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    editable: true,
    allowFormulas: true,
    preProcessEditCellProps: ({ props }) => ({ ...props, error: MESSAGE }),
  },
];

beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

async function renderItems() {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  render(
    <DataTable
      label="Items"
      rows={ITEMS}
      columns={COLUMNS}
      apiRef={apiRef}
      showFormulaBar
      disableFormulaAutocomplete
    />,
  );
  const cell = (field: string) => {
    const element = apiRef.current?.getCellElement(11, field) ?? null;
    if (element == null) throw new Error(`There is no cell ${field}.`);
    return element;
  };
  // The bar loads its code at the first use.
  await screen.findByLabelText(EDITING_LABELS.formulaBar, {
    selector: "textarea",
  });
  return { user, cell };
}

const bar = () =>
  screen.getByLabelText(EDITING_LABELS.formulaBar, { selector: "textarea" });

const queryResult = () =>
  screen.queryByText(EDITING_LABELS.formulaResult, { exact: false });

describe("the formula bar", () => {
  it("shows its placeholder without a focused cell", async () => {
    await renderItems();

    expect(screen.getByPlaceholderText(EDITING_LABELS.formulaBarHint)).toBe(
      bar(),
    );
  });

  it("shows the result of a draft, and an error in its place", async () => {
    const { user, cell } = await renderItems();
    await user.click(cell("total"));
    expect(queryResult()).toBeNull();

    await user.clear(bar());
    await user.type(bar(), "=1+2");

    expect(queryResult()?.textContent).toBe(
      `${EDITING_LABELS.formulaResult} 3`,
    );

    await user.keyboard("{Enter}");

    expect(await screen.findByText(MESSAGE)).toBeDefined();
    expect(queryResult()).toBeNull();
    await waitFor(() => {
      const id = bar().getAttribute("aria-describedby") ?? "";
      expect(document.getElementById(id)?.textContent).toBe(MESSAGE);
    });
  });

  it.each([
    { text: "a formula", field: "total", dir: "ltr" },
    { text: "another text", field: "price", dir: null },
  ])("sets dir to $dir for $text", async ({ field, dir }) => {
    const { user, cell } = await renderItems();

    await user.click(cell(field));

    const framed = bar().closest("[dir]");
    expect(framed?.getAttribute("dir") ?? null).toBe(dir);
  });
});
