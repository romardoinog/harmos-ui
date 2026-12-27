import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CHECK_FIELD } from "../../../core/fields";
import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface Person {
  id: number;
  first: string;
  second: string;
  age: number;
  city: string;
}

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, first: "Ann", second: "Nan", age: 31, city: "Oslo" },
  { id: 2, first: "Ben", second: "Neb", age: 42, city: "Rome" },
  { id: 3, first: "Cid", second: "Dic", age: 53, city: "Lima" },
];

const FIELDS = ["first", "second", "age", "city"];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "first", headerName: "First", editable: true },
  { field: "second", headerName: "Second", editable: true },
  { field: "age", headerName: "Age", type: "number", editable: true },
  { field: "city", headerName: "City" },
];

afterEach(cleanup);

function renderPeople(props: Partial<DataTableProps<Person>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Person>>();
  const processRowUpdate = vi.fn((newRow: Person) => newRow);
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      processRowUpdate={processRowUpdate}
      cellSelection
      disableRowSelectionOnClick
      {...props}
    />,
  );

  function cell(id: number, field: string) {
    const element = apiRef.current?.getCellElement(id, field) ?? null;
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  }

  const isSelected = (id: number, field: string) =>
    cell(id, field).getAttribute("aria-selected") === "true";

  /** The selected data cells, row by row. */
  const selected = () =>
    PEOPLE.flatMap(({ id }) =>
      FIELDS.filter((field) => isSelected(id, field)).map(
        (field) => `${id}:${field}`,
      ),
    );

  return { user, cell, isSelected, selected, processRowUpdate };
}

async function clickWith(
  user: UserEvent,
  key: "Shift" | "Control" | "Meta",
  element: HTMLElement,
) {
  await user.keyboard(`{${key}>}`);
  await user.click(element);
  await user.keyboard(`{/${key}}`);
}

