import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";

/** The element that holds the pointer capture now. */
let captured: Element | null = null;

beforeEach(() => {
  Object.defineProperties(HTMLElement.prototype, {
    hasPointerCapture: {
      configurable: true,
      value(this: Element) {
        return captured === this;
      },
    },
    releasePointerCapture: {
      configurable: true,
      value(this: Element) {
        if (captured === this) captured = null;
      },
    },
  });
});

afterEach(() => {
  cleanup();
  captured = null;
  Reflect.deleteProperty(HTMLElement.prototype, "hasPointerCapture");
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture");
});

describe("tools-1: a finger on the square of the fill handle", () => {
  it("lets go of the pointer, so the cells below see the finger", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        label="People"
        rows={[
          { id: 1, name: "Ann" },
          { id: 2, name: "Ben" },
        ]}
        columns={[{ field: "name", editable: true }]}
        cellSelection
        cellSelectionFillHandle
      />,
    );
    await user.click(screen.getByText("Ann"));
    const handle = screen.getByLabelText(EDITING_LABELS.fillHandle);
    const square = handle.firstElementChild ?? handle;
    // A finger hits the square, unless the square takes no pointer. The browser then binds the
    // touch to the element that it hit.
    const hit = square.classList.contains("pointer-events-none")
      ? handle
      : square;
    captured = hit;

    fireEvent.pointerDown(hit, {
      pointerId: 7,
      pointerType: "touch",
      isPrimary: true,
      button: 0,
    });

    expect(captured).toBeNull();
  });
});
