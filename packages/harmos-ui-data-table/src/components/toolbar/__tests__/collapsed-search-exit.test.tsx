import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableColumn } from "../../../types/column";

type Person = { id: number; name: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];

afterEach(cleanup);

describe("collapsed search exit button", () => {
  it("closes an empty collapsed search and focuses the Search button, and clears a non-empty search while staying open", async () => {
    const user = userEvent.setup();
    render(
      <DataTable label="People" rows={PEOPLE} columns={COLUMNS} showToolbar />,
    );

    const searchRoot = () => {
      const element = document.querySelector<HTMLElement>(
        "[data-toolbar-search]",
      );
      if (element === null) throw new Error("no [data-toolbar-search]");
      return element;
    };

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.search }),
    );
    expect(searchRoot().getAttribute("data-toolbar-search")).toBe("open");

    const closeButton = screen.getByRole("button", {
      name: PANELS_LABELS.closeSearch,
    });
    expect(
      screen.queryByRole("button", { name: PANELS_LABELS.clearSearch }),
    ).toBeNull();

    await user.click(closeButton);

    expect(searchRoot().getAttribute("data-toolbar-search")).toBe("closed");
    const openButton = screen.getByRole("button", {
      name: PANELS_LABELS.search,
    });
    expect(document.activeElement).toBe(openButton);

    await user.click(openButton);
    const input = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    await user.type(input, "Bob");

    const clearButton = screen.getByRole("button", {
      name: PANELS_LABELS.clearSearch,
    });
    expect(
      screen.queryByRole("button", { name: PANELS_LABELS.closeSearch }),
    ).toBeNull();

    await user.click(clearButton);

    expect(input.value).toBe("");
    expect(searchRoot().getAttribute("data-toolbar-search")).toBe("open");
    expect(
      screen.getByRole("button", { name: PANELS_LABELS.closeSearch }),
    ).toBeDefined();
  });

  it.each([
    {
      panel: "ColumnsPanel",
      trigger: PANELS_LABELS.columns,
      dialogName: PANELS_LABELS.columns,
      searchName: PANELS_LABELS.searchColumns,
    },
    {
      panel: "PivotPanel",
      trigger: PANELS_LABELS.pivot,
      dialogName: PANELS_LABELS.pivot,
      searchName: PANELS_LABELS.searchFields,
    },
  ])(
    "renders no close or clear button on the empty search field in $panel",
    async ({ trigger, dialogName, searchName }) => {
      const user = userEvent.setup();
      render(
        <DataTable
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          showToolbar
        />,
      );

      await user.click(screen.getByRole("button", { name: trigger }));

      const dialog = await screen.findByRole("dialog", { name: dialogName });
      expect(
        within(dialog).getByRole("searchbox", { name: searchName }),
      ).toBeDefined();
      expect(
        within(dialog).queryByRole("button", {
          name: PANELS_LABELS.closeSearch,
        }),
      ).toBeNull();
      expect(
        within(dialog).queryByRole("button", {
          name: PANELS_LABELS.clearSearch,
        }),
      ).toBeNull();
    },
  );
});
