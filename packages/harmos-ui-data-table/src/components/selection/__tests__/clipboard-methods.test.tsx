import { createRef } from "react";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string; age: number; city: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ann", age: 31, city: "Oslo" },
  { id: 2, name: "Ben", age: 42, city: "Rome" },
];

afterEach(cleanup);

function renderPeople(props: Partial<DataTableProps<Person>> = {}) {
  userEvent.setup();
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={[
        { field: "name", editable: true },
        { field: "age", type: "number", editable: true },
        { field: "city" },
      ]}
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("The table gave no api.");
    return apiRef.current;
  };
  return { api };
}

describe("copySelection", () => {
  it.each<{
    name: string;
    select: (api: DataTableApi<Person>) => void;
    text: string;
  }>([
    {
      name: "the selected row",
      select: (api) => api.selectRow(2),
      text: "Ben\t42\tRome",
    },
    {
      name: "the selected cells",
      select: (api) =>
        api.selectCellRange({ id: 1, field: "name" }, { id: 2, field: "age" }),
      text: "Ann\t31\nBen\t42",
    },
  ])("puts $name on the clipboard", async ({ select, text }) => {
    const onClipboardCopy = vi.fn<(copied: string) => void>();
    const { api } = renderPeople({ cellSelection: true, onClipboardCopy });
    act(() => select(api()));

    await act(async () => {
      await api().copySelection();
    });

    await waitFor(() => expect(onClipboardCopy).toHaveBeenCalledWith(text));
    await expect(navigator.clipboard.readText()).resolves.toBe(text);
  });
});

describe("pasteText", () => {
  it("pastes from the selected cell into the editable cells", async () => {
    const processRowUpdate = vi.fn((newRow: Person) => newRow);
    const { api } = renderPeople({ cellSelection: true, processRowUpdate });
    const cell = { id: 1, field: "name" };
    act(() => api().selectCellRange(cell, cell));

    await act(async () => {
      await api().pasteText("Zoe\t50\tBern");
    });

    await waitFor(() =>
      expect(api().getRow(1)).toEqual({
        id: 1,
        name: "Zoe",
        age: 50,
        city: "Oslo",
      }),
    );
    expect(processRowUpdate).toHaveBeenCalledTimes(1);
    expect(api().getRow(2)).toEqual(PEOPLE[1]);
  });
});
