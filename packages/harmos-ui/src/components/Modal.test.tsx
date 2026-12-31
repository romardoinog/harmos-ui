import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Modal, { type ModalProps } from "./Modal";

afterEach(cleanup);

const modal = (props: Partial<ModalProps> = {}) => (
  <Modal open aria-label="Room photo" {...props}>
    <button type="button">Previous</button>
    <button type="button">Next</button>
  </Modal>
);

const button = (name: string) => screen.getByRole("button", { name });

/** Waits for the focus to move into the window. Base UI moves it one frame after the opening. */
const focusInside = () =>
  waitFor(() => expect(document.activeElement).toBe(button("Previous")));

/** The element over the page. It is the last one with this role, before the window itself. */
function getBackdrop() {
  const backdrop = screen.getAllByRole("presentation", { hidden: true }).at(-1);
  if (backdrop == null) throw new Error("The window has no backdrop.");
  return backdrop;
}

describe("Modal", () => {
  it("shows a dialog with the aria-label as its name, only while it is open", async () => {
    const { rerender } = render(modal({ open: false }));
    expect(screen.queryByRole("dialog")).toBeNull();

    rerender(modal());
    expect(
      await screen.findByRole("dialog", { name: "Room photo" }),
    ).toBeDefined();

    rerender(modal({ open: false }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.queryByText("Next")).toBeNull();
  });

  it("takes the focus and keeps it inside on Tab, in both directions", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Page button</button>
        {modal()}
      </>,
    );
    await focusInside();

    await user.tab();
    expect(document.activeElement).toBe(button("Next"));
    await user.tab();
    expect(document.activeElement).toBe(button("Previous"));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(button("Next"));
  });

  it("calls onClose on Escape and leaves the closing to the app", async () => {
    const onClose = vi.fn();
    render(modal({ onClose }));
    await focusInside();

    await userEvent.setup().keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith();
    expect(screen.getByRole("dialog")).toBeDefined();
  });

  it.each([{ hideBackdrop: false }, { hideBackdrop: true }])(
    "calls onClose on a press outside, with hideBackdrop $hideBackdrop",
    async ({ hideBackdrop }) => {
      const onClose = vi.fn();
      render(modal({ onClose, hideBackdrop }));
      await focusInside();

      await userEvent.setup().click(getBackdrop());

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith();
    },
  );

  it("does not call onClose on a press inside", async () => {
    const onClose = vi.fn();
    render(modal({ onClose }));
    await focusInside();

    await userEvent.setup().click(button("Next"));

    expect(onClose).not.toHaveBeenCalled();
  });
});
