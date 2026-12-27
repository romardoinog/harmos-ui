import { createRoot } from "react-dom/client";
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ClickAwayListener from "../ClickAwayListener";

// This case has its own file: React keeps the listeners of a root on `document` after the unmount.
describe("ClickAwayListener in a root on the document", () => {
  it.each([
    { target: "Inside", calls: 0 },
    { target: "Outside", calls: 1 },
  ])(
    "calls onClickAway $calls times for a press on '$target'",
    async ({ target, calls }) => {
      const onClickAway = vi.fn();
      const root = createRoot(document);
      await act(async () => {
        root.render(
          <html lang="en">
            <head />
            <body>
              <ClickAwayListener onClickAway={onClickAway}>
                <button type="button">Inside</button>
              </ClickAwayListener>
              <p>Outside</p>
            </body>
          </html>,
        );
      });

      try {
        await userEvent.setup().click(screen.getByText(target));

        expect(onClickAway).toHaveBeenCalledTimes(calls);
      } finally {
        await act(async () => root.unmount());
      }
    },
  );
});
