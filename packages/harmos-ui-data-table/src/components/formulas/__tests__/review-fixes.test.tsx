import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { loadFormulaEditor } from "../../editors/use-formula-editor-preload";

interface Item {
  id: number | string;
  name: string;
  price: number;
}

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, name: "Ann", price: 1200 },
  { id: 2, name: "Ben", price: 5 },
  { id: 3, name: "Cid", price: 7 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name", editable: true },
  { field: "price", headerName: "Price", type: "number", editable: true },
];

beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

async function renderItems(props: Partial<DataTableProps<Item>> = {}) {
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
      {...props}
    />,
  );

  function api() {
    const { current } = apiRef;
    if (current == null) throw new Error("The table gave no api.");
    return current;
  }

  function cell(id: number | string, field: string) {
    const element = api().getCellElement(id, field);
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  }

  // The bar loads its code at the first use.
  await screen.findByLabelText(EDITING_LABELS.formulaBar, {
    selector: "textarea",
  });
  return { user, api, cell };
}

const bar = () =>
  screen.getByLabelText<HTMLTextAreaElement>(EDITING_LABELS.formulaBar, {
    selector: "textarea",
  });

const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe("a row with the id of an object member", () => {
  it("shows the value of its cell in the formula bar", async () => {
    const { user, cell } = await renderItems({
      rows: [{ id: "constructor", name: "Ann", price: 1 }],
    });

    await user.click(cell("constructor", "name"));

    expect(bar().value).toBe("Ann");
  });
});

describe("a text that is not a number in the formula bar", () => {
  it.each(["1,234", "abc"])(
    "keeps %s in the bar with a message, and keeps the value",
    async (text) => {
      const { user, api, cell } = await renderItems();
      await user.click(cell(1, "price"));
      await user.clear(bar());

      await user.type(bar(), `${text}{Enter}`);

      expect(await screen.findByText(EDITING_LABELS.unfitValue)).toBeDefined();
      expect(api().getRow(1)).toMatchObject({ price: 1200 });
      expect(bar().value).toBe(text);
    },
  );
});

describe("a check that rejects in the formula bar", () => {
  it("shows a message, and the next Enter tries the same text again", async () => {
    const check = vi.fn(({ props }: { props: { value: unknown } }) =>
      Promise.resolve(props),
    );
    check.mockRejectedValueOnce(new Error("offline"));
    const { user, api, cell } = await renderItems({
      columns: [
        {
          field: "name",
          headerName: "Name",
          editable: true,
          preProcessEditCellProps: check,
        },
      ],
    });
    await user.click(cell(1, "name"));
    await user.clear(bar());
    await user.type(bar(), "Anna{Enter}");

    expect(await screen.findByText(EDITING_LABELS.unfitValue)).toBeDefined();
    await user.keyboard("{Enter}");

    await waitFor(() =>
      expect(api().getRow(1)).toMatchObject({ name: "Anna" }),
    );
  });
});

describe("a slow save from the formula bar", () => {
  /** Saves a new name for row 1 with Enter. The save ends when the test calls `finish`. */
  async function startSave() {
    const save = { finish: () => {} };
    const processRowUpdate = vi.fn(
      (newRow: Item) =>
        new Promise<Item>((resolve) => {
          save.finish = () => resolve(newRow);
        }),
    );
    const table = await renderItems({ processRowUpdate, showToolbar: true });
    await table.user.click(table.cell(1, "name"));
    await table.user.clear(bar());
    await table.user.type(bar(), "Anna{Enter}");
    await waitFor(() => expect(processRowUpdate).toHaveBeenCalled());

    async function finish() {
      await act(async () => save.finish());
      await waitFor(() =>
        expect(table.api().getRow(1)).toMatchObject({ name: "Anna" }),
      );
      await settle();
    }

    return { ...table, finish };
  }

  it("leaves the focus on the cell that the person went to", async () => {
    const { user, api, cell, finish } = await startSave();
    await user.click(cell(3, "name"));

    await finish();

    expect(api().getState().focused).toMatchObject({ id: 3, field: "name" });
    expect(document.activeElement).toBe(cell(3, "name"));
  });

  it("leaves the focus in the search of the toolbar", async () => {
    const { user, finish } = await startSave();
    const search = screen.getByRole("searchbox", {
      name: PANELS_LABELS.search,
    });
    await user.click(search);

    await finish();

    expect(document.activeElement).toBe(search);
  });
});
