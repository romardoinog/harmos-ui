import { createRef } from "react";
import {
  act,
  cleanup,
  type RenderResult,
  render,
  waitFor,
  within,
} from "@testing-library/react";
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

import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";
import { type DataTableProps } from "../types/props";

// Each test holds the import of the formula editor, so the engine arrives before it. A static import
// of that module here would wait for the gate too, and the run would never end. Each test imports the
// table anew, because the code that one test has loaded would be here at the start of the next one.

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
}

const FIRST_ITEMS: ReadonlyArray<Item> = [
  { id: 1, price: 5, total: "=price*2" },
];

const SECOND_ITEMS: ReadonlyArray<Item> = [
  { id: 2, price: 7, total: "=price*2" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  { field: "total", headerName: "Total", type: "number", allowFormulas: true },
];

const EDITABLE_COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "price", headerName: "Price", type: "number" },
  {
    field: "total",
    headerName: "Total",
    type: "number",
    allowFormulas: true,
    editable: true,
  },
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

const grid = (view: RenderResult) => within(view.container).getByRole("grid");

/** Renders a table while no code is here, loads the engine and renders a second table. */
async function renderTwoTables(props: Partial<DataTableProps<Item>> = {}) {
  const { default: DataTable } = await import("../DataTable");
  const { default: loadFormulaRuntime } = await import(
    "../features/formulas/utils/load-formula-runtime"
  );
  const apiRef = createRef<DataTableApi<Item>>();
  // Each render is awaited, because React drops the work of a suspended render in a sync `act`.
  const first = await act(async () =>
    render(<DataTable label="First" rows={FIRST_ITEMS} columns={COLUMNS} />),
  );
  expect(grid(first).closest("[inert]")).not.toBeNull();

  // Not `vi.dynamicImportSettled()`, which would also wait for the held import.
  await act(async () => {
    await loadFormulaRuntime();
  });
  const second = await act(async () =>
    render(
      <DataTable
        label="Second"
        rows={SECOND_ITEMS}
        columns={COLUMNS}
        apiRef={apiRef}
        {...props}
      />,
    ),
  );

  return { first, second, apiRef };
}

async function openEditorGate() {
  await act(async () => {
    openEditorCode();
    await vi.dynamicImportSettled();
  });
}

/** Runs the timers that a press has set, so a late save cannot pass unseen. */
async function runPendingTimers() {
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}

describe("A second DataTable with formulas while the formula editor still loads", () => {
  it("starts when the engine is here, although the formula editor is still on its way", async () => {
    const { first, second, apiRef } = await renderTwoTables();

    expect(grid(second).closest("[inert]")).toBeNull();
    expect(
      within(grid(second)).getByRole("gridcell", { name: "14" }),
    ).toBeDefined();
    expect(apiRef.current).not.toBeNull();
    // The first table waits for the load of both parts.
    expect(grid(first).closest("[inert]")).not.toBeNull();

    await openEditorGate();

    expect(
      await within(first.container).findByRole("gridcell", { name: "10" }),
    ).toBeDefined();
    expect(grid(first).closest("[inert]")).toBeNull();
    expect(grid(second).closest("[inert]")).toBeNull();
  });

  it("takes the first formula of that table in the plain field and keeps a changed formula on a click", async () => {
    const user = userEvent.setup();
    const processRowUpdate = vi.fn((newRow: Item) => newRow);
    const { apiRef } = await renderTwoTables({
      columns: EDITABLE_COLUMNS,
      processRowUpdate,
      formulaReferencePicking: true,
    });
    const cell = (field: string) => {
      const element = apiRef.current?.getCellElement(2, field) ?? null;
      if (element == null) throw new Error(`There is no cell 2, ${field}.`);
      return element;
    };

    await user.click(cell("total"));
    await user.keyboard("=");
    await waitFor(() =>
      expect(document.activeElement).toBeInstanceOf(HTMLInputElement),
    );
    await user.keyboard("1+");
    const field = document.activeElement;
    if (!(field instanceof HTMLInputElement)) {
      throw new Error("The focus is not in a plain text field.");
    }
    expect(field.value).toBe("=1+");

    await user.click(cell("price"));
    await runPendingTimers();

    expect(processRowUpdate).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("=1+");

    await openEditorGate();

    // The editor of an open cell never changes.
    expect(field.isConnected).toBe(true);
    expect(field.value).toBe("=1+");
  });
});
