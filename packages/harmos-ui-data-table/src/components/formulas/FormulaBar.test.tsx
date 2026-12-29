import {
  type ComponentType,
  createRef,
  type SetStateAction,
  useState,
} from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { type DataSource } from "../../features/data-source/types";
import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../index";
import { EDITING_LABELS } from "../../labels/editing";
import { type DataTableApi } from "../../types/api";
import { type DataTableColumn } from "../../types/column";
import { type DataTableProps } from "../../types/props";

/** An instance of a class. The table cannot tell whether two of them are equal. */
class Money {
  readonly amount: number;

  constructor(amount: number) {
    this.amount = amount;
  }

  toString() {
    return String(this.amount);
  }
}

interface Item {
  id: number;
  name: string;
  /** Most cases use a number. A few need another value in the cell. */
  price: number | string | Money | null;
  /** The place of the price for a column that does not keep it under `price`. */
  cost?: number;
}

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, name: "Ann", price: 1200 },
  { id: 2, name: "Ben", price: 5 },
  { id: 3, name: "Cid", price: 6 },
];

/** Returns the rows with another price in row 1. */
const withPrice = (price: Item["price"]): ReadonlyArray<Item> =>
  ITEMS.map((row) => (row.id === 1 ? { ...row, price } : row));

const NAME: DataTableColumn<Item> = {
  field: "name",
  headerName: "Name",
  editable: true,
};

const PRICE: DataTableColumn<Item> = {
  field: "price",
  headerName: "Price",
  type: "number",
  editable: true,
};

/** The message of a check in a column. */
const CHECK_MESSAGE = "Not this one";

beforeAll(async () => {
  await loadFormulaRuntime();
});

afterEach(cleanup);

/**
 * Renders the table with a button outside of it, for a click elsewhere. `Table` can be a component
 * that holds the rows itself.
 */
async function renderItems(
  props: Partial<DataTableProps<Item>> = {},
  Table: ComponentType<DataTableProps<Item>> = DataTable,
) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  const processRowUpdate = vi.fn((newRow: Item) => newRow);
  render(
    <>
      <Table
        label="Items"
        rows={ITEMS}
        columns={[NAME, PRICE]}
        apiRef={apiRef}
        processRowUpdate={processRowUpdate}
        showFormulaBar
        disableFormulaAutocomplete
        {...props}
      />
      <button type="button">Elsewhere</button>
    </>,
  );

  function api() {
    const { current } = apiRef;
    if (current == null) throw new Error("The table gave no api.");
    return current;
  }

  function cell(id: number, field = "price") {
    const element = api().getCellElement(id, field);
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  }

  // The bar loads its code at the first use.
  await screen.findByLabelText(EDITING_LABELS.formulaBar, {
    selector: "textarea",
  });
  return { user, api, cell, processRowUpdate };
}

type Items = Awaited<ReturnType<typeof renderItems>>;

/** Renders the table in an app that holds the rows. `setRows` gives new ones to the table. */
async function renderInApp(props: Partial<DataTableProps<Item>> = {}) {
  const app = {
    setRows(_rows: SetStateAction<ReadonlyArray<Item>>) {},
  };
  function App(tableProps: DataTableProps<Item>) {
    const [rows, setRows] = useState(tableProps.rows ?? ITEMS);
    app.setRows = setRows;
    return <DataTable {...tableProps} rows={rows} />;
  }

  const table = await renderItems(props, App);
  function setRows(rows: SetStateAction<ReadonlyArray<Item>>) {
    act(() => app.setRows(rows));
  }
  return { ...table, setRows };
}

type AppItems = Awaited<ReturnType<typeof renderInApp>>;

const bar = () =>
  screen.getByLabelText<HTMLTextAreaElement>(EDITING_LABELS.formulaBar, {
    selector: "textarea",
  });

/** Goes to a cell and replaces its text in the bar. */
async function typeInBar(
  { user, cell }: Pick<Items, "user" | "cell">,
  [id, field]: [id: number, field?: string],
  text: string,
) {
  await user.click(cell(id, field));
  await user.clear(bar());
  await user.type(bar(), text);
}

/** Waits until the bar shows a refused text with its message, and no save of it runs. */
async function expectRefused(
  text: string,
  message = EDITING_LABELS.unfitValue,
) {
  await waitFor(() => {
    expect(bar().value).toBe(text);
    expect(bar().getAttribute("aria-invalid")).toBe("true");
    expect(bar().readOnly).toBe(false);
    expect(screen.getByText(message)).toBeDefined();
  });
}

/** Waits until the bar shows a text without a message. */
async function expectNoMessage(text: string) {
  await waitFor(() => {
    expect(bar().value).toBe(text);
    expect(bar().getAttribute("aria-invalid")).toBeNull();
    expect(screen.queryByText(EDITING_LABELS.unfitValue)).toBeNull();
  });
}

/** Types letters for the price of a row, which the number column refuses. */
async function refusePrice(
  table: Pick<Items, "user" | "cell">,
  id: number,
  text: string,
) {
  await typeInBar(table, [id], `${text}{Enter}`);
  await expectRefused(text);
}

const waitForRow = ({ api }: Pick<Items, "api">, id: number, row: object) =>
  waitFor(() => expect(api().getRow(id)).toMatchObject(row));

/** Runs the work behind settled promises. It counts steps, because a slow machine stretches time. */
async function runSteps() {
  for (let step = 0; step < 20; step++) {
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
  }
}

/** Replaces the text in the open editor of a column. The editor can stay open. */
async function replaceInEditor(
  { user }: Pick<Items, "user">,
  text: string,
  title = "Price",
) {
  const label = EDITING_LABELS.editCell(title);
  await user.clear(await screen.findByLabelText(label));
  await user.keyboard(text);
}

/** Replaces the text in the open editor of a column. The last key must end the edit. */
async function typeInEditor(
  table: Pick<Items, "user">,
  text: string,
  title = "Price",
) {
  await replaceInEditor(table, text, title);
  const label = EDITING_LABELS.editCell(title);
  await waitFor(() => expect(screen.queryByLabelText(label)).toBeNull());
}

/** Edits the price in the cell itself, and ends the edit with a key. */
async function editPrice(
  table: Pick<Items, "user" | "cell">,
  id: number,
  text: string,
  key: "{Enter}" | "{Escape}",
) {
  await table.user.dblClick(table.cell(id));
  await typeInEditor(table, `${text}${key}`);
}

describe("a refused text in the formula bar", () => {
  it.each<{ step: string; run: (table: Items) => Promise<unknown> }>([
    {
      step: "a saved text for another cell",
      async run(table) {
        await typeInBar(table, [2], "8{Enter}");
        await waitForRow(table, 2, { price: 8 });
      },
    },
    {
      step: "a saved text for another cell of its row",
      async run(table) {
        await typeInBar(table, [1, "name"], "Anna{Enter}");
        await waitForRow(table, 1, { name: "Anna", price: 1200 });
      },
    },
    {
      step: "a refused text for another cell",
      run: (table) => refusePrice(table, 2, "xyz"),
    },
    {
      step: "a saved edit in another cell",
      async run(table) {
        await editPrice(table, 2, "8", "{Enter}");
        await waitForRow(table, 2, { price: 8 });
      },
    },
    {
      step: "a canceled edit in another cell",
      run: (table) => editPrice(table, 2, "8", "{Escape}"),
    },
    {
      step: "a canceled edit in its own cell",
      run: (table) => editPrice(table, 1, "8", "{Escape}"),
    },
  ])("is there again with its message after $step", async ({ run }) => {
    const table = await renderItems();
    await refusePrice(table, 1, "abc");

    await run(table);
    await table.user.click(table.cell(1));

    await expectRefused("abc");
    expect(table.api().getRow(1)).toMatchObject({ price: 1200 });
  });

  it("shows in its own cell if two cells have one", async () => {
    const table = await renderItems();
    await refusePrice(table, 1, "abc");
    await refusePrice(table, 2, "xyz");

    await table.user.click(table.cell(1));
    await expectRefused("abc");

    await table.user.click(table.cell(2));
    await expectRefused("xyz");
  });
});

