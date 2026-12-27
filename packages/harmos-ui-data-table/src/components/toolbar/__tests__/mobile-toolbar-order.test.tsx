import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable, ToolbarButton } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";

type MediaListener = (event: MediaQueryListEvent) => void;

function stubBelowMd(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<MediaListener>();
  const mql = {
    get matches() {
      return matches;
    },
    media: "(width < 48rem)",
    onchange: null,
    addEventListener: (_type: string, listener: MediaListener) => {
      listeners.add(listener);
    },
    removeEventListener: (_type: string, listener: MediaListener) => {
      listeners.delete(listener);
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => true,
  } as unknown as MediaQueryList;

  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => {
    if (query === "(width < 48rem)") return mql;
    return {
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
    } as unknown as MediaQueryList;
  });

  return {
    setBelowMd(next: boolean) {
      matches = next;
      const event = {
        matches: next,
        media: "(width < 48rem)",
      } as MediaQueryListEvent;
      for (const listener of listeners) listener(event);
    },
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const ROWS = [{ id: 1, name: "Alice" }];
const COLUMNS = [{ field: "name", headerName: "Name" }];

describe("mobile toolbar focus order", () => {
  it("puts closed Search before toolbarActions below md and after toolbarActions above md", async () => {
    const media = stubBelowMd(true);
    const user = userEvent.setup();

    render(
      <DataTable
        label="People"
        rows={ROWS}
        columns={COLUMNS}
        showToolbar
        toolbarActions={<ToolbarButton>Add item</ToolbarButton>}
      />,
    );

    const exportBtn = screen.getByRole("button", {
      name: PANELS_LABELS.export,
    });
    const searchBtn = screen.getByRole("button", {
      name: PANELS_LABELS.search,
    });
    const actionBtn = screen.getByRole("button", { name: "Add item" });

    // Below md: Export -> Search -> Add item.
    exportBtn.focus();
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(searchBtn);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(actionBtn);

    // Reverse below md: Add item -> Search -> Export.
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(searchBtn);
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(exportBtn);

    // Switch across breakpoint to wide (>= md): Export -> Add item -> Search.
    act(() => media.setBelowMd(false));

    exportBtn.focus();
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(actionBtn);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(searchBtn);

    // Reverse above md: Search -> Add item -> Export.
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(actionBtn);
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(exportBtn);
  });
});
