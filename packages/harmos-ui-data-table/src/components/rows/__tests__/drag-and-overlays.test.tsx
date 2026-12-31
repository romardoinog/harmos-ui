import { createRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type DataSource } from "../../../features/data-source/types";
import { DataTable } from "../../../index";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableApi } from "../../../types/api";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ada" },
  { id: 2, name: "Bo" },
];

const COLUMNS = [{ field: "name", headerName: "Name" }];

beforeEach(() => {
  // jsdom has no pointer capture.
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
    configurable: true,
    value: () => {},
  });
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
});

describe("Escape during a row drag", () => {
  it("announces a text of its own", () => {
    const { container } = render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        rowReordering
      />,
    );
    const [handle] = screen.getAllByRole("button", {
      name: ROWS_LABELS.moveRow,
    });
    if (handle === undefined) throw new Error("There is no drag handle.");
    const region = container.querySelector('[aria-live="polite"]');
    const pointer = { pointerId: 1, isPrimary: true, button: 0, clientX: 0 };

    fireEvent.pointerDown(handle, { ...pointer, clientY: 0 });
    fireEvent.pointerMove(window, { ...pointer, buttons: 1, clientY: 30 });
    fireEvent.keyDown(window, { key: "Escape" });

    expect(region?.textContent?.trim()).not.toBe("");
    expect(region?.textContent).not.toContain(ROWS_LABELS.rowNotMoved);
  });
});

describe("lost-release: a row drag whose release got lost", () => {
  // Ends a gesture that a failed test leaves open, so it does not reach the next test.
  afterEach(() => {
    fireEvent.keyDown(window, { key: "Escape" });
  });

  it("cancels the drag at a mouse move without a pressed button", () => {
    const apiRef = createRef<DataTableApi<Person>>();
    const { container } = render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        rowReordering
        apiRef={apiRef}
      />,
    );
    const [handle] = screen.getAllByRole("button", {
      name: ROWS_LABELS.moveRow,
    });
    if (handle === undefined) throw new Error("There is no drag handle.");
    const region = container.querySelector('[aria-live="polite"]');
    const pointer = {
      pointerId: 1,
      pointerType: "mouse",
      isPrimary: true,
      button: 0,
      clientX: 0,
    };
    fireEvent.pointerDown(handle, { ...pointer, buttons: 1, clientY: 0 });
    fireEvent.pointerMove(window, { ...pointer, buttons: 1, clientY: 30 });
    expect(apiRef.current?.getState().rowDrag?.id).toBe(1);

    fireEvent.pointerMove(window, { ...pointer, buttons: 0, clientY: 60 });

    expect(apiRef.current?.getState().rowDrag).toBeNull();
    expect(region?.textContent).toContain(ROWS_LABELS.rowMoveCanceled);
  });
});

/** Gives every element the same box, because jsdom has no layout and a drop needs one. */
function stubLayout() {
  const box = {
    x: 0,
    y: 0,
    width: 400,
    height: 400,
    top: 0,
    right: 400,
    bottom: 400,
    left: 0,
  };
  return vi
    .spyOn(Element.prototype, "getBoundingClientRect")
    .mockReturnValue({ ...box, toJSON: () => box });
}

/** Drags the second row over the upper half of the first one, with the main mouse button. */
function dragSecondRowUp() {
  const apiRef = createRef<DataTableApi<Person>>();
  const { container } = render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      rowReordering
      apiRef={apiRef}
    />,
  );
  const [, handle] = screen.getAllByRole("button", {
    name: ROWS_LABELS.moveRow,
  });
  if (handle === undefined) throw new Error("There is no second drag handle.");
  const region = container.querySelector('[aria-live="polite"]');
  const pointer = {
    pointerId: 1,
    pointerType: "mouse",
    isPrimary: true,
    button: 0,
    clientX: 0,
  };
  fireEvent.pointerDown(handle, { ...pointer, buttons: 1, clientY: 60 });
  fireEvent.pointerMove(window, { ...pointer, buttons: 1, clientY: 10 });
  return { apiRef, region, pointer };
}