describe("a new value in a cell with a refused text", () => {
  it("shows in the formula bar after an edit in the cell", async () => {
    const table = await renderItems();
    await refusePrice(table, 1, "abc");

    await editPrice(table, 1, "7", "{Enter}");
    await waitForRow(table, 1, { price: 7 });
    await table.user.click(table.cell(1));

    await expectNoMessage("7");
  });

  it("shows in the formula bar after a second edit sets the first value again", async () => {
    const table = await renderItems();
    await refusePrice(table, 1, "abc");

    await editPrice(table, 1, "7", "{Enter}");
    await waitForRow(table, 1, { price: 7 });
    await table.user.click(table.cell(1));
    await expectNoMessage("7");
    await editPrice(table, 1, "1200", "{Enter}");
    await waitForRow(table, 1, { price: 1200 });
    await table.user.click(table.cell(1));

    await expectNoMessage("1200");
  });

  it.each([
    { focus: "the cell", focusedId: 1 },
    { focus: "another cell", focusedId: 2 },
  ])(
    "leaves the text in the formula bar if it comes from `updateRows` while $focus has the focus",
    async ({ focusedId }) => {
      const table = await renderItems();
      await refusePrice(table, 1, "abc");
      await table.user.click(table.cell(focusedId));

      act(() => table.api().updateRows([{ id: 1, price: 7 }]));
      await table.user.click(table.cell(1));

      await expectRefused("abc");
      expect(table.api().getRow(1)).toMatchObject({ price: 7 });
    },
  );
});

describe("Escape in the formula bar", () => {
  it("drops the refused text of the shown cell, and keeps the one of another cell", async () => {
    const table = await renderItems();
    const { user, api, cell } = table;
    await refusePrice(table, 2, "xyz");
    await refusePrice(table, 1, "abc");

    await user.keyboard("{Escape}");
    await expectNoMessage("1200");

    await user.click(bar());
    await user.click(cell(2));
    await expectRefused("xyz");
    expect(api().getRow(1)).toMatchObject({ price: 1200 });

    await user.click(cell(1));
    await expectNoMessage("1200");
  });

  it("keeps the refused text of another cell if the shown cell has none", async () => {
    const table = await renderItems();
    const { user, cell } = table;
    await refusePrice(table, 1, "abc");
    await user.click(cell(2));
    await user.click(bar());

    await user.keyboard("{Escape}");
    await expectNoMessage("5");

    await user.click(cell(1));
    await expectRefused("abc");
  });
});

describe("a save from the formula bar with a refused text", () => {
  it("saves the corrected text once, and keeps the refused text of another cell", async () => {
    const table = await renderItems();
    const { user, cell, processRowUpdate } = table;
    await refusePrice(table, 1, "abc");
    await refusePrice(table, 2, "xyz");

    await typeInBar(table, [1], "9{Enter}");
    await waitForRow(table, 1, { price: 9 });

    await user.click(cell(1));
    await expectNoMessage("9");
    await user.click(bar());
    await user.click(cell(2));
    await expectRefused("xyz");
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    expect(processRowUpdate.mock.lastCall?.[0]).toMatchObject({
      id: 1,
      price: 9,
    });
  });

  it("does not save the text of another cell again when the bar loses the focus", async () => {
    const message = "Not now";
    let isRefusing = true;
    const table = await renderItems({
      columns: [
        {
          ...NAME,
          preProcessEditCellProps: ({ props }) =>
            isRefusing ? { ...props, error: message } : props,
        },
      ],
    });
    const { user, api, cell, processRowUpdate } = table;
    await typeInBar(table, [1, "name"], "Anna{Enter}");
    await expectRefused("Anna", message);
    await user.click(cell(2, "name"));
    // From here on, the check would let the refused text through.
    isRefusing = false;

    await user.click(bar());
    await user.click(cell(2, "name"));
    await typeInBar(table, [2, "name"], "Benny");
    await user.click(cell(3, "name"));

    await waitForRow(table, 2, { name: "Benny" });
    expect(processRowUpdate.mock.calls.map(([{ id }]) => id)).toEqual([2]);
    expect(api().getRow(1)).toMatchObject({ name: "Ann" });
  });
});

describe("a text that the app refuses", () => {
  /** Row 1 refuses the price `8.0` until the test calls `accept`. The focus is then in row 2. */
  async function refuseInApp() {
    let isRefusing = true;
    const save = vi.fn(async (newRow: Item) => {
      if (isRefusing && newRow.id === 1) throw new Error("offline");
      return newRow;
    });
    const onError = vi.fn();
    const table = await renderItems({
      processRowUpdate: save,
      onProcessRowUpdateError: onError,
    });
    const countSaves = () =>
      save.mock.calls.filter(([{ id }]) => id === 1).length;

    await typeInBar(table, [1], "8.0{Enter}");
    await waitFor(() => {
      expect(onError).toHaveBeenCalledTimes(1);
      expect(bar().readOnly).toBe(false);
    });

    function accept() {
      isRefusing = false;
    }

    /** Goes to row 2, and waits until every save of row 1 has ended. */
    async function leave() {
      await table.user.click(table.cell(2));
      await waitFor(() => expect(onError).toHaveBeenCalledTimes(countSaves()));
    }

    /** Saves a text for row 2, so each save that started before has had its turn. */
    async function saveOther() {
      await typeInBar(table, [2], "9{Enter}");
      await waitForRow(table, 2, { price: 9 });
    }

    return { ...table, countSaves, accept, leave, saveOther };
  }

  it("is there again without a message after a saved text for another cell", async () => {
    const { user, api, cell, leave, saveOther } = await refuseInApp();
    await leave();
    await saveOther();

    await user.click(cell(1));

    await expectNoMessage("8.0");
    expect(api().getRow(1)).toMatchObject({ price: 1200 });
  });

  it("is not saved again when the bar loses the focus in another cell", async () => {
    const { user, cell, countSaves, leave, saveOther } = await refuseInApp();
    await leave();
    const before = countSaves();

    await user.click(bar());
    await user.click(cell(2));
    await user.click(bar());
    await user.click(cell(2));
    await saveOther();

    expect(countSaves()).toBe(before);
  });

  it("is saved once more with Enter in its own cell", async () => {
    const table = await refuseInApp();
    const { user, cell, countSaves } = table;
    await table.leave();
    await table.saveOther();
    const before = countSaves();
    table.accept();
    await user.click(cell(1));
    await expectNoMessage("8.0");
    await user.click(bar());

    await user.keyboard("{Enter}");
    await waitForRow(table, 1, { price: 8 });

    await user.click(cell(1));
    await expectNoMessage("8");
    await user.click(bar());
    await user.click(cell(2));
    await table.saveOther();
    expect(countSaves()).toBe(before + 1);
  });

  it("is not saved by a later blur after Escape", async () => {
    const table = await refuseInApp();
    const { user, api, cell, countSaves } = table;
    const before = countSaves();
    table.accept();

    await user.keyboard("{Escape}");
    await expectNoMessage("1200");
    await user.click(bar());
    await user.click(cell(1));
    await user.click(bar());
    await user.click(cell(2));
    await table.saveOther();

    expect(countSaves()).toBe(before);
    expect(api().getRow(1)).toMatchObject({ price: 1200 });
  });
});

describe("a value that the app changes while a check of the text runs", () => {
  it("leaves the text in the formula bar after the check refuses it", async () => {
    let refuse = () => {};
    const table = await renderItems({
      columns: [
        NAME,
        {
          ...PRICE,
          preProcessEditCellProps: ({ props }) =>
            new Promise((resolve) => {
              refuse = () => resolve({ ...props, error: CHECK_MESSAGE });
            }),
        },
      ],
    });
    await typeInBar(table, [1], "9{Enter}");
    await waitFor(() => expect(bar().readOnly).toBe(true));

    act(() => table.api().updateRows([{ id: 1, price: 7 }]));
    refuse();

    await expectRefused("9", CHECK_MESSAGE);
    expect(table.api().getRow(1)).toMatchObject({ price: 7 });
  });
});

