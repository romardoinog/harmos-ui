import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { type DataTableProps } from "../../../types/props";

// The first test that opens a panel meets its code cold.

interface Person {
  id: number;
  name: string;
}

afterEach(cleanup);

function renderPeople(props: Partial<DataTableProps<Person>> = {}) {
  const user = userEvent.setup();
  render(
    <DataTable
      label="People"
      rows={[{ id: 1, name: "Ada" }]}
      columns={[{ field: "name", headerName: "Name" }]}
      showToolbar
      {...props}
    />,
  );
  return { user };
}

/** Waits for what the table still does on its own after a panel appeared. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe("panels whose code loads on demand", () => {
  it("shows the columns panel after a click and moves the focus into it", async () => {
    const { user } = renderPeople();

    await user.click(screen.getByRole("button", { name: "Columns" }));

    const dialog = await screen.findByRole("dialog", { name: "Columns" });
    await waitFor(() =>
      expect(dialog.contains(document.activeElement)).toBe(true),
    );
  });

  it("shows the filter panel after a click", async () => {
    const { user } = renderPeople();

    await user.click(screen.getByRole("button", { name: /^Filters/ }));

    expect(
      await screen.findByRole("dialog", { name: "Filters" }),
    ).toBeDefined();
  });

  it("takes no focus for a panel that is open from the start", async () => {
    renderPeople({ initialState: { openPanel: "columns" } });

    const dialog = await screen.findByRole("dialog", { name: "Columns" });
    await settle();

    expect(dialog.contains(document.activeElement)).toBe(false);
  });
});