describe("chord: a row drag whose main button lifts while another is held", () => {
  afterEach(() => {
    // Ends a gesture that a failed test leaves open, so it does not reach the next test.
    fireEvent.keyDown(window, { key: "Escape" });
    vi.restoreAllMocks();
  });

  it("drops the row at its new place", () => {
    stubLayout();
    const { apiRef, region, pointer } = dragSecondRowUp();
    expect(apiRef.current?.getState().rowDrag).toMatchObject({
      id: 2,
      targetId: 1,
    });
    const lift = { ...pointer, clientY: 10 };

    fireEvent.pointerMove(window, { ...lift, button: 1, buttons: 5 });
    fireEvent.pointerMove(window, { ...lift, button: 0, buttons: 4 });

    expect(apiRef.current?.getState().rowDrag).toBeNull();
    expect(apiRef.current?.getAllRowIds()).toEqual([2, 1]);
    expect(region?.textContent).not.toContain(ROWS_LABELS.rowMoveCanceled);
  });

  it("cancels the drag at a move without the main button and no changed button", () => {
    stubLayout();
    const { apiRef, region, pointer } = dragSecondRowUp();

    fireEvent.pointerMove(window, {
      ...pointer,
      button: -1,
      buttons: 4,
      clientY: 10,
    });

    expect(apiRef.current?.getState().rowDrag).toBeNull();
    expect(apiRef.current?.getAllRowIds()).toEqual([1, 2]);
    expect(region?.textContent).toContain(ROWS_LABELS.rowMoveCanceled);
  });
});

describe("Try again of the centred error", () => {
  it.each<{ name: string; second: ReturnType<DataSource<Person>["getRows"]> }>([
    {
      name: "the rows come",
      second: Promise.resolve({ rows: PEOPLE, rowCount: 2 }),
    },
    { name: "the rows still load", second: new Promise(() => {}) },
  ])("keeps the focus in the table while $name", async ({ second }) => {
    const user = userEvent.setup();
    const getRows = vi
      .fn<DataSource<Person>["getRows"]>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockReturnValue(second);
    const { container } = render(
      <DataTable label="People" columns={COLUMNS} dataSource={{ getRows }} />,
    );
    await screen.findByText(ROWS_LABELS.loadError);

    await user.click(screen.getByRole("button", { name: ROWS_LABELS.retry }));

    await vi.waitFor(() => {
      expect(screen.queryByText(ROWS_LABELS.loadError)).toBeNull();
      expect(container.contains(document.activeElement)).toBe(true);
    });
  });
});

describe("every column hidden and a search", () => {
  it.each([false, true])(
    "says that no column shows, with checkboxSelection %s",
    (checkboxSelection) => {
      render(
        <DataTable
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          checkboxSelection={checkboxSelection}
          columnVisibilityModel={{ name: false }}
          filterModel={{ items: [], quickFilterValues: ["zzz"] }}
        />,
      );

      // The live region repeats the text, so the query for the shown text skips it.
      const shown = { ignore: "[aria-live]" };
      expect(screen.getByText(ROWS_LABELS.noColumns, shown)).toBeDefined();
      expect(screen.queryByText(ROWS_LABELS.noResults)).toBeNull();
    },
  );
});

describe("valueless server filters empty state overlay", () => {
  const shown = { ignore: "[aria-live]" };

  it.each(["isEmpty", "isNotEmpty"] as const)(
    "displays the no results overlay for %s with no value when the server returns zero rows",
    (operator) => {
      render(
        <DataTable
          label="People"
          rows={[]}
          columns={COLUMNS}
          filterMode="server"
          filterModel={{ items: [{ field: "name", operator }] }}
        />,
      );

      expect(screen.getByText(ROWS_LABELS.noResults, shown)).toBeDefined();
      expect(screen.queryByText(ROWS_LABELS.noRows)).toBeNull();
    },
  );

  it("still displays no rows when a filter requiring a value has an empty value", () => {
    render(
      <DataTable
        label="People"
        rows={[]}
        columns={COLUMNS}
        filterMode="server"
        filterModel={{
          items: [{ field: "name", operator: "contains", value: "" }],
        }}
      />,
    );

    expect(screen.getByText(ROWS_LABELS.noRows, shown)).toBeDefined();
    expect(screen.queryByText(ROWS_LABELS.noResults)).toBeNull();
  });
});
