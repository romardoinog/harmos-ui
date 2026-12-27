import { createRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { loadFormulaEditor } from "../components/editors/use-formula-editor-preload";
import DataTable from "../DataTable";
import { type DataSource } from "../features/data-source/types";
import { EDITING_LABELS } from "../labels/editing";
import { type DataTableApi } from "../types/api";
import { type DataTableColumn } from "../types/column";

// The test holds the import of the engine of the formulas until the edit has its text. The code of
// the formula editor loads first, so the editor opens in the same pass as the double click.

const engine = vi.hoisted(() => {
  let open = () => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { open, opened };
});

vi.mock(
  "../features/formulas/create-formula-runtime",
  async (importOriginal) => {
    await engine.opened;
    return importOriginal();
  },
);

interface Person {
  id: number;
  name: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name", editable: true, allowFormulas: true },
];

afterEach(cleanup);

describe("An edit of a DataTable with a data source while the engine loads", () => {
  it("stays open with its field and its text when the engine arrives", async () => {
    await loadFormulaEditor();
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

    render(
      <DataTable
        label="People"
        columns={COLUMNS}
        dataSource={dataSource}
        apiRef={apiRef}
      />,
    );

    const cell = await screen.findByRole("gridcell", { name: "Ann" });
    fireEvent.doubleClick(cell);
    const label = EDITING_LABELS.editCell("Name");
    const field = screen.getByLabelText(label);
    fireEvent.change(field, { target: { value: "Anna" } });
    expect(api().getState().formulaEngine).toBe("loading");

    await act(async () => {
      engine.open();
      await vi.dynamicImportSettled();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(api().getState().formulaEngine).toBe("ready");
    expect(updateRow).not.toHaveBeenCalled();
    expect(api().getCellMode(1, "name")).toBe("edit");
    // The same element: another kind of editor would have mounted a new field.
    expect(screen.getByLabelText(label)).toBe(field);
    expect(field).toHaveProperty("value", "Anna");
  });
});
