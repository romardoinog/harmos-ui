import { useState } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Select, { type SelectOption, type SelectProps } from "./Select";

afterEach(cleanup);

type Fruit = "apple" | "pear";

const OPTIONS: ReadonlyArray<SelectOption<Fruit>> = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
];

type SingleOnOpenChange = NonNullable<SelectProps<Fruit>["onOpenChange"]>;
type MultipleOnOpenChange = NonNullable<
  SelectProps<Fruit, true>["onOpenChange"]
>;

interface ControlledSingleProps {
  onOpenChange: SingleOnOpenChange;
}

function ControlledSingleSelect({ onOpenChange }: ControlledSingleProps) {
  const [open, setOpen] = useState(false);
  const handleOpenChange: SingleOnOpenChange = (nextOpen, eventDetails) => {
    onOpenChange(nextOpen, eventDetails);
    setOpen(nextOpen);
  };
  return (
    <Select
      label="Fruit"
      options={OPTIONS}
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        handleOpenChange(nextOpen, eventDetails);
      }}
    />
  );
}

interface ControlledMultipleProps {
  onOpenChange: MultipleOnOpenChange;
}

function ControlledMultipleSelect({ onOpenChange }: ControlledMultipleProps) {
  const [open, setOpen] = useState(false);
  const handleOpenChange: MultipleOnOpenChange = (nextOpen, eventDetails) => {
    onOpenChange(nextOpen, eventDetails);
    setOpen(nextOpen);
  };
  return (
    <Select
      multiple
      label="Fruit"
      options={OPTIONS}
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        handleOpenChange(nextOpen, eventDetails);
      }}
    />
  );
}

// Type-level check that SelectProps exposes open, defaultOpen, and onOpenChange
// for both single and multiple selects.
const _singlePropsCheck: Pick<
  SelectProps<Fruit>,
  "open" | "defaultOpen" | "onOpenChange"
> = {
  open: false,
  defaultOpen: false,
  onOpenChange: (nextOpen, eventDetails) => {
    const _open: boolean = nextOpen;
    const _reason: string = eventDetails.reason;
    void _open;
    void _reason;
  },
};

const _multiplePropsCheck: Pick<
  SelectProps<Fruit, true>,
  "open" | "defaultOpen" | "onOpenChange"
> = {
  open: true,
  defaultOpen: true,
  onOpenChange: (nextOpen, eventDetails) => {
    const _open: boolean = nextOpen;
    const _reason: string = eventDetails.reason;
    void _open;
    void _reason;
  },
};

void _singlePropsCheck;
void _multiplePropsCheck;

const getTrigger = () => screen.getByRole("combobox", { name: "Fruit" });

const expectClosed = () =>
  waitFor(() => {
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(getTrigger().getAttribute("aria-expanded")).toBe("false");
  });