/** Waits for what the table still does on its own after a key. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe("cell selection", () => {
  it("marks only the clicked cell with `aria-selected`", async () => {
    const { user, cell, selected } = renderPeople();

    await user.click(cell(1, "first"));
    expect(cell(1, "first").getAttribute("role")).toBe("gridcell");
    expect(selected()).toEqual(["1:first"]);

    await user.click(cell(2, "second"));
    expect(selected()).toEqual(["2:second"]);
  });

  it.each(["Control", "Meta"] as const)(
    "adds and removes a cell with a %s click",
    async (key) => {
      const { user, cell, selected } = renderPeople();
      await user.click(cell(1, "first"));

      await clickWith(user, key, cell(3, "age"));
      expect(selected()).toEqual(["1:first", "3:age"]);

      await clickWith(user, key, cell(1, "first"));
      expect(selected()).toEqual(["3:age"]);
    },
  );

  it("selects the block up to a Shift click", async () => {
    const { user, cell, selected } = renderPeople();
    await user.click(cell(1, "first"));

    await clickWith(user, "Shift", cell(2, "second"));

    expect(selected()).toEqual(["1:first", "1:second", "2:first", "2:second"]);
  });

  it("extends the block with Shift and the arrows", async () => {
    const { user, cell, selected } = renderPeople();
    await user.click(cell(2, "second"));

    await user.keyboard("{Shift>}{ArrowDown}{ArrowRight}{/Shift}");

    expect(selected()).toEqual(["2:second", "2:age", "3:second", "3:age"]);
  });

  it("selects the focused cell with Shift and the space key", async () => {
    const { user, cell, selected } = renderPeople();
    await user.click(cell(1, "first"));

    await user.keyboard("{ArrowRight}{Shift>} {/Shift}");

    expect(selected()).toEqual(["1:first", "1:second"]);
  });

  it("selects every data cell with Ctrl+A, and not the checkbox column", async () => {
    const { user, cell, selected, isSelected } = renderPeople({
      checkboxSelection: true,
    });
    await user.click(cell(1, "first"));

    await user.keyboard("{Control>}a{/Control}");

    expect(selected()).toHaveLength(12);
    expect(isSelected(1, CHECK_FIELD)).toBe(false);
  });

  it("selects no cell without `cellSelection`", async () => {
    const { user, cell, selected } = renderPeople({ cellSelection: false });

    await user.click(cell(1, "first"));
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");

    expect(selected()).toEqual([]);
  });

  it("shows a controlled selection until the prop changes", async () => {
    const onCellSelectionModelChange = vi.fn();
    const { user, cell, selected } = renderPeople({
      cellSelectionModel: new Map([[2, new Set(["city"])]]),
      onCellSelectionModelChange,
    });
    expect(selected()).toEqual(["2:city"]);

    await user.click(cell(1, "first"));

    expect(onCellSelectionModelChange).toHaveBeenLastCalledWith(
      new Map([[1, new Set(["first"])]]),
    );
    expect(selected()).toEqual(["2:city"]);
  });
});

describe("clipboard", () => {
  it("copies the selected block with tabs and line breaks", async () => {
    const { user, cell } = renderPeople();
    await user.click(cell(1, "first"));
    await user.keyboard("{Shift>}{ArrowRight}{ArrowDown}{/Shift}");

    await user.keyboard("{Control>}c{/Control}");

    await waitFor(async () =>
      expect(await navigator.clipboard.readText()).toBe("Ann\tNan\nBen\tNeb"),
    );
  });

  it("copies the focused cell without a selection", async () => {
    const onClipboardCopy = vi.fn();
    const { user, cell } = renderPeople({
      cellSelection: false,
      onClipboardCopy,
    });
    await user.click(cell(2, "first"));

    await user.keyboard("{Meta>}c{/Meta}");

    await waitFor(async () =>
      expect(await navigator.clipboard.readText()).toBe("Ben"),
    );
    expect(onClipboardCopy).toHaveBeenCalledWith("Ben");
  });

  it("pastes a block that starts at the focused cell", async () => {
    const { user, cell, processRowUpdate } = renderPeople();
    await navigator.clipboard.writeText("Zed\tDez\nYan\tNay");
    await user.click(cell(2, "first"));

    await user.keyboard("{Control>}v{/Control}");

    await waitFor(() => expect(cell(3, "second").textContent).toBe("Nay"));
    expect(cell(2, "first").textContent).toBe("Zed");
    expect(cell(2, "second").textContent).toBe("Dez");
    expect(cell(3, "first").textContent).toBe("Yan");
    expect(cell(1, "first").textContent).toBe("Ann");
    expect(processRowUpdate).toHaveBeenCalledTimes(2);
  });

  it("leaves a cell that is not editable as it is on a paste", async () => {
    const { user, cell } = renderPeople();
    await navigator.clipboard.writeText("60\tParis");
    await user.click(cell(1, "age"));

    await user.keyboard("{Control>}v{/Control}");

    await waitFor(() => expect(cell(1, "age").textContent).toBe("60"));
    expect(cell(1, "city").textContent).toBe("Oslo");
  });

  it("pastes nothing with `disableClipboardPaste`", async () => {
    const onClipboardPasteStart = vi.fn();
    const { user, cell, processRowUpdate } = renderPeople({
      disableClipboardPaste: true,
      onClipboardPasteStart,
    });
    await navigator.clipboard.writeText("Zed");
    await user.click(cell(1, "first"));

    await user.keyboard("{Control>}v{/Control}");
    await settle();

    expect(cell(1, "first").textContent).toBe("Ann");
    expect(onClipboardPasteStart).not.toHaveBeenCalled();
    expect(processRowUpdate).not.toHaveBeenCalled();
  });

  it("takes a whole paste back with one Ctrl+Z", async () => {
    const onClipboardPasteEnd = vi.fn();
    const { user, cell } = renderPeople({ onClipboardPasteEnd });
    await navigator.clipboard.writeText("Zed\nYan");
    await user.click(cell(1, "first"));
    await user.keyboard("{Control>}v{/Control}");
    await waitFor(() => expect(onClipboardPasteEnd).toHaveBeenCalled());

    await user.keyboard("{Control>}z{/Control}");

    await waitFor(() => expect(cell(2, "first").textContent).toBe("Ben"));
    expect(cell(1, "first").textContent).toBe("Ann");
  });
});

describe("fill", () => {
  it.each<{
    name: string;
    extend: string;
    key: string;
    filled: ReadonlyArray<[number, string]>;
  }>([
    {
      name: "Ctrl+D copies the top value down a selection",
      extend: "{Shift>}{ArrowDown}{ArrowDown}{/Shift}",
      key: "{Control>}d{/Control}",
      filled: [
        [2, "first"],
        [3, "first"],
      ],
    },
    {
      name: "Ctrl+D copies one cell into the cell below",
      extend: "",
      key: "{Control>}d{/Control}",
      filled: [[2, "first"]],
    },
    {
      name: "Ctrl+R copies the first value to the right in a selection",
      extend: "{Shift>}{ArrowRight}{/Shift}",
      key: "{Control>}r{/Control}",
      filled: [[1, "second"]],
    },
  ])("$name", async ({ extend, key, filled }) => {
    const { user, cell } = renderPeople();
    await user.click(cell(1, "first"));
    if (extend !== "") await user.keyboard(extend);

    await user.keyboard(key);

    await waitFor(() => {
      for (const [id, field] of filled) {
        expect(cell(id, field).textContent).toBe("Ann");
      }
    });
  });

  it("moves the selection and the focus along with Ctrl+R on one cell", async () => {
    const { user, cell, selected } = renderPeople();
    await user.click(cell(1, "first"));

    await user.keyboard("{Control>}r{/Control}");

    await waitFor(() => expect(cell(1, "second").textContent).toBe("Ann"));
    expect(selected()).toEqual(["1:second"]);
    await waitFor(() => expect(document.activeElement).toBe(cell(1, "second")));
  });

  it("fills nothing without `cellSelection`", async () => {
    const { user, cell, processRowUpdate } = renderPeople({
      cellSelection: false,
    });
    await user.click(cell(1, "first"));

    await user.keyboard("{Control>}d{/Control}");
    await settle();

    expect(cell(2, "first").textContent).toBe("Ben");
    expect(processRowUpdate).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: "shows the fill handle at a selected editable cell",
      cellSelectionFillHandle: true,
      field: "first",
      count: 1,
    },
    {
      name: "shows no fill handle without `cellSelectionFillHandle`",
      cellSelectionFillHandle: false,
      field: "first",
      count: 0,
    },
    {
      name: "shows no fill handle at a cell that is not editable",
      cellSelectionFillHandle: true,
      field: "city",
      count: 0,
    },
  ])("$name", async ({ cellSelectionFillHandle, field, count }) => {
    const { user, cell } = renderPeople({ cellSelectionFillHandle });

    await user.click(cell(1, field));

    expect(screen.queryAllByLabelText(EDITING_LABELS.fillHandle)).toHaveLength(
      count,
    );
  });

  it.each([
    { layout: "table", size: "size-2" },
    { layout: "cards", size: "size-3" },
  ] as const)(
    "gives the square of the fill handle a colour and $size with the $layout layout",
    async ({ layout, size }) => {
      const { user, cell } = renderPeople({
        layout,
        cellSelectionFillHandle: true,
      });

      await user.click(cell(1, "first"));

      const handle = screen.getByLabelText(EDITING_LABELS.fillHandle);
      const square = handle.firstElementChild;
      expect([...(square?.classList ?? [])]).toEqual(
        expect.arrayContaining(["bg-accent", size]),
      );
    },
  );
});
