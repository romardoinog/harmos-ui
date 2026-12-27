import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";

// jsdom has no layout. The table measures itself only where a `ResizeObserver` exists, and it reads
// that once at import. Every width is 0 there, so the table counts as narrow.
vi.hoisted(() => {
  class SilentObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", SilentObserver);
});

const PEOPLE = [{ id: 1, name: "Alice" }];

const COLUMNS = [{ field: "name", headerName: "Name" }];

afterEach(cleanup);
afterAll(() => vi.unstubAllGlobals());

describe("panel dropdowns on a narrow table", () => {
  it.each([
    { panel: "columns", title: PANELS_LABELS.columns },
    { panel: "filters", title: PANELS_LABELS.filters },
    { panel: "pivot", title: PANELS_LABELS.pivot },
  ])(
    "shows the $panel panel as a dropdown and not as a drawer",
    async ({ title }) => {
      const user = userEvent.setup();
      render(
        <DataTable
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          showToolbar
        />,
      );

      await user.click(
        screen.getByRole("button", { name: new RegExp(`^${title}`) }),
      );

      const dialog = await screen.findByRole("dialog", { name: title });
      expect(document.querySelector("[data-swipe-direction]")).toBeNull();
      expect(
        within(dialog).queryByRole("button", { name: /^close/i }),
      ).toBeNull();
      const shownTitles = within(dialog)
        .queryAllByText(title)
        .filter((element) => !element.classList.contains("sr-only"));
      expect(shownTitles).toEqual([]);
    },
  );
});
