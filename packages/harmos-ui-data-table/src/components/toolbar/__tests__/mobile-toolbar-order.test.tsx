import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable, ToolbarButton } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";

function setViewportWidth(width: number) {
  const viewport = screen.getByRole("grid").parentElement;
  if (viewport == null) throw new Error("no viewport");
  Object.defineProperty(viewport, "clientWidth", {
    configurable: true,
    get: () => width,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

afterEach(cleanup);

const ROWS = [{ id: 1, name: "Alice" }];
const COLUMNS = [{ field: "name", headerName: "Name" }];

// T3: toolbar order follows the measured width (< 672 vs >= 672) instead of matchMedia.
describe("mobile toolbar focus order", () => {
  it("puts closed Search before toolbarActions below 672 px and after toolbarActions from 672 px", async () => {
    const user = userEvent.setup();

    render(
      <DataTable
        label="People"
        rows={ROWS}
        columns={COLUMNS}
        layout="table"
        showToolbar
        toolbarActions={<ToolbarButton>Add item</ToolbarButton>}
      />,
    );

    setViewportWidth(500);

    const exportBtn = screen.getByRole("button", {
      name: PANELS_LABELS.export,
    });
    const searchBtn = screen.getByRole("button", {
      name: PANELS_LABELS.search,
    });
    const actionBtn = screen.getByRole("button", { name: "Add item" });

    // Below 672 px: Export -> Search -> Add item.
    exportBtn.focus();
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(searchBtn);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(actionBtn);

    // Reverse below 672 px: Add item -> Search -> Export.
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(searchBtn);
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(exportBtn);

    // Switch across breakpoint to wide (>= 672 px): Export -> Add item -> Search.
    setViewportWidth(800);

    exportBtn.focus();
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(actionBtn);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(searchBtn);

    // Reverse above 672 px: Search -> Add item -> Export.
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(actionBtn);
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(exportBtn);
  });
});
