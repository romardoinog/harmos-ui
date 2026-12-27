import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableColumn } from "../../../types/column";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = Array.from({ length: 15 }, (_, i) => ({
  id: i + 1,
  name: `Person ${i + 1}`,
}));

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];

afterEach(cleanup);

describe("outer button balance in toolbar and footer", () => {
  it("sets --edge-shift on the frame and applies matching offsets to toolbar buttons, closed search, page buttons and toolbar padding", () => {
    render(
      <DataTable
        label="People"
        rows={PEOPLE}
        columns={COLUMNS}
        showToolbar
        pageSizeOptions={[10, 25]}
      />,
    );

    const root = document.querySelector<HTMLElement>("[data-table-root]");
    const frame = root?.firstElementChild;
    expect(frame instanceof HTMLElement).toBe(true);
    if (!(frame instanceof HTMLElement)) return;

    expect(frame.classList.contains("[--edge-shift:--spacing(1.5)]")).toBe(
      true,
    );
    expect(
      frame.classList.contains("pointer-coarse:[--edge-shift:--spacing(3)]"),
    ).toBe(true);

    const toolbar = document.querySelector<HTMLElement>("[data-table-toolbar]");
    expect(toolbar?.classList.contains("py-3")).toBe(true);

    const toolbarGroup = document.querySelector<HTMLElement>(
      "[data-toolbar-group]",
    );
    expect(toolbarGroup?.classList.contains("-ms-(--edge-shift)")).toBe(true);

    const closedSearchBadge = screen.getByRole("button", {
      name: PANELS_LABELS.search,
    }).parentElement;
    expect(closedSearchBadge?.classList.contains("-me-(--edge-shift)")).toBe(
      true,
    );

    const pageButtonsGroup = screen.getByRole("button", {
      name: SHELL_LABELS.nextPage,
    }).parentElement;
    expect(pageButtonsGroup?.classList.contains("-me-(--edge-shift)")).toBe(
      true,
    );
  });
});
