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

describe("narrow embedded table search width", () => {
  it("clamps the default minimum width to 100% of the narrow container and supports entering and clearing a query", async () => {
    render(
      <div style={{ width: 160 }}>
        <DataTable label="People" rows={PEOPLE} columns={COLUMNS} showToolbar />
      </div>,
    );
    const user = userEvent.setup();

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.search }),
    );

    const wrapper = document.querySelector<HTMLElement>(
      '[data-toolbar-search="open"]',
    );
    expect(wrapper?.classList.contains("min-w-[min(--spacing(40),100%)]")).toBe(
      true,
    );
    expect(wrapper?.classList.contains("min-w-40")).toBe(false);
    expect(wrapper?.classList.contains("@2xl:max-w-72")).toBe(true);

    const input = screen.getByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.search,
    });
    await user.type(input, "Bob");
    await waitFor(() =>
      expect(screen.queryByRole("gridcell", { name: "Alice" })).toBeNull(),
    );

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.clearSearch }),
    );
    expect(input.value).toBe("");
    await waitFor(() =>
      expect(screen.queryByRole("gridcell", { name: "Alice" })).not.toBeNull(),
    );

    await user.type(input, "Alice");
    await user.keyboard("{Escape}");
    expect(input.value).toBe("");
  });
});
