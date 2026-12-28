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

import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";

afterEach(cleanup);

const ROWS = [
  { id: 1, name: "Ann" },
  { id: 2, name: "Ben" },
  { id: 3, name: "Cid" },
  { id: 4, name: "Dee" },
];

/** Shows four names. The cell of Ann is selected, so the fill handle stands in it. */
async function renderNames(props: Partial<DataTableProps> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi>();
  render(
    <DataTable
      label="People"
      rows={ROWS}
      columns={[{ field: "name", editable: true }]}
      apiRef={apiRef}
      cellSelection
      cellSelectionFillHandle
      {...props}
    />,
  );
  if (apiRef.current == null) throw new Error("The table gave no api.");
  const api = apiRef.current;
  const cell = (id: number) => {
    const element = api.getCellElement(id, "name");
    if (element == null) throw new Error(`There is no cell of row ${id}.`);
    return element;
  };
  const handle = () => screen.getByLabelText(EDITING_LABELS.fillHandle);
  const names = () => ROWS.map(({ id }) => api.getCellValue(id, "name"));
  const selectedIds = () => api.getSelectedCellsAsArray().map(({ id }) => id);
  const previewIds = () => [...(api.getState().fillPreview?.keys() ?? [])];
  await user.click(cell(1));
  return { api, user, cell, handle, names, selectedIds, previewIds };
}

const NAMES = ["Ann", "Ben", "Cid", "Dee"];

/** Waits for what a fill would still do on its own after the release. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe("a drag of the fill handle", () => {
  it("shows the cells first, and fills and selects them on the release", async () => {
    const { user, cell, handle, names, selectedIds, previewIds } =
      await renderNames();

    await user.pointer([
      { keys: "[MouseLeft>]", target: handle() },
      { target: cell(2) },
      { target: cell(3) },
    ]);

    expect(previewIds()).toEqual([2, 3]);
    expect(names()).toEqual(NAMES);
    expect(selectedIds()).toEqual([1]);

    await user.pointer({ keys: "[/MouseLeft]" });

    await waitFor(() => expect(names()).toEqual(["Ann", "Ann", "Ann", "Dee"]));
    expect(previewIds()).toEqual([]);
    expect(selectedIds()).toEqual([1, 2, 3]);
  });

  it("fills nothing if the pointer comes back to the selection", async () => {
    const { user, cell, handle, names, selectedIds, previewIds } =
      await renderNames();

    await user.pointer([
      { keys: "[MouseLeft>]", target: handle() },
      { target: cell(3) },
      { target: cell(1) },
    ]);
    expect(previewIds()).toEqual([]);
    await user.pointer({ keys: "[/MouseLeft]" });
    await settle();

    expect(names()).toEqual(NAMES);
    expect(selectedIds()).toEqual([1]);
  });

  it("fills nothing if the browser cancels the pointer", async () => {
    const { user, cell, handle, names, selectedIds, previewIds } =
      await renderNames();
    await user.pointer([
      { keys: "[MouseLeft>]", target: handle() },
      { target: cell(3) },
    ]);
    expect(previewIds()).toEqual([2, 3]);

    fireEvent.pointerCancel(document, { pointerId: 1 });
    await settle();

    expect(previewIds()).toEqual([]);
    expect(names()).toEqual(NAMES);
    expect(selectedIds()).toEqual([1]);
  });

  it("ends if the pointer comes back without a pressed button", async () => {
    const { user, cell, handle, names, previewIds } = await renderNames();
    await user.pointer([
      { keys: "[MouseLeft>]", target: handle() },
      { target: cell(2) },
    ]);
    expect(previewIds()).toEqual([2]);

    // A menu of the browser took the release.
    fireEvent.pointerEnter(cell(3), { buttons: 0, pointerId: 1 });
    expect(previewIds()).toEqual([]);
    fireEvent.pointerUp(document, { pointerId: 1 });
    await settle();

    expect(names()).toEqual(NAMES);
  });

  it("does not start with the right mouse button", async () => {
    const { user, cell, handle, names, previewIds } = await renderNames();

    await user.pointer([
      { keys: "[MouseRight>]", target: handle() },
      { target: cell(3) },
    ]);
    expect(previewIds()).toEqual([]);
    await user.pointer({ keys: "[/MouseRight]" });
    await settle();

    expect(names()).toEqual(NAMES);
  });

  it("changes no value and no selection if every reached cell is locked", async () => {
    const { user, cell, handle, names, selectedIds } = await renderNames({
      isCellEditable: ({ id }) => id === 1,
    });

    await user.pointer([
      { keys: "[MouseLeft>]", target: handle() },
      { target: cell(3) },
      { keys: "[/MouseLeft]" },
    ]);
    await settle();

    expect(names()).toEqual(NAMES);
    expect(selectedIds()).toEqual([1]);
  });
});

it("keeps the selected block after a click on the handle", async () => {
  const onRowClick = vi.fn();
  const { api, user, handle, selectedIds } = await renderNames({ onRowClick });
  act(() =>
    api.selectCellRange({ id: 1, field: "name" }, { id: 3, field: "name" }),
  );
  onRowClick.mockClear();

  await user.click(handle());

  expect(selectedIds()).toEqual([1, 2, 3]);
  expect(onRowClick).not.toHaveBeenCalled();
});