describe("a slow second save of a text that the app refused", () => {
  /** The app refuses `8.0` for row 1. Enter saves it again, and the test ends that save. */
  async function startSecondSave() {
    let isFirst = true;
    const second = { accept: () => {}, refuse: () => {} };
    const save = vi.fn((newRow: Item) => {
      if (isFirst) {
        isFirst = false;
        return Promise.reject<Item>(new Error("offline"));
      }
      return new Promise<Item>((resolve, reject) => {
        second.accept = () => resolve(newRow);
        second.refuse = () => reject(new Error("offline"));
      });
    });
    const onError = vi.fn();
    const table = await renderItems({
      processRowUpdate: save,
      onProcessRowUpdateError: onError,
    });
    await typeInBar(table, [1], "8.0{Enter}");
    await waitFor(() => {
      expect(onError).toHaveBeenCalledTimes(1);
      expect(bar().readOnly).toBe(false);
    });

    await table.user.keyboard("{Enter}");
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    return { ...table, save, second };
  }

  it("keeps the text read-only until the save ends, and then shows the saved value", async () => {
    const table = await startSecondSave();
    expect(bar().value).toBe("8.0");
    expect(bar().readOnly).toBe(true);

    // Not in `act`: the save moves the focus, and `user-event` then calls `act` inside of it.
    table.second.accept();
    await waitForRow(table, 1, { price: 8 });
    await table.user.click(table.cell(1));

    await expectNoMessage("8");
    expect(bar().readOnly).toBe(false);
    expect(table.save).toHaveBeenCalledTimes(2);
  });

  it("keeps the text after a second refusal, until Escape drops it", async () => {
    const table = await startSecondSave();

    table.second.refuse();
    await waitFor(() => expect(bar().readOnly).toBe(false));
    await expectNoMessage("8.0");

    await table.user.keyboard("{Escape}");
    await expectNoMessage("1200");
    expect(table.api().getRow(1)).toMatchObject({ price: 1200 });
  });
});

describe("a refused text while the table changes around it", () => {
  it.each<{ way: string; sort: (table: Items) => Promise<void> | void }>([
    {
      way: "a click on the title of its column",
      async sort({ user, api }) {
        const title = api().getColumnHeaderElement("price");
        if (title == null) throw new Error("There is no title of price.");
        await user.click(title);
      },
    },
    {
      way: "`setSortModel`",
      sort: ({ api }) =>
        act(() => api().setSortModel([{ field: "price", sort: "asc" }])),
    },
  ])("stays in its cell after a sort with $way", async ({ sort }) => {
    const table = await renderItems();
    await refusePrice(table, 1, "abc");

    await sort(table);
    expect(table.api().getSortedRowIds()).toEqual([2, 3, 1]);
    await table.user.click(table.cell(1));

    await expectRefused("abc");
  });

  it("stays after a move of a column changes the shown text of the saved formula", async () => {
    const table = await renderItems({
      formulaA1Notation: true,
      rows: [{ id: 1, name: '=REF(COLUMN("price"),ROW(1))*2', price: 1200 }],
      columns: [
        PRICE,
        {
          ...NAME,
          allowFormulas: true,
          preProcessEditCellProps: ({ props }) => ({
            ...props,
            error: CHECK_MESSAGE,
          }),
        },
      ],
    });
    const { user, api, cell } = table;
    await user.click(cell(1, "name"));
    await waitFor(() => expect(bar().value).toBe("=A1*2"));
    await typeInBar(table, [1, "name"], "=1+2{Enter}");
    await expectRefused("=1+2", CHECK_MESSAGE);

    act(() => api().setColumnIndex("price", 2));
    await user.click(cell(1, "name"));

    await expectRefused("=1+2", CHECK_MESSAGE);
    await user.click(bar());
    await user.keyboard("{Escape}");
    // The new letter proves that the move changed the shown text of the saved formula.
    await expectNoMessage("=B1*2");
  });

  it("stays after `updateRows` with an equal value", async () => {
    const table = await renderItems();
    await refusePrice(table, 1, "abc");

    act(() => table.api().updateRows([{ id: 1, price: 1200 }]));
    await expectRefused("abc");

    await table.user.click(table.cell(2));
    await table.user.click(table.cell(1));
    await expectRefused("abc");
  });

  it.each([
    { focus: "it has the focus", focusedId: 1 },
    { focus: "another row has the focus", focusedId: 2 },
  ])(
    "leaves the other cells usable if its row goes away while $focus",
    async ({ focusedId }) => {
      const table = await renderItems();
      const { user, api, cell, processRowUpdate } = table;
      await refusePrice(table, 1, "abc");
      await user.click(cell(focusedId));

      act(() => api().updateRows([{ id: 1, _action: "delete" }]));

      await expectNoMessage("5");
      await typeInBar(table, [2], "8{Enter}");
      await waitForRow(table, 2, { price: 8 });
      await user.click(cell(3));
      await expectNoMessage("6");
      expect(processRowUpdate.mock.calls.map(([{ id }]) => id)).toEqual([2]);
    },
  );
});

describe("a text that the check of the column refuses", () => {
  it("stays empty with its message, also after a visit in another cell", async () => {
    const table = await renderItems({
      columns: [
        {
          ...NAME,
          preProcessEditCellProps: ({ props }) =>
            props.value === "" ? { ...props, error: CHECK_MESSAGE } : props,
        },
      ],
    });
    const { user, api, cell } = table;
    await user.click(cell(1, "name"));
    await user.clear(bar());
    await user.keyboard("{Enter}");
    await expectRefused("", CHECK_MESSAGE);

    await user.click(cell(2, "name"));
    await expectNoMessage("Ben");
    await user.click(cell(1, "name"));

    await expectRefused("", CHECK_MESSAGE);
    expect(api().getRow(1)).toMatchObject({ name: "Ann" });
  });

  it("shows in its own cell beside one in the same row and one in the same column", async () => {
    const table = await renderItems({
      columns: [
        {
          ...NAME,
          preProcessEditCellProps: ({ props }) => ({
            ...props,
            error: CHECK_MESSAGE,
          }),
        },
        PRICE,
      ],
    });
    const { user, cell } = table;
    await refusePrice(table, 1, "abc");
    await refusePrice(table, 2, "xyz");
    await typeInBar(table, [1, "name"], "Anna{Enter}");
    await expectRefused("Anna", CHECK_MESSAGE);

    await user.click(cell(1));
    await expectRefused("abc");
    await user.click(cell(2));
    await expectRefused("xyz");
    await user.click(cell(1, "name"));
    await expectRefused("Anna", CHECK_MESSAGE);
  });
});

describe("two quick Enter presses on a corrected text", () => {
  it("save it once", async () => {
    let finish = () => {};
    const save = vi.fn(
      (newRow: Item) =>
        new Promise<Item>((resolve) => {
          finish = () => resolve(newRow);
        }),
    );
    const table = await renderItems({ processRowUpdate: save });
    await refusePrice(table, 1, "abc");

    // The first save is still open at the second press.
    await typeInBar(table, [1], "9{Enter}{Enter}");
    await waitFor(() => expect(save).toHaveBeenCalled());
    finish();
    await waitForRow(table, 1, { price: 9 });
    await table.user.click(table.cell(1));

    await expectNoMessage("9");
    expect(save).toHaveBeenCalledTimes(1);
  });
});

