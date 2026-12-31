import { createRef } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import DataTable from "../DataTable";
import { type DataSource } from "../features/data-source/types";
import { EDITING_LABELS } from "../labels/editing";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";

// The test holds the import of the formula editor, so an edit opens without its code. A static
// import of that module here would wait for the gate too, and the run would never end.

const editorCode = vi.hoisted(() => {
  let open = () => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { open, opened };
});

vi.mock("../components/editors/FormulaEditor", async (importOriginal) => {
  await editorCode.opened;
  return importOriginal();
});

interface Task {
  id: number;
  due: string | Date;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Task>> = [
  {
    field: "due",
    headerName: "Due",
    type: "date",
    editable: true,
    allowFormulas: true,
  },
];

afterEach(async () => {
  // Also after a failed assertion, so the import does not stay pending.
  editorCode.open();
  cleanup();
  await vi.dynamicImportSettled();
});

describe("An edit in a date column before the code of the formula editor is here", () => {
  it("has a field for a text for a formula, and a date field for a date", async () => {
    const user = userEvent.setup();
    const apiRef = createRef<DataTableApi<Task>>();
    const getRows = vi.fn<DataSource<Task>["getRows"]>().mockResolvedValue({
      rows: [
        { id: 1, due: "=TODAY()" },
        { id: 2, due: new Date(2024, 2, 1) },
      ],
      rowCount: 2,
    });
    const dataSource: DataSource<Task> = { getRows };
    const api = () => {
      if (apiRef.current == null) throw new Error("The table gave no api.");
      return apiRef.current;
    };
    const findCell = (id: number) =>
      waitFor(() => {
        const element = api().getCellElement(id, "due");
        if (element == null) throw new Error(`There is no cell ${id}.`);
        return element;
      });
    const label = EDITING_LABELS.editCell("Due");

    render(
      <DataTable
        label="Tasks"
        columns={COLUMNS}
        dataSource={dataSource}
        apiRef={apiRef}
      />,
    );

    fireEvent.doubleClick(await findCell(1));
    const formulaField = screen.getByLabelText(label);
    expect(formulaField).toBeInstanceOf(HTMLInputElement);
    expect(formulaField).toHaveProperty("type", "text");
    expect(formulaField).toHaveProperty("value", "=TODAY()");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(api().getCellMode(1, "due")).toBe("view"));

    fireEvent.doubleClick(await findCell(2));
    expect(screen.getByLabelText(label)).toHaveProperty("type", "date");
  });
});
