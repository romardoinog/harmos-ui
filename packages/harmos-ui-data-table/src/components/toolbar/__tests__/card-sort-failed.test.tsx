import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableColumn } from "../../../types/column";

const MENU_PATH = "../../header/CardSortMenu";

/**
 * Lets the next load of the menu fail, like after a short loss of the network, and the one after it
 * work. The source imports a type from that module, which loads it with this file, so a hoisted
 * `vi.mock` would use up the failure before the test starts.
 */
function failNextLoad() {
  let isDown = true;
  vi.doMock(MENU_PATH, () => {
    if (isDown) {
      isDown = false;
      throw new Error("No network.");
    }
    return vi.importActual(MENU_PATH);
  });
}

interface Order {
  id: number;
  customer: string;
  total: number;
}

const ORDERS: ReadonlyArray<Order> = [
  { id: 1, customer: "Ann", total: 120 },
  { id: 2, customer: "Ben", total: 40 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
];

afterEach(() => {
  cleanup();
  vi.doUnmock(MENU_PATH);
  vi.restoreAllMocks();
});

describe("the sort button of cards whose menu does not load", () => {
  it("closes and says so, and the next press opens the menu", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const user = userEvent.setup();
    failNextLoad();
    render(
      <DataTable<Order>
        label="Orders"
        rows={ORDERS}
        columns={COLUMNS}
        layout="cards"
        showToolbar
      />,
    );
    const button = screen.getByRole("button", {
      name: HEADER_LABELS.sortRows,
    });
    const region = document.querySelector('[aria-live="polite"]');

    await user.click(button);

    await waitFor(() =>
      expect(region?.textContent).toBe(PANELS_LABELS.openFailed),
    );
    // The text is in the page at once. React draws the closed button in a later task.
    await waitFor(() =>
      expect(button.getAttribute("aria-expanded")).toBe("false"),
    );
    expect(screen.queryByRole("menu")).toBeNull();
    expect(log).toHaveBeenCalled();

    await user.click(button);

    expect(
      await screen.findByRole("menuitemradio", { name: "Total" }),
    ).toBeDefined();
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });
});
