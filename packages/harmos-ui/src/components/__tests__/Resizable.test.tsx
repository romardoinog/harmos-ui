import { type ComponentProps } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ResizableGroup, ResizableHandle, ResizablePanel } from "../../index";

// jsdom has no layout. Each panel measures 500px, so the group of two panels has 1000px, and a
// size that reaches the panels as pixels shows up as a wrong percent.
beforeEach(() => {
  for (const name of ["offsetWidth", "offsetHeight"]) {
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get: () => 500,
    });
  }
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLElement.prototype, "offsetWidth");
  Reflect.deleteProperty(HTMLElement.prototype, "offsetHeight");
  vi.unstubAllGlobals();
});

interface PanelsProps {
  group?: Partial<ComponentProps<typeof ResizableGroup>>;
  handle?: ComponentProps<typeof ResizableHandle>;
  panel?: Partial<ComponentProps<typeof ResizablePanel>>;
}

function Panels({ group, handle, panel }: PanelsProps) {
  return (
    <ResizableGroup {...group}>
      <ResizablePanel defaultSize={30} {...panel}>
        Files
      </ResizablePanel>
      <ResizableHandle {...handle} />
      <ResizablePanel>Editor</ResizablePanel>
    </ResizableGroup>
  );
}

const handle = () => screen.getByRole("separator", { name: "Resize" });
const size = () => Number(handle().getAttribute("aria-valuenow"));
const startsAt = (percent: number) =>
  waitFor(() => expect(size()).toBe(percent));

describe("Resizable", () => {
  it("shows the content of the panels", () => {
    render(<Panels />);

    expect(screen.getByText("Files")).toBeDefined();
    expect(screen.getByText("Editor")).toBeDefined();
  });

  it("reads defaultSize as a percent", async () => {
    render(<Panels />);

    await startsAt(30);
  });

  it("takes another name for the handle", () => {
    render(<Panels handle={{ "aria-label": "Resize the file list" }} />);

    expect(
      screen.getByRole("separator", { name: "Resize the file list" }),
    ).toBeDefined();
  });

  it("keeps the handle named when it has a grip", () => {
    render(<Panels handle={{ withGrip: true }} />);

    expect(handle()).toBeDefined();
  });

  it("moves the handle with the arrow keys once it has the focus", async () => {
    const user = userEvent.setup();
    render(<Panels />);
    await startsAt(30);

    await user.tab();
    expect(document.activeElement).toBe(handle());

    await user.keyboard("{ArrowRight}");
    const wider = size();
    expect(wider).toBeGreaterThan(30);

    await user.keyboard("{ArrowLeft}");
    expect(size()).toBeLessThan(wider);
  });

  it("moves with the up and down arrows in a vertical group", async () => {
    const user = userEvent.setup();
    render(<Panels group={{ orientation: "vertical" }} />);
    await startsAt(30);
    handle().focus();

    await user.keyboard("{ArrowRight}");
    expect(size()).toBe(30);

    await user.keyboard("{ArrowDown}");
    const taller = size();
    expect(taller).toBeGreaterThan(30);

    await user.keyboard("{ArrowUp}");
    expect(size()).toBeLessThan(taller);
  });

  it.each([
    { key: "{Home}", limit: 20 },
    { key: "{End}", limit: 70 },
  ])("stops at $limit percent with $key", async ({ key, limit }) => {
    const user = userEvent.setup();
    render(<Panels panel={{ minSize: 20, maxSize: 70 }} />);
    await startsAt(30);
    handle().focus();

    await user.keyboard(key);

    expect(size()).toBe(limit);
  });

  it.each([
    { collapsible: true, after: 0 },
    { collapsible: false, after: 30 },
  ])(
    "has $after percent after Enter, with collapsible $collapsible",
    async ({ collapsible, after }) => {
      const user = userEvent.setup();
      render(<Panels panel={{ minSize: 20, collapsible }} />);
      await startsAt(30);
      handle().focus();

      await user.keyboard("{Enter}");

      expect(size()).toBe(after);
    },
  );

  it("gives onChange the new layout", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Panels group={{ onChange }} />);
    await startsAt(30);
    handle().focus();

    await user.keyboard("{ArrowRight}");

    const layout: Record<string, number> = onChange.mock.lastCall?.[0] ?? {};
    expect(Object.values(layout)).toEqual([size(), 100 - size()]);
    expect(size()).toBeGreaterThan(30);
  });

  it("does not move a disabled handle", async () => {
    render(<Panels handle={{ disabled: true }} />);
    await startsAt(30);

    fireEvent.keyDown(handle(), { key: "ArrowRight" });
    fireEvent.keyDown(handle(), { key: "End" });

    expect(size()).toBe(30);
  });
});
