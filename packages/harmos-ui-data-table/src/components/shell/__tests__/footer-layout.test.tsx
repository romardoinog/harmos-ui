import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableColumn } from "../../../types/column";

type Person = { id: number; name: string };

const MANY: ReadonlyArray<Person> = Array.from({ length: 15 }, (_, index) => ({
  id: index + 1,
  name: `Person ${index + 1}`,
}));

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];

afterEach(cleanup);

describe("single-line footer layout", () => {
  it("gives the footer slot py-1.5 and the footer content min-h-10", () => {
    render(<DataTable label="People" rows={MANY} columns={COLUMNS} />);

    const footer = document.querySelector<HTMLElement>("[data-table-footer]");
    expect(footer).not.toBeNull();
    if (footer === null) return;

    expect(footer.classList.contains("py-1.5")).toBe(true);

    const content = footer.firstElementChild;
    expect(content instanceof HTMLElement).toBe(true);
    if (!(content instanceof HTMLElement)) return;

    expect(content.classList.contains("min-h-10")).toBe(true);
    expect(content.classList.contains("pointer-coarse:min-h-11")).toBe(true);
    expect(content.classList.contains("@max-[30rem]:gap-x-2")).toBe(true);
  });

  it("keeps the page-size select flexible without w-24 and groups it with the arrows in a flex-nowrap row", () => {
    render(
      <DataTable
        label="People"
        rows={MANY}
        columns={COLUMNS}
        pageSizeOptions={[10, 25, 50]}
      />,
    );

    const select = screen.getByRole("combobox", {
      name: SHELL_LABELS.rowsPerPage,
    });
    const selectRoot = select.closest(".w-auto");
    expect(selectRoot).not.toBeNull();
    if (selectRoot === null) return;

    expect(selectRoot.classList.contains("max-w-30")).toBe(true);
    expect(selectRoot.classList.contains("min-w-18")).toBe(true);
    expect(selectRoot.classList.contains("w-24")).toBe(false);

    const label = screen.getByText(SHELL_LABELS.rowsPerPage);
    expect(label.classList.contains("hidden")).toBe(true);
    expect(label.classList.contains("@[30rem]:inline")).toBe(true);

    const nextButton = screen.getByRole("button", {
      name: SHELL_LABELS.nextPage,
    });
    const controlsGroup = selectRoot.parentElement?.parentElement;
    expect(controlsGroup).not.toBeNull();
    if (controlsGroup == null) return;

    expect(controlsGroup.classList.contains("flex-nowrap")).toBe(true);
    expect(controlsGroup.contains(nextButton)).toBe(true);
  });
});