describe("a text that the app refuses after it has shown the new row", () => {
  type RollBackPlace = "save" | "error handler" | "later step";

  /**
   * The app holds the rows, shows the price 8 at once, and waits for `refuse`. With `isAccepting`,
   * it accepts each later save.
   */
  async function startSave(place: RollBackPlace) {
    const app = {
      isAccepting: false,
      setRows(_rows: SetStateAction<ReadonlyArray<Item>>) {},
      endSave() {},
    };
    function App(props: DataTableProps<Item>) {
      const [rows, setRows] = useState(ITEMS);
      app.setRows = setRows;
      return <DataTable {...props} rows={rows} />;
    }

    const save = vi.fn(async (newRow: Item) => {
      app.setRows((rows) =>
        rows.map((row) => (row.id === newRow.id ? newRow : row)),
      );
      if (app.isAccepting) return newRow;
      await new Promise<void>((resolve) => {
        app.endSave = resolve;
      });
      if (place === "save") app.setRows(ITEMS);
      throw new Error("offline");
    });
    const props: Partial<DataTableProps<Item>> = {
      processRowUpdate: save,
      onProcessRowUpdateError() {
        if (place === "error handler") app.setRows(ITEMS);
      },
    };
    const table = await renderItems(props, App);
    await typeInBar(table, [1], "8.0{Enter}");
    await waitFor(() => expect(table.cell(1).textContent).toBe("8"));
    expect(table.api().getRow(1)).toMatchObject({ price: 8 });
    expect(bar().readOnly).toBe(true);

    /** Ends the save with an error, and waits until the old row is back. */
    async function refuse() {
      app.endSave();
      await waitFor(() => expect(bar().readOnly).toBe(false));
      if (place === "later step") act(() => app.setRows(ITEMS));
      await waitForRow(table, 1, { price: 1200 });
    }

    return { ...table, app, save, refuse };
  }

  it.each<{ place: RollBackPlace }>([
    { place: "save" },
    { place: "error handler" },
    { place: "later step" },
  ])(
    "stays in the bar if the $place takes the old row back",
    async ({ place }) => {
      const { user, api, cell, refuse } = await startSave(place);

      await refuse();

      await expectNoMessage("8.0");
      expect(bar().readOnly).toBe(false);
      // A visit in another cell gives each late change of the bar its turn.
      await user.click(cell(2));
      await expectNoMessage("5");
      await user.click(cell(1));
      await expectNoMessage("8.0");
      expect(api().getRow(1)).toMatchObject({ price: 1200 });
    },
  );

  it("stays if the app sets a new value after the old row is back", async () => {
    const { user, api, cell, app, refuse } = await startSave("later step");
    await refuse();
    await expectNoMessage("8.0");

    act(() => app.setRows(withPrice(7)));

    await expectNoMessage("8.0");
    await user.click(cell(2));
    await expectNoMessage("5");
    await user.click(cell(1));
    await expectNoMessage("8.0");
    expect(api().getRow(1)).toMatchObject({ price: 7 });
  });

  it("gives way to the same value from an edit in the cell, and then to its undo", async () => {
    const table = await startSave("save");
    const { user, api, cell, save } = table;
    await table.refuse();
    await expectNoMessage("8.0");
    // The person leaves the bar before the next change of the cell.
    await user.click(cell(2));
    table.app.isAccepting = true;

    await editPrice(table, 1, "8", "{Enter}");
    await waitForRow(table, 1, { price: 8 });
    await user.click(cell(1));
    await expectNoMessage("8");

    await user.keyboard("{Control>}z{/Control}");
    await waitForRow(table, 1, { price: 1200 });
    await expectNoMessage("1200");

    const count = save.mock.calls.length;
    await user.click(bar());
    await user.click(cell(2));
    await expectNoMessage("5");
    expect(save).toHaveBeenCalledTimes(count);
    expect(api().getRow(1)).toMatchObject({ price: 1200 });
  });

  it("stays if the answer to a waiting save of another cell brings the old value back", async () => {
    const table = await startSave("later step");
    const { user, api, cell, app, save } = table;
    await typeInBar(table, [1, "name"], "Anna{Enter}");
    // The save of the name waits for the save of the price.
    expect(save).toHaveBeenCalledTimes(1);
    let answer = () => {};
    save.mockImplementationOnce(
      (newRow) =>
        new Promise((resolve) => {
          answer = () => resolve({ ...newRow, price: 1200 });
        }),
    );

    app.endSave();
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    // The row still shows the refused price, so the answer changes the price back.
    expect(save.mock.lastCall?.[0]).toMatchObject({ name: "Anna", price: 8 });
    await user.click(cell(1));
    await waitFor(() => expect(bar().readOnly).toBe(false));
    await expectNoMessage("8.0");
    answer();
    await waitForRow(table, 1, { name: "Anna", price: 1200 });

    await user.click(cell(2));
    await expectNoMessage("5");
    await user.click(cell(1));
    await expectNoMessage("8.0");
    expect(api().getRow(1)).toMatchObject({ name: "Anna", price: 1200 });
  });

  it("stays if another cell of the row is saved before the old value is back", async () => {
    const table = await startSave("later step");
    const { user, cell, app } = table;
    app.endSave();
    await waitFor(() => expect(bar().readOnly).toBe(false));
    app.isAccepting = true;
    await typeInBar(table, [1, "name"], "Anna{Enter}");
    await waitForRow(table, 1, { name: "Anna", price: 8 });

    act(() =>
      app.setRows((rows) =>
        rows.map((row) => (row.id === 1 ? { ...row, price: 1200 } : row)),
      ),
    );
    await waitForRow(table, 1, { name: "Anna", price: 1200 });
    await user.click(cell(1));

    await expectNoMessage("8.0");
  });
});

/** Creates a `processRowUpdate` whose saves wait for `accept` or `refuse` while `isHolding`. */
function createHeldSave() {
  const held = { isHolding: true, accept: () => {}, refuse: () => {} };
  const save = vi.fn((newRow: Item) => {
    if (!held.isHolding) return Promise.resolve(newRow);
    return new Promise<Item>((resolve, reject) => {
      held.accept = () => resolve(newRow);
      held.refuse = () => reject(new Error("offline"));
    });
  });
  return { held, save };
}

/**
 * The app accepts 9 for row 1 and then refuses `8.0`, which waited for that save. The bar shows
 * `8.0`, the row holds 9, and the app accepts each later save.
 */
async function refuseAfterSave(props: Partial<DataTableProps<Item>> = {}) {
  const { held, save } = createHeldSave();
  const onError = vi.fn();
  const table = await renderItems({
    processRowUpdate: save,
    onProcessRowUpdateError: onError,
    ...props,
  });
  const { user, cell } = table;
  await typeInBar(table, [1], "9{Enter}");
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  await user.keyboard("{Escape}");
  await expectNoMessage("1200");
  await typeInBar(table, [1], "8.0{Enter}");
  // The second save waits for the first one.
  expect(save).toHaveBeenCalledTimes(1);

  held.accept();
  await waitForRow(table, 1, { price: 9 });
  await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
  held.refuse();
  await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
  // The end of the first save can move the focus.
  await user.click(cell(1));
  await waitFor(() => expect(bar().readOnly).toBe(false));
  held.isHolding = false;
  return { ...table, save };
}

describe("a text that the app refuses while an earlier save of its cell runs", () => {
  it("stays in the bar over the value of the earlier save", async () => {
    const { api } = await refuseAfterSave();

    await expectNoMessage("8.0");
    expect(api().getRow(1)).toMatchObject({ price: 9 });
  });

  it.each<{ step: string; run: (table: Items) => Promise<unknown> }>([
    {
      step: "another cell in its row",
      async run(table) {
        await typeInBar(table, [1, "name"], "Anna{Enter}");
        await waitForRow(table, 1, { name: "Anna", price: 9 });
      },
    },
    {
      step: "the same field in another row",
      async run(table) {
        await typeInBar(table, [2], "7{Enter}");
        await waitForRow(table, 2, { price: 7 });
      },
    },
  ])("stays in the bar after a saved change of $step", async ({ run }) => {
    const table = await refuseAfterSave();

    await run(table);
    await table.user.click(table.cell(1));

    await expectNoMessage("8.0");
    expect(table.api().getRow(1)).toMatchObject({ price: 9 });
  });
});

