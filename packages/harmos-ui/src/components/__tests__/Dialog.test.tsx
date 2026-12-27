import { type ReactElement, type ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import AlertDialog from "../AlertDialog";
import Dialog, { DialogTitle } from "../Dialog";
import Drawer from "../Drawer";

afterEach(cleanup);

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

describe("Dialog backdrop", () => {
  it("is the only one for a single window", async () => {
    render(
      <Dialog defaultOpen classes={{ backdrop: "test-backdrop" }}>
        <DialogTitle>Only window</DialogTitle>
      </Dialog>,
    );
    await screen.findByRole("dialog");

    expect(document.querySelectorAll(".test-backdrop")).toHaveLength(1);
  });

  it.each(outerWindows)(
    "is there next to the one of the $outer it opens from",
    async ({ around }) => {
      render(
        around(
          <Dialog
            trigger={<button type="button">Open inner</button>}
            classes={{ backdrop: "inner-backdrop" }}
          >
            <DialogTitle>Inner window</DialogTitle>
          </Dialog>,
        ),
      );

      await userEvent
        .setup()
        .click(await screen.findByRole("button", { name: "Open inner" }));
      await screen.findByRole("dialog", { name: "Inner window" });

      expect(document.querySelectorAll(".outer-backdrop")).toHaveLength(1);
      expect(document.querySelectorAll(".inner-backdrop")).toHaveLength(1);
    },
  );
});
