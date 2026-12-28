import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import DirectionProvider from "./DirectionProvider";
import Drawer, { DrawerClose } from "./Drawer";

afterEach(cleanup);

/** Opens a drawer from its trigger. The classes only help to find the parts around the panel. */
const openFromTrigger = async () => {
  const user = userEvent.setup();
  const onOpen = vi.fn();
  const onClose = vi.fn();
  render(
    <Drawer
      aria-label="Menu"
      trigger={<button type="button">Open menu</button>}
      onOpen={onOpen}
      onClose={onClose}
      classes={{ backdrop: "test-backdrop", viewport: "test-viewport" }}
    >
      <p>Menu items</p>
      <DrawerClose render={<button type="button">Done</button>} />
    </Drawer>,
  );
  const trigger = screen.getByRole("button", { name: "Open menu" });
  await user.click(trigger);
  await screen.findByRole("dialog", { name: "Menu" });
  return { user, trigger, onOpen, onClose };
};

const expectClosed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

describe("Drawer", () => {
  it("opens from its trigger and calls onOpen once", async () => {
    const { onOpen, onClose } = await openFromTrigger();

    expect(screen.getByText("Menu items")).toBeDefined();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes on Escape and gives the focus back to its trigger", async () => {
    const { user, trigger, onOpen, onClose } = await openFromTrigger();

    await user.keyboard("{Escape}");

    await expectClosed();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it.each([
    // The viewport lies over the backdrop, so a press beside the panel lands on it.
    { part: "the space beside the panel", selector: ".test-viewport" },
    { part: "the backdrop", selector: ".test-backdrop" },
  ])("closes on a press on $part", async ({ selector }) => {
    const { user, onClose } = await openFromTrigger();
    const target = document.querySelector(selector);
    if (target == null) throw new Error(`${selector} is not on the page.`);

    await user.click(target);

    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stays open on a press inside, and closes on DrawerClose", async () => {
    const { user, onClose } = await openFromTrigger();

    await user.click(screen.getByText("Menu items"));
    expect(screen.getByRole("dialog", { name: "Menu" })).toBeDefined();
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Done" }));
    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not call onClose when the app closes it", async () => {
    const onClose = vi.fn();
    const view = (open: boolean) => (
      <Drawer aria-label="Menu" open={open} onClose={onClose}>
        Menu items
      </Drawer>
    );
    const { rerender } = render(view(true));
    await screen.findByRole("dialog", { name: "Menu" });

    rerender(view(false));

    await expectClosed();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("stays open on Escape until the app changes open", async () => {
    const onClose = vi.fn();
    render(
      <Drawer aria-label="Menu" open onClose={onClose}>
        Menu items
      </Drawer>,
    );
    await screen.findByRole("dialog", { name: "Menu" });

    await userEvent.setup().keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog", { name: "Menu" })).toBeDefined();
  });

  it("is a named part of the page and no window with variant permanent", () => {
    render(
      <Drawer
        aria-label="Menu"
        variant="permanent"
        trigger={<button type="button">Open menu</button>}
      >
        Menu items
      </Drawer>,
    );

    const aside = screen.getByRole("complementary", { name: "Menu" });
    expect(aside.textContent).toBe("Menu items");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Drawer swipe direction", () => {
  // jsdom has no layout for a real swipe, so this reads the direction that Base UI follows.
  it.each([
    { direction: "ltr", anchor: "left", swipe: "left" },
    { direction: "ltr", anchor: "right", swipe: "right" },
    { direction: "rtl", anchor: "left", swipe: "right" },
    { direction: "rtl", anchor: "right", swipe: "left" },
    { direction: "rtl", anchor: "top", swipe: "up" },
    { direction: "rtl", anchor: "bottom", swipe: "down" },
  ] as const)(
    "closes the $anchor drawer of a page in $direction with a swipe $swipe",
    async ({ direction, anchor, swipe }) => {
      render(
        <DirectionProvider direction={direction}>
          <Drawer aria-label="Menu" defaultOpen anchor={anchor}>
            Menu items
          </Drawer>
        </DirectionProvider>,
      );

      const panel = await screen.findByRole("dialog", { name: "Menu" });

      expect(panel.getAttribute("data-swipe-direction")).toBe(swipe);
    },
  );
});
