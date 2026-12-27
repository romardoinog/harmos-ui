import { useState } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import TransferList, { type TransferListProps } from "../TransferList";

afterEach(cleanup);

const options: TransferListProps["options"] = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
];

const withAppleDisabled: TransferListProps["options"] = [
  { value: "apple", label: "Apple", disabled: true },
  { value: "pear", label: "Pear" },
];

/** Keeps the value, as an app does, so that a move shows in the lists. */
function Controlled({
  initial,
  onChange,
  items = options,
}: {
  initial: ReadonlyArray<string>;
  onChange: TransferListProps["onChange"];
  items?: TransferListProps["options"];
}) {
  const [value, setValue] = useState(initial);
  return (
    <TransferList
      options={items}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

const itemIn = (list: string, item: string) =>
  within(screen.getByRole("group", { name: list })).queryByRole("checkbox", {
    name: item,
  });

const MOVES = [
  {
    button: "Add",
    initial: [],
    from: "Available",
    to: "Chosen",
    moved: ["apple"],
  },
  {
    button: "Remove",
    initial: ["apple", "pear"],
    from: "Chosen",
    to: "Available",
    moved: ["pear"],
  },
];

const DISABLED_SINGLE_MOVES = [
  { button: "Add", initial: [], from: "Available", to: "Chosen" },
  { button: "Remove", initial: ["apple"], from: "Chosen", to: "Available" },
];

const MIXED_DISABLED_MOVES = [
  {
    button: "Add",
    initial: [],
    from: "Available",
    to: "Chosen",
    moved: ["pear"],
  },
  {
    button: "Remove",
    initial: ["apple", "pear"],
    from: "Chosen",
    to: "Available",
    moved: ["apple"],
  },
];

const ONE_SIDE_DISABLED = [
  {
    initial: ["pear"],
    disabledButton: "Add",
    enabledButton: "Remove",
    disabledSide: "Available",
  },
  {
    initial: ["apple"],
    disabledButton: "Remove",
    enabledButton: "Add",
    disabledSide: "Chosen",
  },
];

describe("TransferList", () => {
  it.each(MOVES)(
    "keeps the focus on $button after a move, where a further press moves nothing",
    async ({ button, initial, from, to, moved }) => {
      const onChange = vi.fn();
      render(<Controlled initial={initial} onChange={onChange} />);
      const user = userEvent.setup();
      await user.click(screen.getByRole("checkbox", { name: "Apple" }));
      const mover = screen.getByRole("button", { name: button });

      mover.focus();
      await user.keyboard("{Enter}");

      expect(onChange.mock.calls).toEqual([[moved]]);
      expect(itemIn(to, "Apple")).not.toBeNull();
      expect(document.activeElement).toBe(mover);
      expect(mover.getAttribute("aria-disabled")).toBe("true");
      // A browser moves the focus to the body when the focused button gets `disabled`.
      expect(mover.hasAttribute("disabled")).toBe(false);

      await user.keyboard("{Enter}");
      await user.keyboard(" ");
      await user.click(mover);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(itemIn(to, "Apple")).not.toBeNull();
      expect(itemIn(from, "Apple")).toBeNull();
      expect(document.activeElement).toBe(mover);
    },
  );

  it("calls no onChange on a press of Add with nothing ticked", async () => {
    const onChange = vi.fn();
    render(<TransferList options={options} value={[]} onChange={onChange} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Add" }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it.each(DISABLED_SINGLE_MOVES)(
    "disables $button and ignores clicks when every ticked option on $from becomes disabled",
    async ({ button, initial, from, to }) => {
      const onChange = vi.fn();
      const { rerender } = render(
        <Controlled initial={initial} onChange={onChange} />,
      );
      const user = userEvent.setup();
      await user.click(screen.getByRole("checkbox", { name: "Apple" }));

      rerender(
        <Controlled
          initial={initial}
          onChange={onChange}
          items={withAppleDisabled}
        />,
      );

      const mover = screen.getByRole("button", { name: button });
      expect(mover.getAttribute("aria-disabled")).toBe("true");
      expect(mover.hasAttribute("disabled")).toBe(false);

      await user.click(mover);

      expect(onChange).not.toHaveBeenCalled();
      expect(itemIn(from, "Apple")).not.toBeNull();
      expect(itemIn(to, "Apple")).toBeNull();
    },
  );

  it.each(MIXED_DISABLED_MOVES)(
    "moves only enabled ticked options on $button and leaves disabled ones unticked in $from",
    async ({ button, initial, from, to, moved }) => {
      const onChange = vi.fn();
      const { rerender } = render(
        <Controlled initial={initial} onChange={onChange} />,
      );
      const user = userEvent.setup();
      await user.click(screen.getByRole("checkbox", { name: "Apple" }));
      await user.click(screen.getByRole("checkbox", { name: "Pear" }));

      rerender(
        <Controlled
          initial={initial}
          onChange={onChange}
          items={withAppleDisabled}
        />,
      );

      const mover = screen.getByRole("button", { name: button });
      expect(mover.getAttribute("aria-disabled")).not.toBe("true");

      await user.click(mover);

      expect(onChange.mock.calls).toEqual([[moved]]);
      expect(itemIn(to, "Pear")).not.toBeNull();
      expect(itemIn(from, "Pear")).toBeNull();
      const apple = itemIn(from, "Apple");
      expect(apple).not.toBeNull();
      expect(itemIn(to, "Apple")).toBeNull();
      expect(apple?.getAttribute("aria-checked")).toBe("false");
    },
  );

  it.each(ONE_SIDE_DISABLED)(
    "disables only $disabledButton when the ticked option on $disabledSide becomes disabled",
    async ({ initial, disabledButton, enabledButton }) => {
      const onChange = vi.fn();
      const { rerender } = render(
        <Controlled initial={initial} onChange={onChange} />,
      );
      const user = userEvent.setup();
      await user.click(screen.getByRole("checkbox", { name: "Apple" }));
      await user.click(screen.getByRole("checkbox", { name: "Pear" }));

      rerender(
        <Controlled
          initial={initial}
          onChange={onChange}
          items={withAppleDisabled}
        />,
      );

      expect(
        screen
          .getByRole("button", { name: disabledButton })
          .getAttribute("aria-disabled"),
      ).toBe("true");
      expect(
        screen
          .getByRole("button", { name: enabledButton })
          .getAttribute("aria-disabled"),
      ).not.toBe("true");
    },
  );
});
