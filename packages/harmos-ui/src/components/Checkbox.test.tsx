import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Checkbox, { type CheckboxProps } from "./Checkbox";

afterEach(cleanup);

const getBox = () => screen.getByRole("checkbox", { name: "Wifi" });

const getState = () => getBox().getAttribute("aria-checked");

describe("Checkbox", () => {
  it("calls onChange with the event and the new state on each press", async () => {
    const onChange = vi.fn();
    render(<Checkbox aria-label="Wifi" onChange={onChange} />);
    const user = userEvent.setup();

    await user.click(getBox());
    await user.click(getBox());

    expect(onChange.mock.calls).toEqual([
      [expect.any(Event), true],
      [expect.any(Event), false],
    ]);
  });

  it("changes with the space key", async () => {
    render(<Checkbox aria-label="Wifi" />);
    const user = userEvent.setup();

    await user.tab();
    expect(document.activeElement).toBe(getBox());

    await user.keyboard(" ");
    expect(getState()).toBe("true");
  });

  it("keeps the state of the app after a press", async () => {
    const onChange = vi.fn();
    render(<Checkbox aria-label="Wifi" checked={false} onChange={onChange} />);

    await userEvent.setup().click(getBox());

    expect(onChange).toHaveBeenCalledWith(expect.any(Event), true);
    expect(getState()).toBe("false");
  });

  it("does not change while disabled", async () => {
    const onChange = vi.fn();
    render(<Checkbox aria-label="Wifi" disabled onChange={onChange} />);

    await userEvent.setup({ pointerEventsCheck: 0 }).click(getBox());

    expect(onChange).not.toHaveBeenCalled();
    expect(getState()).toBe("false");
  });
});

describe("Checkbox that is partly selected", () => {
  it.each([true, false])("is mixed with checked %s", (checked) => {
    render(<Checkbox aria-label="Wifi" indeterminate checked={checked} />);

    expect(getState()).toBe("mixed");
  });

  it("shows another mark than a ticked one", () => {
    const getMark = (props: CheckboxProps) => {
      const { container, unmount } = render(<Checkbox {...props} />);
      const mark = container.querySelector("path")?.getAttribute("d");
      unmount();
      if (mark == null) throw new Error("The checkbox shows no mark.");
      return mark;
    };

    expect(getMark({ indeterminate: true })).not.toBe(
      getMark({ checked: true }),
    );
  });
});