describe("a later saved change that sets an old value of a cell with a refused text", () => {
  /** Row 2 stands above row 1 with the first price of row 1, so a fill can copy it down. */
  const ROWS: ReadonlyArray<Item> = [
    { id: 2, name: "Ben", price: 1200 },
    { id: 1, name: "Ann", price: 1200 },
    { id: 3, name: "Cid", price: 6 },
  ];

  it.each<{ way: string; change: (table: Items) => Promise<unknown> }>([
    {
      way: "an edit in the cell",
      change: (table) => editPrice(table, 1, "1200", "{Enter}"),
    },
    {
      way: "a paste",
      async change({ user }) {
        await navigator.clipboard.writeText("1200");
        await user.keyboard("{Control>}v{/Control}");
      },
    },
    {
      way: "a fill",
      async change({ user, cell }) {
        await user.click(cell(2));
        await user.keyboard("{Control>}d{/Control}");
      },
    },
    {
      way: "an undo of the earlier save",
      change: ({ user }) => user.keyboard("{Control>}z{/Control}"),
    },
  ])("shows in the formula bar after $way, and stays", async ({ change }) => {
    const table = await refuseAfterSave({
      rows: ROWS,
      cellSelection: true,
      rowSelection: false,
    });
    const { user, api, cell, save } = table;
    await expectNoMessage("8.0");

    await change(table);
    await waitForRow(table, 1, { price: 1200 });
    await user.click(cell(1));
    await expectNoMessage("1200");

    const count = save.mock.calls.length;
    await user.click(bar());
    await user.click(cell(3));
    await expectNoMessage("6");
    expect(save).toHaveBeenCalledTimes(count);
    expect(api().getRow(1)).toMatchObject({ price: 1200 });
  });
});

describe("a second try of a refused text that waits for a paste into its cell", () => {
  it("keeps the text if the app accepts the paste and refuses the text again", async () => {
    const { held, save } = createHeldSave();
    const onError = vi.fn();
    const table = await renderItems({
      processRowUpdate: save,
      onProcessRowUpdateError: onError,
      cellSelection: true,
      rowSelection: false,
    });
    const { user, api, cell } = table;
    await typeInBar(table, [1], "8.0{Enter}");
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    held.refuse();
    await waitFor(() => {
      expect(onError).toHaveBeenCalledTimes(1);
      expect(bar().readOnly).toBe(false);
    });

    // The person leaves the bar before the next change of the cell.
    await user.click(cell(2));
    await user.click(cell(1));
    await navigator.clipboard.writeText("9");
    await user.keyboard("{Control>}v{/Control}");
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    await expectNoMessage("8.0");
    await user.click(bar());
    await user.keyboard("{Enter}");
    await waitFor(() => expect(bar().readOnly).toBe(true));
    // The second try waits for the paste.
    expect(save).toHaveBeenCalledTimes(2);

    held.accept();
    await waitForRow(table, 1, { price: 9 });
    await waitFor(() => expect(save).toHaveBeenCalledTimes(3));
    held.refuse();
    await waitFor(() => {
      expect(onError).toHaveBeenCalledTimes(2);
      expect(bar().readOnly).toBe(false);
    });

    await expectNoMessage("8.0");
    await user.click(cell(2));
    await user.click(cell(1));
    await expectNoMessage("8.0");
    expect(api().getRow(1)).toMatchObject({ price: 9 });
  });
});

