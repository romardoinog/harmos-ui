import { createRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", age: 30 },
  { id: 2, name: "Bob", age: 25 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name", width: 150, minWidth: 100 },
  { field: "age", headerName: "Age", type: "number", width: 120 },
];

const POINTER = {
  pointerId: 1,
  isPrimary: true,
  button: 0,
  pointerType: "mouse",
};

const LINE_CLASSES = [
  "h-[max(--spacing(4),var(--has-menu)*100%)]",
  "w-px",
  "bg-[color-mix(in_srgb,color-mix(in_srgb,var(--color-ink)_28%,var(--color-card))_calc(var(--has-menu)*100%),var(--color-line))]",
];

const ACTIVE_LINE_CLASSES = [
  "group-hover/resize:h-full",
  "group-hover/resize:w-0.5",
  "group-hover/resize:bg-accent",
  "group-active/resize:h-full",
  "group-active/resize:w-0.5",
  "group-active/resize:bg-accent",
];

afterEach(cleanup);

function renderTable() {
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      layout="table"
      apiRef={apiRef}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api };
}

describe("column resize handle", () => {
  it("uses w-3 for fine pointers, pointer-coarse:w-5 for coarse pointers, and no w-2", () => {
    renderTable();

    const handles = screen.getAllByRole("separator");

    expect(handles.length).toBeGreaterThan(0);
    for (const handle of handles) {
      expect(handle.classList.contains("w-3")).toBe(true);
      expect(handle.classList.contains("pointer-coarse:w-5")).toBe(true);
      expect(handle.classList.contains("w-2")).toBe(false);
    }
  });

  it("styles the divider line with --has-menu and accent hover and active classes", () => {
    renderTable();

    for (const handle of screen.getAllByRole("separator")) {
      const line = handle.firstElementChild;
      if (line === null) throw new Error("no divider line");

      for (const className of [...LINE_CLASSES, ...ACTIVE_LINE_CLASSES]) {
        expect(line.classList.contains(className)).toBe(true);
      }
    }
  });

  it("changes width on pointer drag and leaves sort empty and menu closed", () => {
    const { api } = renderTable();
    const handle = screen.getByRole("separator", {
      name: HEADER_LABELS.resizeColumn("Name"),
    });

    fireEvent.pointerDown(handle, { ...POINTER, clientX: 150 });
    fireEvent.pointerMove(window, { ...POINTER, buttons: 1, clientX: 210 });
    fireEvent.pointerUp(window, { ...POINTER, clientX: 210 });
    fireEvent.click(handle, { detail: 1 });

    expect(api().getColumn("name")?.computedWidth).toBe(210);
    expect(api().getSortModel()).toEqual([]);
    expect(api().getState().openColumnMenu).toBeNull();
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
