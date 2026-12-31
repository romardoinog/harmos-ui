import { createRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { type DataTableApi } from "../../../types/api";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "cherry" },
  { id: 2, name: "apple" },
];

const COLUMNS = [
  { field: "name", headerName: "Name", width: 150, minWidth: 100 },
];

afterEach(cleanup);

const POINTER = {
  pointerId: 1,
  isPrimary: true,
  button: 0,
  pointerType: "mouse",
};

function renderTable() {
  const apiRef = createRef<DataTableApi<Person>>();
  const onColumnHeaderClick = vi.fn();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      apiRef={apiRef}
      onColumnHeaderClick={onColumnHeaderClick}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("apiRef is empty");
    return apiRef.current;
  };
  const title = screen.getByRole("columnheader", { name: /^Name\b/ });
  const handle = screen.getByRole("separator", {
    name: HEADER_LABELS.resizeColumn("Name"),
  });
  /** Drags the edge far past the smallest width, so the pointer ends over the title. */
  const dragEdge = () => {
    fireEvent.pointerDown(handle, { ...POINTER, clientX: 150 });
    fireEvent.pointerMove(window, { ...POINTER, buttons: 1, clientX: 20 });
  };
  const release = () => {
    fireEvent.pointerUp(window, { ...POINTER, clientX: 20 });
    // The press and the release have the title in common, so the browser clicks it.
    fireEvent.click(title, { detail: 1 });
  };
  return { api, title, dragEdge, release, onColumnHeaderClick };
}

describe("grid-2: the click that the browser sends after a resize", () => {
  it("does not sort, and the next click does", () => {
    const { api, title, dragEdge, release, onColumnHeaderClick } =
      renderTable();

    dragEdge();
    release();

    expect(api().getColumn("name")?.computedWidth).toBe(100);
    expect(api().getSortModel()).toEqual([]);
    expect(onColumnHeaderClick).not.toHaveBeenCalled();

    fireEvent.pointerDown(title, { ...POINTER, clientX: 20 });
    fireEvent.pointerUp(window, { ...POINTER, clientX: 20 });
    fireEvent.click(title, { detail: 1 });

    expect(api().getSortModel()).toEqual([{ field: "name", sort: "asc" }]);
  });

  it("does not sort after Escape stops the resize", () => {
    const { api, dragEdge, release, onColumnHeaderClick } = renderTable();

    dragEdge();
    fireEvent.keyDown(window, { key: "Escape" });
    release();

    expect(api().getColumn("name")?.computedWidth).toBe(150);
    expect(api().getSortModel()).toEqual([]);
    expect(onColumnHeaderClick).not.toHaveBeenCalled();
  });
});

/** Two columns, so one of them has a place to go to. */
function renderTwoColumns() {
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={[...COLUMNS, { field: "id", headerName: "Number" }]}
      // jsdom has no layout, so each point is outside of the table.
      keepColumnPositionIfDraggedOutside
      apiRef={apiRef}
    />,
  );
  return () => {
    if (apiRef.current == null) throw new Error("apiRef is empty");
    return apiRef.current;
  };
}

describe("lost-release: a drag of a column whose release got lost", () => {
  // Ends a gesture that a failed test leaves open, so it does not reach the next test.
  afterEach(() => {
    fireEvent.keyDown(window, { key: "Escape" });
  });

  it("cancels the resize at a mouse move without a pressed button", () => {
    const { api, dragEdge } = renderTable();
    const width = () => api().getColumn("name")?.computedWidth;
    dragEdge();
    expect(width()).toBe(100);

    fireEvent.pointerMove(window, { ...POINTER, buttons: 0, clientX: 200 });

    expect(width()).toBe(150);
    fireEvent.pointerMove(window, { ...POINTER, buttons: 1, clientX: 20 });
    expect(width()).toBe(150);
  });

  it("cancels the move of the column at a mouse move without a pressed button", () => {
    const api = renderTwoColumns();
    const title = screen.getByText("Number");
    fireEvent.pointerDown(title, { ...POINTER, buttons: 1, clientX: 200 });
    fireEvent.pointerMove(window, { ...POINTER, buttons: 1, clientX: 20 });
    expect(api().getState().columnDrag).toEqual({
      field: "id",
      targetIndex: 0,
    });

    fireEvent.pointerMove(window, { ...POINTER, buttons: 0, clientX: 20 });

    expect(api().getState().columnDrag).toBeNull();
    expect(api().getColumnIndex("id")).toBe(1);
  });

  // The browser names no changed button (-1) at such a move, so the release is lost.
  it.each([
    { held: "no button", buttons: 0 },
    { held: "only the middle button", buttons: 4 },
  ])(
    "cancels the resize at a move with $held and no changed button",
    ({ buttons }) => {
      const { api, dragEdge } = renderTable();
      dragEdge();

      fireEvent.pointerMove(window, {
        ...POINTER,
        button: -1,
        buttons,
        clientX: 200,
      });

      expect(api().getColumn("name")?.computedWidth).toBe(150);
    },
  );
});

/** A mouse move that says that the middle button went down, with the main one still held. */
const MIDDLE_PRESS = { ...POINTER, button: 1, buttons: 5 };

/** A mouse move that says that the main button went up, with the middle one still held. */
const MAIN_RELEASE = { ...POINTER, button: 0, buttons: 4 };

describe("chord: a release of the main button while another button is held", () => {
  // Ends a gesture that a failed test leaves open, so it does not reach the next test.
  afterEach(() => {
    fireEvent.keyDown(window, { key: "Escape" });
  });

  it("keeps the new width of the column and ends the resize", () => {
    const { api, dragEdge } = renderTable();
    const width = () => api().getColumn("name")?.computedWidth;
    dragEdge();
    fireEvent.pointerMove(window, { ...MIDDLE_PRESS, clientX: 20 });
    // Another button does not end the drag.
    fireEvent.pointerMove(window, {
      ...POINTER,
      button: -1,
      buttons: 5,
      clientX: 180,
    });
    expect(width()).toBe(180);

    fireEvent.pointerMove(window, { ...MAIN_RELEASE, clientX: 180 });

    expect(width()).toBe(180);
    fireEvent.pointerMove(window, {
      ...POINTER,
      button: -1,
      buttons: 4,
      clientX: 300,
    });
    expect(width()).toBe(180);
  });

  it("moves the column to the new place", () => {
    const api = renderTwoColumns();
    const title = screen.getByText("Number");
    fireEvent.pointerDown(title, { ...POINTER, buttons: 1, clientX: 200 });
    fireEvent.pointerMove(window, { ...POINTER, buttons: 1, clientX: 20 });
    fireEvent.pointerMove(window, { ...MIDDLE_PRESS, clientX: 20 });
    expect(api().getState().columnDrag).toEqual({
      field: "id",
      targetIndex: 0,
    });

    fireEvent.pointerMove(window, { ...MAIN_RELEASE, clientX: 20 });

    expect(api().getState().columnDrag).toBeNull();
    expect(api().getColumnIndex("id")).toBe(0);
  });
});