describe("a refused text of the formula bar", () => {
  const saveName = (table: AppItems) =>
    typeInBar(table, [1, "name"], "Anna{Enter}");

  const undo = ({ user }: AppItems) => user.keyboard("{Control>}z{/Control}");

  /** Adds a row with the id of the deleted row 1. */
  const addRow = ({ api }: AppItems) =>
    act(() => api().updateRows([{ id: 1, name: "Ann", price: 1200 }]));

  // At the start, the bar holds `abc` for the price of row 1, and the focus is in row 2.
  it.each<{
    name: string;
    run: (table: AppItems) => unknown;
    /** What the bar shows in place of the text. Without it, the text stays. */
    shown?: string;
    /** What the row holds at the end. */
    row: object;
    /** The row whose price the person visits at the end. Default 1. */
    id?: number;
    props?: Partial<DataTableProps<Item>>;
  }>([
    {
      name: "gives way to an edit whose answer sets the old value again",
      async run(table) {
        table.processRowUpdate.mockImplementationOnce((newRow) => ({
          ...newRow,
          price: 1200,
        }));
        await editPrice(table, 1, "7", "{Enter}");
        expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
      },
      shown: "1200",
      row: { price: 1200 },
    },
    {
      name: "stays after an edit that ends with the same value",
      run: (table) => editPrice(table, 1, "1200", "{Enter}"),
      row: { price: 1200 },
    },
    {
      name: "stays after an edit that the app refuses",
      async run(table) {
        table.processRowUpdate.mockImplementationOnce(() => {
          throw new Error("offline");
        });
        await table.user.dblClick(table.cell(1));
        await replaceInEditor(table, "7{Enter}");
        await waitFor(() =>
          expect(table.processRowUpdate).toHaveBeenCalledTimes(1),
        );
        // The editor stays open after a refusal.
        await typeInEditor(table, "8{Escape}");
      },
      row: { price: 1200 },
    },
    {
      name: "stays after a paste that changes only the cell beside it",
      async run(table) {
        await table.user.click(table.cell(1, "name"));
        await navigator.clipboard.writeText("Anna\t1200");
        await table.user.keyboard("{Control>}v{/Control}");
        await waitForRow(table, 1, { name: "Anna" });
      },
      row: { name: "Anna", price: 1200 },
    },
    {
      name: "gives way to an undo that writes to the cell",
      async run(table) {
        await editPrice(table, 1, "7", "{Enter}");
        await refusePrice(table, 1, "abc");
        await table.user.click(table.cell(2));
        await undo(table);
        await waitForRow(table, 1, { price: 1200 });
      },
      shown: "1200",
      row: { price: 1200 },
    },
    {
      name: "gives way to a redo that writes to the cell",
      async run(table) {
        await editPrice(table, 1, "7", "{Enter}");
        await undo(table);
        await waitForRow(table, 1, { price: 1200 });
        await refusePrice(table, 1, "abc");
        await table.user.click(table.cell(2));
        await table.user.keyboard("{Control>}y{/Control}");
        await waitForRow(table, 1, { price: 7 });
      },
      shown: "7",
      row: { price: 7 },
    },
    {
      name: "stays if the answer to a save of another cell brings an equal value as a new object",
      props: { rows: withPrice(new Money(1200)) },
      async run(table) {
        table.processRowUpdate.mockImplementationOnce((newRow) => ({
          ...newRow,
          price: new Money(1200),
        }));
        await saveName(table);
        await waitForRow(table, 1, { name: "Anna" });
      },
      row: { name: "Anna", price: new Money(1200) },
    },
    {
      name: "stays if the answer to a save of another cell brings an empty text for null",
      props: { rows: withPrice(null) },
      async run(table) {
        table.processRowUpdate.mockImplementationOnce((newRow) => ({
          ...newRow,
          price: "",
        }));
        await saveName(table);
        await waitForRow(table, 1, { name: "Anna" });
      },
      row: { name: "Anna", price: "" },
    },
    {
      name: "stays if the answer to a save of another cell brings a new value",
      async run(table) {
        table.processRowUpdate.mockImplementationOnce((newRow) => ({
          ...newRow,
          price: 1300,
        }));
        await saveName(table);
        await waitForRow(table, 1, { name: "Anna" });
      },
      row: { name: "Anna", price: 1300 },
    },
    {
      name: "gives way to an edit of another cell whose `valueSetter` writes to the cell",
      props: {
        columns: [
          {
            ...NAME,
            valueSetter: (value, row) => ({
              ...row,
              name: String(value),
              price: 7,
            }),
          },
          PRICE,
        ],
      },
      async run(table) {
        await saveName(table);
        await waitForRow(table, 1, { name: "Anna" });
      },
      shown: "7",
      row: { name: "Anna", price: 7 },
    },
    {
      name: "stays after an edit of the full row that changes only another cell",
      props: { editMode: "row" },
      async run(table) {
        await table.user.dblClick(table.cell(1, "name"));
        await typeInEditor(table, "Anna{Enter}", "Name");
      },
      row: { name: "Anna", price: 1200 },
    },
    {
      name: "gives way to an edit of the full row that changes the cell",
      props: { editMode: "row" },
      run: (table) => editPrice(table, 1, "7", "{Enter}"),
      shown: "7",
      row: { name: "Ann", price: 7 },
    },
    {
      name: "stays after new `rows` with equal values",
      run: ({ setRows }) => setRows(ITEMS.map((row) => ({ ...row }))),
      row: { price: 1200 },
    },
    {
      name: "stays after new `rows` with a new value",
      run: ({ setRows }) => setRows(withPrice(1300)),
      row: { price: 1300 },
    },
    {
      name: "is gone if `updateRows` deletes the row and adds one with the same id",
      run(table) {
        act(() => table.api().updateRows([{ id: 1, _action: "delete" }]));
        expect(table.api().getRow(1)).toBeNull();
        addRow(table);
      },
      shown: "1200",
      row: { price: 1200 },
    },
    {
      name: "is gone if the answer to a save deletes the row and the app adds one with the same id",
      async run(table) {
        table.processRowUpdate.mockImplementationOnce((newRow) => ({
          ...newRow,
          _action: "delete",
        }));
        await saveName(table);
        await waitFor(() => expect(table.api().getRow(1)).toBeNull());
        addRow(table);
      },
      shown: "1200",
      row: { name: "Ann", price: 1200 },
    },
    {
      name: "is there again after new `rows` without the row bring it back later",
      async run({ user, cell, setRows }) {
        await user.click(cell(1));
        setRows(ITEMS.filter(({ id }) => id !== 1));
        // The focus goes to the next row, so the text does not show.
        await expectNoMessage("5");
        setRows(ITEMS);
      },
      row: { price: 1200 },
    },
    {
      name: "does not follow its row to another id",
      run: ({ setRows }) =>
        setRows(ITEMS.map((row) => (row.id === 1 ? { ...row, id: 10 } : row))),
      shown: "1200",
      row: { name: "Ann", price: 1200 },
      id: 10,
    },
    {
      name: "stays if `processRowUpdate` writes a new value into the row of a save of another cell",
      async run(table) {
        table.processRowUpdate.mockImplementationOnce((newRow) =>
          Object.assign(newRow, { price: 1300 }),
        );
        await saveName(table);
        await waitForRow(table, 1, { name: "Anna" });
      },
      row: { name: "Anna", price: 1300 },
    },
    {
      name: "gives way to an edit if `processRowUpdate` writes the old value into the row that it got",
      async run(table) {
        table.processRowUpdate.mockImplementationOnce((newRow) =>
          Object.assign(newRow, { price: 1200 }),
        );
        await editPrice(table, 1, "7", "{Enter}");
        expect(table.processRowUpdate).toHaveBeenCalledTimes(1);
      },
      shown: "1200",
      row: { price: 1200 },
    },
    {
      name: "stays after a save of another cell if its `valueGetter` returns a new instance on each call",
      props: {
        columns: [
          NAME,
          {
            ...PRICE,
            valueSetter: (value, row) => ({ ...row, price: Number(value) }),
            valueGetter: (_value, row) => new Money(Number(row.price)),
          },
        ],
      },
      async run(table) {
        await saveName(table);
        await waitForRow(table, 1, { name: "Anna" });
      },
      row: { name: "Anna", price: 1200 },
    },
    {
      name: "gives way to an undo in a column that keeps its value under another key",
      props: {
        rows: ITEMS.map((row) => ({
          ...row,
          price: null,
          cost: Number(row.price),
        })),
        columns: [
          NAME,
          {
            ...PRICE,
            valueSetter: (value, row) => ({ ...row, cost: Number(value) }),
            valueGetter: (_value, row) => row.cost,
          },
        ],
      },
      async run(table) {
        await editPrice(table, 1, "7", "{Enter}");
        await waitForRow(table, 1, { cost: 7 });
        await refusePrice(table, 1, "abc");
        await table.user.click(table.cell(2));
        await undo(table);
        await waitForRow(table, 1, { cost: 1200 });
      },
      shown: "1200",
      row: { cost: 1200 },
    },
  ])("$name", async ({ run, shown, row, id = 1, props }) => {
    const table = await renderInApp({
      cellSelection: true,
      rowSelection: false,
      onProcessRowUpdateError() {},
      ...props,
    });
    await refusePrice(table, 1, "abc");
    await table.user.click(table.cell(2));

    await run(table);
    await table.user.click(table.cell(id));

    await (shown == null ? expectRefused("abc") : expectNoMessage(shown));
    expect(table.api().getRow(id)).toMatchObject(row);
  });
});

