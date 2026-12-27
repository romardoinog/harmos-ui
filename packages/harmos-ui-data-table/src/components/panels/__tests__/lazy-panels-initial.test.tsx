import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";

// Vitest gives this file its own modules, so the panel code is not loaded when the test starts.

afterEach(cleanup);

/** Waits for what the table still does on its own after a panel appeared. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe("panel of `initialState` before its code has loaded", () => {
  it("appears and takes no focus", async () => {
    render(
      <DataTable
        label="People"
        rows={[{ id: 1, name: "Ada" }]}
        columns={[{ field: "name", headerName: "Name" }]}
        showToolbar
        initialState={{ openPanel: "columns" }}
      />,
    );

    const dialog = await screen.findByRole("dialog", { name: "Columns" });
    await settle();

    expect(dialog.contains(document.activeElement)).toBe(false);
  });
});
