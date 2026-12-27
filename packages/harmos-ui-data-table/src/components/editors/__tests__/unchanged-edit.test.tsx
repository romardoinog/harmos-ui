import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

interface Person {
  id: number;
  name: string;
  joined: Date;
  city: string;
}

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ann", joined: new Date(2024, 2, 1), city: "Oslo" },
  { id: 2, name: "Ben", joined: new Date(2023, 6, 15), city: "Rome" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name", editable: true },
  { field: "joined", headerName: "Joined", type: "date", editable: true },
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
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("The table gave no api.");
    return apiRef.current;
  };
  const cell = (id: number, field: string) => {
    const element = api().getCellElement(id, field);
    if (element == null) throw new Error(`There is no cell ${id}, ${field}.`);
    return element;
  };
  return { user, api, cell, processRowUpdate };
}

const queryEditor = (title: string) =>
  screen.queryByLabelText(EDITING_LABELS.editCell(title));

const waitForClosed = (title: string) =>
  waitFor(() => expect(queryEditor(title)).toBeNull());

describe("an edit without a change", () => {
  it.each([
    { name: "Enter right away", keys: "{Enter}" },
    {
      name: "the same text typed again",
      keys: "{Backspace}{Backspace}{Backspace}Ann{Enter}",
    },
  ])("calls no processRowUpdate after $name", async ({ keys }) => {
    const { user, cell, processRowUpdate } = renderPeople();
    await user.dblClick(cell(1, "name"));

    await user.keyboard(keys);

    await waitForClosed("Name");
    expect(cell(1, "name").textContent).toBe("Ann");
    expect(processRowUpdate).not.toHaveBeenCalled();
  });

  it("calls no processRowUpdate after a click elsewhere", async () => {
    const { user, cell, processRowUpdate } = renderPeople();
    await user.dblClick(cell(1, "name"));

    await user.click(cell(2, "city"));

    await waitForClosed("Name");
    expect(processRowUpdate).not.toHaveBeenCalled();
  });

  it("calls no processRowUpdate for an unchanged row", async () => {
    const { user, cell, processRowUpdate } = renderPeople({ editMode: "row" });
    await user.dblClick(cell(1, "name"));

    await user.keyboard("{Enter}");

    await waitForClosed("Name");
    expect(processRowUpdate).not.toHaveBeenCalled();
  });
});

describe("a save and the value that was there", () => {
  it("calls no processRowUpdate for the same day as a new Date", async () => {
    const { api, processRowUpdate } = renderPeople();
    const cell = { id: 1, field: "joined" };
    act(() => api().startCellEditMode(cell));
    await act(async () => {
      await api().setEditCellValue({ ...cell, value: new Date(2024, 2, 1) });
    });

    act(() => api().stopCellEditMode(cell));

    await waitForClosed("Joined");
    expect(processRowUpdate).not.toHaveBeenCalled();
  });

  it("calls processRowUpdate once after a change", async () => {
    const { user, cell, processRowUpdate } = renderPeople();
    await user.dblClick(cell(1, "name"));

    await user.keyboard("a{Enter}");

    await waitForClosed("Name");
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
  });
});