describe("a refused text of the formula bar around a slow save or a slow check", () => {
  /** The app holds each save, and the check of the price holds the value 42. */
  async function renderHeld() {
    const { held, save } = createHeldSave();
    const check = { isRunning: false, accept: () => {}, refuse: () => {} };
    const table = await renderItems({
      columns: [
        NAME,
        {
          ...PRICE,
          preProcessEditCellProps({ props }) {
            if (props.value !== 42) return props;
            return new Promise((resolve) => {
              check.isRunning = true;
              check.accept = () => resolve(props);
              check.refuse = () => resolve({ ...props, error: CHECK_MESSAGE });
            });
          },
        },
      ],
      processRowUpdate: save,
      onProcessRowUpdateError() {},
      cellSelection: true,
      rowSelection: false,
    });
    return { ...table, held, save, check };
  }

  type HeldItems = Awaited<ReturnType<typeof renderHeld>>;

  /** Saves edits of the cell while the check of `42` runs. Then the check refuses the text. */
  async function editDuringCheck(
    table: HeldItems,
    prices: ReadonlyArray<number>,
  ) {
    table.held.isHolding = false;
    await typeInBar(table, [1], "42{Enter}");
    await waitFor(() => expect(bar().readOnly).toBe(true));
    for (const price of prices) {
      await editPrice(table, 1, String(price), "{Enter}");
      await waitForRow(table, 1, { price });
    }
    table.check.refuse();
  }

  it.each<{
    name: string;
    run: (table: HeldItems) => Promise<void>;
    /** What the bar shows in place of the text. Without it, `abc` stays. */
    shown?: string;
    price: number;
  }>([
    {
      name: "stays over the value of a paste that started before the text",
      async run(table) {
        const { user, cell, save, held } = table;
        await user.click(cell(1));
        await navigator.clipboard.writeText("9");
        await user.keyboard("{Control>}v{/Control}");
        await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
        await refusePrice(table, 1, "abc");
        await user.click(cell(2));
        held.accept();
        await waitForRow(table, 1, { price: 9 });
      },
      price: 9,
    },
    {
      name: "gives way to an edit that is saved before the check refuses the text",
      run: (table) => editDuringCheck(table, [7]),
      shown: "7",
      price: 7,
    },
    {
      name: "gives way to two edits that end with the old value before the check refuses the text",
      run: (table) => editDuringCheck(table, [7, 1200]),
      shown: "1200",
      price: 1200,
    },
    {
      name: "gives way to an edit that waits for the save of the text",
      async run(table) {
        const { user, cell, save, held } = table;
        await typeInBar(table, [1], "8.0{Enter}");
        await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
        await user.dblClick(cell(1));
        await replaceInEditor(table, "7{Enter}");
        // The edit waits for the save of the text.
        expect(save).toHaveBeenCalledTimes(1);
        held.refuse();
        await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
        held.accept();
        await waitForRow(table, 1, { price: 7 });
      },
      shown: "7",
      price: 7,
    },
  ])("$name", async ({ run, shown, price }) => {
    const table = await renderHeld();

    await run(table);
    // A visit in another cell gives each late change of the bar its turn.
    await table.user.click(table.cell(2));
    await expectNoMessage("5");
    await table.user.click(table.cell(1));

    await (shown == null ? expectRefused("abc") : expectNoMessage(shown));
    expect(table.api().getRow(1)).toMatchObject({ price });
  });

  /** Saves the valid text `42` for the price of row 1, and returns while its check runs. */
  async function startCheck(table: HeldItems) {
    await typeInBar(table, [1], "42{Enter}");
    await waitFor(() => {
      expect(table.check.isRunning).toBe(true);
      expect(bar().readOnly).toBe(true);
    });
  }

  /** Lets the check accept `42` while the app still holds the save of an edit of the cell to 7. */
  async function acceptDuringSave(table: HeldItems) {
    const { user, cell, save, held, check } = table;
    await startCheck(table);
    await user.dblClick(cell(1));
    await replaceInEditor(table, "7{Enter}");
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    // The app holds only the save of the edit.
    held.isHolding = false;
    check.accept();
    await runSteps();
  }

  it.each<{
    name: string;
    run: (table: HeldItems) => Promise<void>;
    /** The price in each call of `processRowUpdate`. */
    sentPrices: ReadonlyArray<number>;
    /** What the row holds at the end. */
    row: { name?: string; price: number };
    /** Whether the bar holds the refused text `abc` at the end. Else it shows the price. */
    isRefused?: boolean;
  }>([
    {
      name: "is not saved over an edit of the cell that was saved during the check",
      async run(table) {
        table.held.isHolding = false;
        await startCheck(table);
        await editPrice(table, 1, "7", "{Enter}");
        await waitForRow(table, 1, { price: 7 });
        table.check.accept();
      },
      sentPrices: [7],
      row: { price: 7 },
    },
    {
      name: "is not saved over an edit of the cell whose save ends after the check",
      async run(table) {
        await acceptDuringSave(table);
        table.held.accept();
      },
      sentPrices: [7],
      row: { price: 7 },
    },
    {
      name: "is saved if the app refuses the edit of the cell after the check",
      async run(table) {
        await acceptDuringSave(table);
        table.held.refuse();
        await waitForRow(table, 1, { price: 42 });
        await runSteps();
        // The editor stays open after a refusal.
        await typeInEditor(table, "8{Escape}");
      },
      sentPrices: [7, 42],
      row: { price: 42 },
    },
    {
      name: "is not saved after Escape in the bar",
      async run(table) {
        table.held.isHolding = false;
        await startCheck(table);
        await table.user.keyboard("{Escape}");
        table.check.accept();
      },
      sentPrices: [],
      row: { price: 1200 },
    },
    {
      name: "is not saved after Escape and a new text that the column refuses, which stays",
      async run(table) {
        table.held.isHolding = false;
        await startCheck(table);
        await table.user.keyboard("{Escape}");
        await refusePrice(table, 1, "abc");
        table.check.accept();
      },
      sentPrices: [],
      row: { price: 1200 },
      isRefused: true,
    },
    {
      name: "is not saved in a new row with the id of its deleted row",
      async run(table) {
        table.held.isHolding = false;
        await startCheck(table);
        await table.user.click(table.cell(2));
        const { updateRows, getRow } = table.api();
        act(() => updateRows([{ id: 1, _action: "delete" }]));
        expect(getRow(1)).toBeNull();
        act(() => updateRows([{ id: 1, name: "Dan", price: 500 }]));
        table.check.accept();
      },
      sentPrices: [],
      row: { name: "Dan", price: 500 },
    },
    {
      name: "is saved over a price that the app sets during the check",
      async run(table) {
        table.held.isHolding = false;
        await startCheck(table);
        act(() => table.api().updateRows([{ id: 1, price: 1300 }]));
        expect(table.api().getRow(1)).toMatchObject({ price: 1300 });
        table.check.accept();
        await waitForRow(table, 1, { price: 42 });
      },
      sentPrices: [42],
      row: { price: 42 },
    },
    {
      name: "is saved after an edit of another cell in the row during the check",
      async run(table) {
        table.held.isHolding = false;
        await startCheck(table);
        await typeInBar(table, [1, "name"], "Anna{Enter}");
        await waitForRow(table, 1, { name: "Anna", price: 1200 });
        table.check.accept();
        await waitForRow(table, 1, { price: 42 });
      },
      sentPrices: [1200, 42],
      row: { name: "Anna", price: 42 },
    },
  ])("a valid text in its check $name", async (testCase) => {
    const { run, sentPrices, row, isRefused } = testCase;
    const table = await renderHeld();

    await run(table);
    // A save of `42` that must not start has had its turn after these steps.
    await runSteps();
    const prices = table.save.mock.calls.map(([{ price }]) => price);
    expect(prices).toEqual(sentPrices);
    await table.user.click(table.cell(2));
    await expectNoMessage("5");
    await table.user.click(table.cell(1));

    if (isRefused === true) await expectRefused("abc");
    else await expectNoMessage(String(row.price));
    expect(table.api().getRow(1)).toMatchObject(row);
  });

  it("a valid text that waits for an earlier save of its row is not saved after Escape", async () => {
    const table = await renderHeld();
    const { user, api, save, held } = table;
    await typeInBar(table, [1, "name"], "Anna{Enter}");
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    await typeInBar(table, [1], "8{Enter}");
    await waitFor(() => expect(bar().readOnly).toBe(true));
    // The text waits for the save of the name.
    await runSteps();
    expect(save).toHaveBeenCalledTimes(1);

    await user.keyboard("{Escape}");
    held.isHolding = false;
    held.accept();
    await waitForRow(table, 1, { name: "Anna" });
    // A save of `8` that must not start has had its turn after these steps.
    await runSteps();

    const prices = save.mock.calls.map(([{ price }]) => price);
    expect(prices).not.toContain(8);
    expect(api().getRow(1)).toMatchObject({ name: "Anna", price: 1200 });
  });

  it("a valid text in its check leaves the focus and a new text in the bar after Escape", async () => {
    const table = await renderHeld();
    const { user, api, save, held, check } = table;
    held.isHolding = false;
    await startCheck(table);
    await user.keyboard("{Escape}");
    await expectNoMessage("1200");
    await user.click(bar());
    await user.clear(bar());
    await user.type(bar(), "9");

    check.accept();
    await runSteps();

    expect(document.activeElement).toBe(bar());
    // The bar holds one text per cell, so `9` also shows that the cell is the same.
    expect(bar().value).toBe("9");
    expect(save).not.toHaveBeenCalled();
    expect(api().getRow(1)).toMatchObject({ price: 1200 });
  });

  it("a valid text in its check is saved after an edit of the same column in another row", async () => {
    const table = await renderHeld();
    table.held.isHolding = false;
    await startCheck(table);
    await editPrice(table, 2, "7", "{Enter}");
    await waitForRow(table, 2, { price: 7 });

    table.check.accept();

    await waitForRow(table, 1, { price: 42 });
    expect(table.api().getRow(2)).toMatchObject({ price: 7 });
  });
});

/** A text for the price of row 1 that is refused once, and what the row holds if it is saved. */
interface Refusal {
  refuser: string;
  text: string;
  price: number | string;
  /** Another text, which the person types over the refused one. */
  nextText: string;
  nextPrice: number | string;
  /** The message of the check. Null if the app refuses the text. */
  message: string | null;
}

