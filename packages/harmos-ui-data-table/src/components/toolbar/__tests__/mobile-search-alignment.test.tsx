import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";

const PEOPLE = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];
const COLUMNS = [{ field: "name", headerName: "Name" }];

afterEach(cleanup);

describe("expanded mobile search alignment", () => {
  it("applies no negative end margin when open, keeps focus, supports clear, and shows the active dot when closed", async () => {
    render(
      <DataTable label="People" rows={PEOPLE} columns={COLUMNS} showToolbar />,
    );
    const user = userEvent.setup();

    // T4.4: edge offset now uses --edge-shift from the frame slot.
    const searchBtn = screen.getByRole("button", {
      name: PANELS_LABELS.search,
    });
    const closedBadge = searchBtn.parentElement;
    expect(closedBadge?.classList.contains("-me-(--edge-shift)")).toBe(true);

    await user.click(searchBtn);

    const wrapper = document.querySelector<HTMLElement>(
      '[data-toolbar-search="open"]',
    );
    expect(wrapper).not.toBeNull();
    expect(wrapper?.classList.contains("-me-(--edge-shift)")).toBe(false);
    const endMargins = Array.from(wrapper?.classList ?? []).filter((name) =>
      name.includes("-me-"),
    );
    expect(endMargins).toEqual([]);

    const input = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    expect(document.activeElement).toBe(input);

    await user.type(input, "Bob");
    await waitFor(() =>
      expect(screen.queryByRole("gridcell", { name: "Alice" })).toBeNull(),
    );

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.clearSearch }),
    );
    expect(input.value).toBe("");

    await user.type(input, "Alice");
    await user.click(screen.getByRole("columnheader", { name: /^Name/ }));

    expect(
      document.querySelector(
        '[data-toolbar-search="closed"] [data-search-active]',
      ),
    ).not.toBeNull();
  });
});
