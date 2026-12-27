import { type ReactElement, type ReactNode } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import AlertDialog, { type AlertDialogProps } from "../AlertDialog";
import Dialog, {
  DialogActions,
  DialogClose,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "../Dialog";
import Drawer from "../Drawer";

afterEach(cleanup);

function Example(props: Omit<AlertDialogProps, "children">) {
  return (
    <AlertDialog {...props}>
      <DialogTitle>Delete the project?</DialogTitle>
      <DialogContent>
        <DialogContentText>You cannot undo this.</DialogContentText>
      </DialogContent>
      <DialogActions>
        <DialogClose render={<button type="button" />}>Cancel</DialogClose>
      </DialogActions>
    </AlertDialog>
  );
}

const trigger = <button type="button">Delete</button>;

async function openByTrigger() {
  const user = userEvent.setup();
  const button = screen.getByRole("button", { name: "Delete" });
  await user.click(button);
  await screen.findByRole("alertdialog");
  return { user, button };
}

const closed = () =>
  waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

describe("AlertDialog", () => {
  it("shows nothing before the trigger is pressed", () => {
    render(<Example trigger={trigger} />);

    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("opens from the trigger with the title as name and the text as description", async () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();
    render(<Example trigger={trigger} onOpen={onOpen} onClose={onClose} />);

    await openByTrigger();

    expect(
      screen.getByRole("alertdialog", {
        name: "Delete the project?",
        description: "You cannot undo this.",
      }),
    ).toBeDefined();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith();
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each(["backdrop", "viewport"] as const)(
    "stays open on a press on the %s",
    async (slot) => {
      const onClose = vi.fn();
      render(
        <Example
          trigger={trigger}
          onClose={onClose}
          classes={{ [slot]: "test-target" }}
        />,
      );
      const { user } = await openByTrigger();
      const target = document.querySelector(".test-target");
      if (target == null) throw new Error(`No ${slot}`);

      await user.click(target);

      expect(screen.getByRole("alertdialog")).toBeDefined();
      expect(onClose).not.toHaveBeenCalled();
    },
  );

  it("closes on Escape and gives the focus back to the trigger", async () => {
    const onClose = vi.fn();
    render(<Example trigger={trigger} onClose={onClose} />);
    const { user, button } = await openByTrigger();

    await user.keyboard("{Escape}");

    await closed();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith();
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

  it("closes on a press on a DialogClose", async () => {
    const onClose = vi.fn();
    render(<Example trigger={trigger} onClose={onClose} />);
    const { user } = await openByTrigger();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await closed();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("starts open with defaultOpen and then closes by itself", async () => {
    render(<Example defaultOpen />);
    await screen.findByRole("alertdialog");

    await userEvent.setup().keyboard("{Escape}");

    await closed();
  });

  it("stays open while open is true and closes when the app sets false", async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Example open onClose={onClose} />);
    await screen.findByRole("alertdialog");

    await userEvent.setup().keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alertdialog")).toBeDefined();

    rerender(<Example open={false} onClose={onClose} />);

    await closed();
  });
});

const outerWindows: ReadonlyArray<{
  outer: string;
  around: (children: ReactNode) => ReactElement;
}> = [
  {
    outer: "Drawer",
    around: (children) => (
      <Drawer
        defaultOpen
        aria-label="Menu"
        classes={{ backdrop: "outer-backdrop" }}
      >
        {children}
      </Drawer>
    ),
  },
  {
    outer: "Dialog",
    around: (children) => (
      <Dialog defaultOpen classes={{ backdrop: "outer-backdrop" }}>
        <DialogTitle>Outer window</DialogTitle>
        {children}
      </Dialog>
    ),
  },
  {
    outer: "AlertDialog",
    around: (children) => (
      <AlertDialog defaultOpen classes={{ backdrop: "outer-backdrop" }}>
        <DialogTitle>Outer window</DialogTitle>
        {children}
      </AlertDialog>
    ),
  },
];

describe("AlertDialog backdrop", () => {
  it("is the only one for a single window", async () => {
    render(
      <AlertDialog defaultOpen classes={{ backdrop: "test-backdrop" }}>
        <DialogTitle>Only window</DialogTitle>
      </AlertDialog>,
    );
    await screen.findByRole("alertdialog");

    expect(document.querySelectorAll(".test-backdrop")).toHaveLength(1);
  });

  it.each(outerWindows)(
    "is there next to the one of the $outer it opens from",
    async ({ around }) => {
      render(
        around(
          <AlertDialog
            trigger={<button type="button">Open inner</button>}
            classes={{ backdrop: "inner-backdrop" }}
          >
            <DialogTitle>Inner window</DialogTitle>
          </AlertDialog>,
        ),
      );

      await userEvent
        .setup()
        .click(await screen.findByRole("button", { name: "Open inner" }));
      await screen.findByRole("alertdialog", { name: "Inner window" });

      expect(document.querySelectorAll(".outer-backdrop")).toHaveLength(1);
      expect(document.querySelectorAll(".inner-backdrop")).toHaveLength(1);
    },
  );
});