describe.each<Refusal>([
  {
    refuser: "the app",
    text: "8.0",
    price: 8,
    nextText: "90",
    nextPrice: 90,
    message: null,
  },
  {
    refuser: "the check of the column",
    text: "abc",
    price: "abc",
    nextText: "abcd",
    nextPrice: "abcd",
    message: CHECK_MESSAGE,
  },
])("a text that $refuser refused once", (refusal) => {
  const { text, message } = refusal;

  /** Waits until the bar shows the refused text, and no save of it runs. */
  async function expectText() {
    await (message == null
      ? expectNoMessage(text)
      : expectRefused(text, message));
    await waitFor(() => expect(bar().readOnly).toBe(false));
  }

  /** The app and the check accept each value after the first refusal. The focus is in row 2. */
  async function refuseOnce() {
    let isRefusing = true;
    const save = vi.fn(async (newRow: Item) => {
      if (isRefusing) throw new Error("offline");
      return newRow;
    });
    const onError = vi.fn();
    const checkedPrice: DataTableColumn<Item> = {
      ...PRICE,
      // A number column refuses letters itself, before its check.
      type: "string",
      preProcessEditCellProps: ({ props }) =>
        isRefusing ? { ...props, error: message } : props,
    };
    const table = await renderInApp({
      columns: [NAME, message == null ? PRICE : checkedPrice],
      processRowUpdate: save,
      onProcessRowUpdateError: onError,
    });
    await typeInBar(table, [1], `${text}{Enter}`);
    if (message == null) {
      await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    }
    await expectText();
    isRefusing = false;
    await table.user.click(table.cell(2));

    const countSaves = () =>
      save.mock.calls.filter(([{ id }]) => id === 1).length;
    return { ...table, save, countSaves };
  }

  type RefusedItems = Awaited<ReturnType<typeof refuseOnce>>;

  const clickSameCell = ({ user, cell }: RefusedItems) => user.click(cell(1));
  const clickOtherCell = ({ user, cell }: RefusedItems) => user.click(cell(2));

  it.each<{
    name: string;
    /** What the app does before the person goes into the bar. */
    change?: (table: RefusedItems) => Promise<void> | void;
    /** What the person does in the bar. */
    leave: (table: RefusedItems) => Promise<void>;
    /** The price at the end. */
    price: number | string;
    /** Whether the table saves the text of the bar. */
    isSaved: boolean;
  }>([
    {
      name: "is not saved over new `rows` by a click in its cell",
      change: ({ setRows }) => setRows(withPrice(1300)),
      leave: clickSameCell,
      price: 1300,
      isSaved: false,
    },
    {
      name: "is not saved over a value of `updateRows` by a click in another cell",
      change: ({ api }) =>
        act(() => api().updateRows([{ id: 1, price: 1300 }])),
      leave: clickOtherCell,
      price: 1300,
      isSaved: false,
    },
    {
      name: "is not saved over the answer to a save of another cell by a click in its cell",
      async change(table) {
        table.save.mockImplementationOnce(async (newRow) => ({
          ...newRow,
          price: 1300,
        }));
        await typeInBar(table, [1, "name"], "Anna{Enter}");
        await waitForRow(table, 1, { name: "Anna", price: 1300 });
      },
      leave: clickSameCell,
      price: 1300,
      isSaved: false,
    },
    {
      name: "is not saved over the old value by a click in its cell",
      leave: clickSameCell,
      price: 1200,
      isSaved: false,
    },
    {
      name: "is not saved over the old value by a click in another cell",
      leave: clickOtherCell,
      price: 1200,
      isSaved: false,
    },
    {
      name: "is saved once with Enter",
      leave: ({ user }) => user.keyboard("{Enter}"),
      price: refusal.price,
      isSaved: true,
    },
    {
      name: "is saved once with Tab",
      leave: ({ user }) => user.keyboard("{Tab}"),
      price: refusal.price,
      isSaved: true,
    },
    {
      name: "is saved once by a click elsewhere after the person changes it",
      async leave({ user }) {
        await user.clear(bar());
        await user.type(bar(), refusal.nextText);
        await user.click(screen.getByRole("button", { name: "Elsewhere" }));
      },
      price: refusal.nextPrice,
      isSaved: true,
    },
  ])("$name", async ({ change, leave, price, isSaved }) => {
    const table = await refuseOnce();
    const { user, api, cell, countSaves } = table;
    await change?.(table);
    await user.click(cell(1));
    await expectText();
    const before = countSaves();

    await user.click(bar());
    await leave(table);
    // This save starts later, so a save that the blur started has had its turn.
    await typeInBar(table, [3, "name"], "Cyd{Enter}");
    await waitForRow(table, 3, { name: "Cyd" });
    await user.click(cell(1));

    await (isSaved ? expectNoMessage(String(price)) : expectText());
    expect(api().getRow(1)).toMatchObject({ price });
    expect(countSaves()).toBe(before + (isSaved ? 1 : 0));
  });
});

describe("a table with a data source", () => {
  it("shows no formula bar with `showFormulaBar`", async () => {
    const getRows = vi
      .fn<DataSource<Item>["getRows"]>()
      .mockResolvedValue({ rows: ITEMS, rowCount: ITEMS.length });
    const dataSource: DataSource<Item> = { getRows };

    render(
      <DataTable
        label="Items"
        columns={[NAME, PRICE]}
        dataSource={dataSource}
        showFormulaBar
      />,
    );
    expect(await screen.findByRole("gridcell", { name: "Ann" })).toBeDefined();
    // The code of a bar would load only now.
    await act(async () => {
      await vi.dynamicImportSettled();
    });

    expect(screen.queryByLabelText(EDITING_LABELS.formulaBar)).toBeNull();
  });
});

describe("an edit that the app opens in the cell of a text in the formula bar", () => {
  /** Opens the editor of the price of row 1 without an event of the bar. */
  const openEditor = ({ api }: Items) =>
    act(() => api().startCellEditMode({ id: 1, field: "price" }));

  it("replaces a text that was not saved yet with the value that it saves", async () => {
    const table = await renderItems();
    const { user, api, cell, processRowUpdate } = table;
    await typeInBar(table, [1], "8");

    openEditor(table);
    await typeInEditor(table, "7{Enter}");
    await waitForRow(table, 1, { price: 7 });
    await user.click(cell(1));
    await expectNoMessage("7");

    await user.click(bar());
    await user.click(cell(2));
    await expectNoMessage("5");
    expect(api().getRow(1)).toMatchObject({ price: 7 });
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    expect(processRowUpdate.mock.lastCall?.[0]).toMatchObject({
      id: 1,
      price: 7,
    });
  });

  it("drops a text that was not saved yet, also if Escape ends the edit", async () => {
    const table = await renderItems();
    const { user, api, cell, processRowUpdate } = table;
    await typeInBar(table, [1], "8");

    openEditor(table);
    await typeInEditor(table, "7{Escape}");
    await user.click(cell(1));
    await expectNoMessage("1200");

    await user.click(bar());
    await user.click(cell(2));
    await expectNoMessage("5");
    expect(api().getRow(1)).toMatchObject({ price: 1200 });
    expect(processRowUpdate).not.toHaveBeenCalled();
  });

  it("keeps a refused text if Escape ends the edit", async () => {
    const table = await renderItems();
    await refusePrice(table, 1, "abc");

    openEditor(table);
    await typeInEditor(table, "7{Escape}");
    await table.user.click(table.cell(1));

    await expectRefused("abc");
    expect(table.api().getRow(1)).toMatchObject({ price: 1200 });
  });
});

describe("a new text while the focus of the grid goes to another cell", () => {
  it("is saved once in the cell that it was typed for", async () => {
    const table = await renderItems();
    const { user, api, cell, processRowUpdate } = table;
    await typeInBar(table, [1], "8");
    expect(processRowUpdate).not.toHaveBeenCalled();

    act(() => api().setCellFocus(2, "price"));
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));

    await waitForRow(table, 1, { price: 8 });
    await user.click(cell(1));
    await expectNoMessage("8");
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    expect(api().getRow(2)).toMatchObject({ price: 5 });
  });

  it("is saved in its cell if the other cell has a refused text, which stays", async () => {
    const table = await renderItems();
    const { user, api, processRowUpdate } = table;
    await refusePrice(table, 1, "abc");
    await typeInBar(table, [2], "8");

    act(() => api().setCellFocus(1, "price"));
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));

    await waitForRow(table, 2, { price: 8 });
    await expectRefused("abc");
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    expect(api().getRow(1)).toMatchObject({ price: 1200 });
  });
});