describe("Select with controlled open", () => {
  it.each([
    { mode: "single", Component: ControlledSingleSelect },
    { mode: "multiple", Component: ControlledMultipleSelect },
  ])(
    "opens on trigger click and closes on Escape ($mode)",
    async ({ Component }) => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn<SingleOnOpenChange>();
      render(<Component onOpenChange={onOpenChange} />);

      const trigger = getTrigger();
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(screen.queryByRole("option")).toBeNull();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");

      await user.click(trigger);

      expect(await screen.findByRole("listbox")).toBeDefined();
      expect(screen.getByRole("option", { name: "Apple" })).toBeDefined();
      expect(screen.getByRole("option", { name: "Pear" })).toBeDefined();
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(
        true,
        expect.objectContaining({ reason: "trigger-press" }),
      );

      await user.keyboard("{Escape}");

      await expectClosed();
      expect(onOpenChange).toHaveBeenCalledTimes(2);
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: "escape-key" }),
      );
    },
  );

  it("keeps the popup closed when open stays false after a trigger click", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn<SingleOnOpenChange>();
    render(
      <Select
        label="Fruit"
        options={OPTIONS}
        open={false}
        onOpenChange={onOpenChange}
      />,
    );

    const trigger = getTrigger();
    await user.click(trigger);

    await waitFor(() =>
      expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything()),
    );
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.queryByRole("option")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps the popup open when open stays true after Escape", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn<SingleOnOpenChange>();
    render(
      <Select
        label="Fruit"
        options={OPTIONS}
        open
        onOpenChange={onOpenChange}
      />,
    );

    expect(await screen.findByRole("listbox")).toBeDefined();
    expect(getTrigger().getAttribute("aria-expanded")).toBe("true");

    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything()),
    );
    expect(screen.getByRole("listbox")).toBeDefined();
    expect(screen.getByRole("option", { name: "Apple" })).toBeDefined();
    expect(screen.getByRole("option", { name: "Pear" })).toBeDefined();
    expect(getTrigger().getAttribute("aria-expanded")).toBe("true");
  });

  it("opens and closes when the controlled open prop changes externally", async () => {
    const { rerender } = render(
      <Select label="Fruit" options={OPTIONS} open={false} />,
    );

    expect(screen.queryByRole("listbox")).toBeNull();

    rerender(<Select label="Fruit" options={OPTIONS} open />);

    expect(await screen.findByRole("listbox")).toBeDefined();
    expect(screen.getByRole("option", { name: "Apple" })).toBeDefined();
    expect(getTrigger().getAttribute("aria-expanded")).toBe("true");

    rerender(<Select label="Fruit" options={OPTIONS} open={false} />);

    await expectClosed();
  });
});

describe("Select with defaultOpen", () => {
  it("starts open, closes on Escape, reopens on trigger click, and updates the value on selection", async () => {
    const user = userEvent.setup();
    render(<Select label="Fruit" options={OPTIONS} defaultOpen />);

    const trigger = getTrigger();
    expect(await screen.findByRole("listbox")).toBeDefined();
    expect(screen.getByRole("option", { name: "Apple" })).toBeDefined();
    expect(screen.getByRole("option", { name: "Pear" })).toBeDefined();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    await user.keyboard("{Escape}");

    await expectClosed();

    await user.click(trigger);

    expect(await screen.findByRole("listbox")).toBeDefined();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    await user.click(screen.getByRole("option", { name: "Pear" }));

    await expectClosed();
    expect(trigger.textContent).toContain("Pear");
  });

  it("calls onOpenChange while managing its own open state with defaultOpen", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn<SingleOnOpenChange>();
    render(
      <Select
        label="Fruit"
        options={OPTIONS}
        defaultOpen
        onOpenChange={onOpenChange}
      />,
    );

    expect(await screen.findByRole("listbox")).toBeDefined();

    await user.keyboard("{Escape}");

    await expectClosed();
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());

    await user.click(getTrigger());

    expect(await screen.findByRole("listbox")).toBeDefined();
    expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());
  });
});

describe("Select with objects as values", () => {
  it("gives each option its own React key", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    const fruits = [
      { value: { id: 1 }, label: "Apple" },
      { value: { id: 2 }, label: "Pear" },
    ];
    render(<Select label="Fruit" options={fruits} />);

    await userEvent.setup().click(getTrigger());

    expect(await screen.findAllByRole("option")).toHaveLength(2);
    const messages = logError.mock.calls.map((call) => call.join(" "));
    logError.mockRestore();
    expect(messages.filter((text) => text.includes("same key"))).toEqual([]);
  });
});

describe("Select spacing", () => {
  it.each([
    { size: "small", pad: "px-2.5", oldPad: "px-3", height: "min-h-8" },
    { size: "medium", pad: "px-3.5", oldPad: "px-4", height: "min-h-10" },
    { size: "large", pad: "px-4.5", oldPad: "px-5", height: "min-h-12" },
  ] as const)(
    "uses $pad and keeps $height on the $size box",
    ({ size, pad, oldPad, height }) => {
      render(<Select label="Fruit" options={OPTIONS} size={size} />);
      const tokens = [...getTrigger().classList];

      expect(tokens).toContain(pad);
      expect(tokens).not.toContain(oldPad);
      expect(tokens).toContain(height);
    },
  );
});
