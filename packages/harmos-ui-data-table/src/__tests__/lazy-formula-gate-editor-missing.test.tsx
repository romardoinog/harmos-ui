import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { type DataSource } from "../features/data-source/types";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";

// Each test holds the import of the formula editor, so the engine is here and the editor is not. A
// static import of that module here would wait for the gate too, and the run would never end. Each
// test imports the table anew, because the code that one test has loaded would be here in the next.

let openEditorCode = () => {};

function holdEditorCode() {
  const opened = new Promise<void>((resolve) => {
    openEditorCode = resolve;
  });
  vi.doMock("../components/editors/FormulaEditor", async (importOriginal) => {
    await opened;
    return importOriginal();
  });
}

interface Item {
  id: number;
  price: number;
  total: string;
  note: string;
}

const PRICE: DataTableColumn<Item> = {
  field: "price",
  headerName: "Price",
  type: "number",
};

const NOTE: DataTableColumn<Item> = {
  field: "note",
  headerName: "Note",
  type: "string",
  editable: true,
};

const TOTAL: DataTableColumn<Item> = {
  field: "total",
  headerName: "Total",
  type: "number",
  allowFormulas: true,
};

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [PRICE, TOTAL];

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, price: 5, total: "=price*2", note: "old" },
];

// The first import of the table takes about 2 seconds alone and more than 5 under load. It runs here
// with its own limit, so it does not count against a test.
beforeAll(async () => {
  await import("../DataTable");
  const { default: loadFormulaRuntime } = await import(
    "../features/formulas/utils/load-formula-runtime"
  );
  await loadFormulaRuntime();
}, 30_000);

beforeEach(() => {
  vi.resetModules();
  holdEditorCode();
});

afterEach(async () => {
  // Also after a failed assertion, so the import does not stay pending.
  openEditorCode();
  cleanup();
  await vi.dynamicImportSettled();
});

/** Loads the engine alone and returns the table of the same module registry. */
async function loadTable() {
  const { default: DataTable } = await import("../DataTable");
  const { default: loadFormulaRuntime } = await import(
    "../features/formulas/utils/load-formula-runtime"
  );
  // Not `vi.dynamicImportSettled()`, which would also wait for the held import.
  await act(async () => {
    await loadFormulaRuntime();
  });
  return DataTable;
}

const grid = () => screen.getByRole("grid", { name: "Items" });

describe("A DataTable with formulas whose engine is here while the formula editor still loads", () => {
  it("starts a new table at once", async () => {
    const DataTable = await loadTable();
    const apiRef = createRef<DataTableApi<Item>>();

    // Each render is awaited, because React drops the work of a suspended render in a sync `act`.
    await act(async () => {
      render(
        <DataTable
          label="Items"
          rows={ITEMS}
          columns={COLUMNS}
          apiRef={apiRef}
        />,
      );
    });

    expect(grid().closest("[inert]")).toBeNull();
    expect(screen.getByRole("gridcell", { name: "10" })).toBeDefined();
    expect(apiRef.current).not.toBeNull();
  });

  it("keeps a running table and its open edit when new props bring the first formula", async () => {
    const DataTable = await loadTable();
    const user = userEvent.setup();
    const apiRef = createRef<DataTableApi<Item>>();
    const view = await act(async () =>
      render(
        <DataTable
          label="Items"
          rows={[{ id: 1, price: 5, total: "0", note: "old" }]}
          columns={[PRICE, NOTE]}
          apiRef={apiRef}
        />,
      ),
    );

    await user.click(screen.getByRole("gridcell", { name: "old" }));
    await user.keyboard("a");
    await waitFor(() =>
      expect(document.activeElement).toBeInstanceOf(HTMLInputElement),
    );
    await user.keyboard("bc");
    const field = document.activeElement;
    if (!(field instanceof HTMLInputElement)) {
      throw new Error("The focus is not in a plain text field.");
    }
    expect(field.value).toBe("abc");

    await act(async () => {
      view.rerender(
        <DataTable
          label="Items"
          rows={ITEMS}
          columns={[PRICE, NOTE, TOTAL]}
          apiRef={apiRef}
        />,
      );
    });

    expect(grid().closest("[inert]")).toBeNull();
    expect(apiRef.current).not.toBeNull();
    expect(field.isConnected).toBe(true);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("abc");
    expect(screen.getByRole("gridcell", { name: "10" })).toBeDefined();
  });

  it("shows its rows at once when a table loses its `dataSource`", async () => {
    const DataTable = await loadTable();
    const getRows = vi.fn<DataSource<Item>["getRows"]>().mockResolvedValue({
      rows: [{ id: 2, price: 6, total: "12", note: "b" }],
      rowCount: 1,
    });
    const dataSource: DataSource<Item> = { getRows };
    const view = await act(async () =>
      render(
        <DataTable label="Items" columns={COLUMNS} dataSource={dataSource} />,
      ),
    );
    await screen.findByRole("gridcell", { name: "6" });

    await act(async () => {
      view.rerender(<DataTable label="Items" rows={ITEMS} columns={COLUMNS} />);
    });

    expect(grid().closest("[inert]")).toBeNull();
    expect(screen.getByRole("gridcell", { name: "10" })).toBeDefined();
  });
});
