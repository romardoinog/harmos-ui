import { createRef } from "react";
import {
  act,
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

interface Person {
  id: number;
  name: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name", editable: true, allowFormulas: true },
];

afterEach(async () => {
  // Also after a failed assertion, so the import does not stay pending.
  editorCode.open();
  cleanup();
  await vi.dynamicImportSettled();
});

describe("An edit of a DataTable before the code of the formula editor is here", () => {
  it("takes every key in a text field, and the next edit has the formula editor", async () => {
    const user = userEvent.setup();
    const apiRef = createRef<DataTableApi<Person>>();
    const getRows = vi.fn<DataSource<Person>["getRows"]>().mockResolvedValue({
      rows: [
        { id: 1, name: "Ann" },
        { id: 2, name: "Ben" },
      ],
      rowCount: 2,
    });
    const updateRow = vi
      .fn<NonNullable<DataSource<Person>["updateRow"]>>()
      .mockImplementation(({ updatedRow }) => Promise.resolve(updatedRow));
    const dataSource: DataSource<Person> = { getRows, updateRow };
    const api = () => {
      if (apiRef.current == null) throw new Error("The table gave no api.");
      return apiRef.current;
    };
    const label = EDITING_LABELS.editCell("Name");

    render(
      <DataTable
        label="People"
        columns={COLUMNS}
        dataSource={dataSource}
        apiRef={apiRef}
      />,
    );

    await user.click(await screen.findByRole("gridcell", { name: "Ann" }));
    await user.keyboard("1");

    // The field is there in the same pass as the key, so no key is lost.
    const field = screen.getByLabelText(label);
    expect(field).toBeInstanceOf(HTMLInputElement);
    expect(document.activeElement).toBe(field);

    await user.keyboard("234");
    expect(field).toHaveProperty("value", "1234");
    await user.keyboard("{Enter}");

    await waitFor(() => expect(api().getCellMode(1, "name")).toBe("view"));
    expect(updateRow).toHaveBeenCalledTimes(1);
    expect(updateRow).toHaveBeenCalledWith({
      rowId: 1,
      updatedRow: { id: 1, name: "1234" },
      previousRow: { id: 1, name: "Ann" },
    });

    await act(async () => {
      editorCode.open();
      await vi.dynamicImportSettled();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    fireEvent.doubleClick(await screen.findByRole("gridcell", { name: "Ben" }));

    // The formula editor has a `textarea`, and the field for a text of this column an `input`.
    expect(screen.getByLabelText(label)).toBeInstanceOf(HTMLTextAreaElement);
  });
});
