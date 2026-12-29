import { useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Autocomplete from "./Autocomplete";

afterEach(cleanup);

describe("Autocomplete", () => {
  it("names the combobox with aria-label", () => {
    render(<Autocomplete aria-label="City" options={[]} />);

    expect(screen.getByRole("combobox", { name: "City" })).toBeDefined();
  });
});

const cities = [
  { value: "manila", label: "Manila" },
  { value: "cebu", label: "Cebu" },
];

const cityField = (disabled: boolean) => (
  <Autocomplete aria-label="City" options={cities} disabled={disabled} />
);

async function openList() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Open" }));
  await screen.findByRole("listbox");
  return user;
}

const listClosed = () =>
  waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());

function CityFieldThatDisablesOnPick({ onPick }: { onPick: () => void }) {
  const [disabled, setDisabled] = useState(false);
  return (
    <Autocomplete
      multiple
      aria-label="City"
      options={cities}
      disabled={disabled}
      onChange={() => {
        onPick();
        setDisabled(true);
      }}
    />
  );
}

describe("Autocomplete that gets disabled while its list is open", () => {
  it("closes the list when the app sets disabled", async () => {
    const { rerender } = render(cityField(false));
    await openList();

    rerender(cityField(true));

    await listClosed();
  });

  it("stays closed when enabled again, until the person opens it again", async () => {
    const { rerender } = render(cityField(false));
    await openList();
    rerender(cityField(true));
    await listClosed();

    rerender(cityField(false));

    expect(screen.queryByRole("listbox")).toBeNull();

    await openList();

    expect(screen.getByRole("option", { name: "Manila" })).toBeDefined();
  });

  it("closes a multiple list when onChange disables it", async () => {
    const onPick = vi.fn();
    render(<CityFieldThatDisablesOnPick onPick={onPick} />);
    const user = await openList();

    await user.click(screen.getByRole("option", { name: "Manila" }));

    await listClosed();
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it("keeps a multiple list open after a pick while it stays enabled", async () => {
    const onChange = vi.fn();
    render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        onChange={onChange}
      />,
    );
    const user = await openList();

    await user.click(screen.getByRole("option", { name: "Manila" }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("listbox")).toBeDefined();
    expect(
      screen
        .getByRole("option", { name: "Manila" })
        .getAttribute("aria-selected"),
    ).toBe("true");
  });
});

const mousePress = (element: Element) => {
  fireEvent.mouseDown(element);
  fireEvent.mouseUp(element);
};

const nextFrame = () =>
  act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

describe("Autocomplete that gets disabled between the press and the opening", () => {
  it("opens one frame after a mouse press on Open while it stays enabled", async () => {
    render(cityField(false));

    mousePress(screen.getByRole("button", { name: "Open" }));

    expect(screen.queryByRole("listbox")).toBeNull();

    await nextFrame();

    expect(screen.queryByRole("listbox")).not.toBeNull();
  });

  it("stays closed", async () => {
    const { rerender } = render(cityField(false));
    mousePress(screen.getByRole("button", { name: "Open" }));

    rerender(cityField(true));
    await nextFrame();

    expect(screen.queryByRole("listbox")).toBeNull();
  });
});

describe("Autocomplete with a typed text", () => {
  const typeCebu = async (disableFilter: boolean) => {
    render(
      <Autocomplete
        aria-label="City"
        options={cities}
        disableFilter={disableFilter}
      />,
    );
    const input = screen.getByRole("combobox", { name: "City" });
    await userEvent.setup().type(input, "ceb");
    await screen.findByRole("option", { name: "Cebu" });
  };

  it("hides an option whose label lacks the text", async () => {
    await typeCebu(false);

    expect(screen.queryByRole("option", { name: "Manila" })).toBeNull();
  });

  it("keeps an option whose label lacks the text with disableFilter", async () => {
    await typeCebu(true);

    expect(screen.getByRole("option", { name: "Manila" })).toBeDefined();
  });
});

describe("Autocomplete with objects as values", () => {
  it("gives each option and each chip its own React key", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    const places = [
      { value: { id: 1 }, label: "Manila" },
      { value: { id: 2 }, label: "Cebu" },
    ];
    render(
      <Autocomplete
        multiple
        aria-label="City"
        options={places}
        defaultValue={places}
      />,
    );

    await openList();

    expect(screen.getAllByRole("option")).toHaveLength(2);
    const messages = logError.mock.calls.map((call) => call.join(" "));
    logError.mockRestore();
    expect(messages.filter((text) => text.includes("same key"))).toEqual([]);
  });
});

const getBox = () => screen.getByRole("group");

const classesOf = (element: Element) => [...element.classList];

describe("Autocomplete box size classes", () => {
  it.each([
    ["small", "px-2.5", "px-3", "min-h-8"],
    ["medium", "px-3.5", "px-4", "min-h-10"],
    ["large", "px-4.5", "px-5", "min-h-12"],
  ] as const)(
    "uses %s padding and height on the box",
    (size, expectedPx, oldPx, expectedMinH) => {
      render(<Autocomplete aria-label="City" options={cities} size={size} />);

      const classes = classesOf(getBox());
      expect(classes).toContain(expectedPx);
      expect(classes).not.toContain(oldPx);
      expect(classes).toContain(expectedMinH);
    },
  );
});

describe("Autocomplete box padding with tags", () => {
  const hasStartPadding = (classes: ReadonlyArray<string>) =>
    classes.includes("ps-(--tag-pad)");

  it("uses px-3.5 when multiple has no value", () => {
    render(<Autocomplete multiple aria-label="City" options={cities} />);

    const classes = classesOf(getBox());
    expect(classes).toContain("px-3.5");
    expect(hasStartPadding(classes)).toBe(false);
  });

  it("adds medium start padding and keeps px-3.5 after choosing one option, and drops start padding after removing it", async () => {
    render(<Autocomplete multiple aria-label="City" options={cities} />);
    const user = await openList();

    await user.click(screen.getByRole("option", { name: "Manila" }));

    const taggedClasses = classesOf(getBox());
    expect(hasStartPadding(taggedClasses)).toBe(true);
    expect(taggedClasses).toContain("px-3.5");
    expect(taggedClasses).not.toContain("px-1.5");

    await user.click(screen.getByRole("button", { name: "Clear Manila" }));

    const emptyClasses = classesOf(getBox());
    expect(emptyClasses).toContain("px-3.5");
    expect(hasStartPadding(emptyClasses)).toBe(false);
  });

  it("adds medium start padding and keeps px-3.5 on first render with defaultValue of two options", () => {
    render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        defaultValue={cities}
      />,
    );

    const classes = classesOf(getBox());
    expect(hasStartPadding(classes)).toBe(true);
    expect(classes).toContain("px-3.5");
    expect(classes).not.toContain("px-1.5");
  });

  it("drops start padding and keeps px-3.5 when controlled value goes from one option to empty", () => {
    const { rerender } = render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        value={cities.slice(0, 1)}
      />,
    );

    const taggedClasses = classesOf(getBox());
    expect(hasStartPadding(taggedClasses)).toBe(true);
    expect(taggedClasses).toContain("px-3.5");
    expect(taggedClasses).not.toContain("px-1.5");

    rerender(
      <Autocomplete multiple aria-label="City" options={cities} value={[]} />,
    );

    const emptyClasses = classesOf(getBox());
    expect(emptyClasses).toContain("px-3.5");
    expect(hasStartPadding(emptyClasses)).toBe(false);
  });

  it("drops start padding and keeps px-3.5 after a form reset to an empty defaultValue", async () => {
    render(
      <form>
        <Autocomplete
          multiple
          name="city"
          aria-label="City"
          options={cities}
          defaultValue={[]}
        />
        <button type="reset">Reset</button>
      </form>,
    );
    const user = await openList();

    await user.click(screen.getByRole("option", { name: "Manila" }));

    const taggedClasses = classesOf(getBox());
    expect(hasStartPadding(taggedClasses)).toBe(true);
    expect(taggedClasses).toContain("px-3.5");
    expect(taggedClasses).not.toContain("px-1.5");

    await user.keyboard("{Escape}");
    await listClosed();
    await user.click(screen.getByRole("button", { name: "Reset" }));

    const emptyClasses = classesOf(getBox());
    expect(emptyClasses).toContain("px-3.5");
    expect(hasStartPadding(emptyClasses)).toBe(false);
  });

  it("keeps px-3.5 when text is typed with no option chosen", async () => {
    render(<Autocomplete multiple aria-label="City" options={cities} />);
    const input = screen.getByRole("combobox", { name: "City" });

    await userEvent.setup().type(input, "ceb");

    const classes = classesOf(getBox());
    expect(classes).toContain("px-3.5");
    expect(hasStartPadding(classes)).toBe(false);
  });

  it("uses classes.box override px-6 instead of px-3.5 and start padding with one tag", () => {
    render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        defaultValue={cities.slice(0, 1)}
        classes={{ box: "px-6" }}
      />,
    );

    const classes = classesOf(getBox());
    expect(classes).toContain("px-6");
    expect(classes).not.toContain("px-3.5");
    expect(hasStartPadding(classes)).toBe(false);
  });

  it("keeps px-0 for standard variant with one tag", () => {
    render(
      <Autocomplete
        multiple
        variant="standard"
        aria-label="City"
        options={cities}
        defaultValue={cities.slice(0, 1)}
      />,
    );

    const classes = classesOf(getBox());
    expect(classes).toContain("px-0");
    expect(hasStartPadding(classes)).toBe(false);
  });

  it("uses px-3.5 for a single Autocomplete with a value", () => {
    render(
      <Autocomplete aria-label="City" options={cities} value={cities[0]} />,
    );

    const classes = classesOf(getBox());
    expect(classes).toContain("px-3.5");
    expect(hasStartPadding(classes)).toBe(false);
  });

  it("renders enabled Clear and Open buttons with one tag", () => {
    render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        defaultValue={cities.slice(0, 1)}
      />,
    );

    const clear = screen.getByRole("button", { name: "Clear" });
    const open = screen.getByRole("button", { name: "Open" });
    expect(clear).toHaveProperty("disabled", false);
    expect(open).toHaveProperty("disabled", false);
  });

  it("keeps the arrow margin of an empty field when multiple has tags", () => {
    render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        defaultValue={cities}
      />,
    );

    const classes = classesOf(screen.getByRole("button", { name: "Open" }));
    expect(classes).toContain("last:-me-0.5");
    expect(classes).toContain(
      "pointer-coarse:last:-me-[calc((2.25rem_-_var(--control-icon))/2)]",
    );
    expect(classes).not.toContain("pointer-coarse:last:-me-1.5");
  });

  it("keeps the end margin of the arrow button when multiple has no value", () => {
    render(<Autocomplete multiple aria-label="City" options={cities} />);

    const classes = classesOf(screen.getByRole("button", { name: "Open" }));
    expect(classes).toContain("last:-me-0.5");
    expect(classes).toContain(
      "pointer-coarse:last:-me-[calc((2.25rem_-_var(--control-icon))/2)]",
    );
    expect(classes).not.toContain("pointer-coarse:last:-me-1.5");
  });

  it("keeps the end margin of the arrow button for a single Autocomplete with a value", () => {
    render(
      <Autocomplete aria-label="City" options={cities} value={cities[0]} />,
    );

    const classes = classesOf(screen.getByRole("button", { name: "Open" }));
    expect(classes).toContain("last:-me-0.5");
    expect(classes).toContain(
      "pointer-coarse:last:-me-[calc((2.25rem_-_var(--control-icon))/2)]",
    );
    expect(classes).not.toContain("pointer-coarse:last:-me-1.5");
  });

  it.each([
    [
      "small",
      "[--tag-pad:calc(0.375rem_-_var(--default-border-width))]",
      "px-2.5",
    ],
    [
      "medium",
      "[--tag-pad:calc(0.5rem_-_var(--default-border-width))]",
      "px-3.5",
    ],
    [
      "large",
      "[--tag-pad:calc(0.625rem_-_var(--default-border-width))]",
      "px-4.5",
    ],
  ] as const)(
    "uses %s start padding and keeps its side padding when multiple has tags",
    (size, expectedTagPad, expectedPx) => {
      render(
        <Autocomplete
          multiple
          aria-label="City"
          options={cities}
          defaultValue={cities}
          size={size}
        />,
      );

      const classes = classesOf(getBox());
      expect(hasStartPadding(classes)).toBe(true);
      expect(classes).toContain(expectedTagPad);
      expect(classes).toContain("py-(--tag-pad)");
      expect(classes).toContain(expectedPx);
      expect(classes).not.toContain("px-1.5");
      expect(classes.some((name) => name.startsWith("ps-[calc("))).toBe(false);
    },
  );

  it("keeps the arrow margin of small and large sizes when multiple has tags", () => {
    const { unmount } = render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        defaultValue={cities}
        size="small"
      />,
    );

    const smallClasses = classesOf(
      screen.getByRole("button", { name: "Open" }),
    );
    expect(smallClasses).toContain("last:-me-0.5");
    expect(smallClasses).toContain(
      "pointer-coarse:last:-me-[calc((2.25rem_-_var(--control-icon))/2)]",
    );
    expect(smallClasses).not.toContain("last:-me-1");
    expect(smallClasses).not.toContain("pointer-coarse:last:-me-2.5");
    expect(smallClasses).not.toContain("pointer-coarse:last:-me-2");

    unmount();

    render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        defaultValue={cities}
        size="large"
      />,
    );

    const largeClasses = classesOf(
      screen.getByRole("button", { name: "Open" }),
    );
    expect(largeClasses).toContain("last:-me-0.5");
    expect(largeClasses).toContain(
      "pointer-coarse:last:-me-[calc((2.25rem_-_var(--control-icon))/2)]",
    );
    expect(largeClasses).not.toContain("last:-me-1");
    expect(largeClasses).not.toContain("pointer-coarse:last:-me-2.5");
    expect(largeClasses).not.toContain("pointer-coarse:last:-me-2");
  });

  it("adds no ps-(--tag-pad) when multiple has no value at size medium", () => {
    render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        size="medium"
      />,
    );

    expect(hasStartPadding(classesOf(getBox()))).toBe(false);
  });

  it("keeps px-0 and adds no ps-(--tag-pad) for standard variant with tags", () => {
    render(
      <Autocomplete
        multiple
        variant="standard"
        aria-label="City"
        options={cities}
        defaultValue={cities}
      />,
    );

    const classes = classesOf(getBox());
    expect(classes).toContain("px-0");
    expect(hasStartPadding(classes)).toBe(false);
  });

  it("adds no ps-(--tag-pad) for a single Autocomplete with a chosen value", () => {
    render(
      <Autocomplete aria-label="City" options={cities} value={cities[0]} />,
    );

    expect(hasStartPadding(classesOf(getBox()))).toBe(false);
  });
});

describe("Autocomplete chip room", () => {
  it.each([
    [
      "small",
      "[--tag-pad:calc(0.375rem_-_var(--default-border-width))]",
      "pointer-coarse:py-[calc(0.25rem-var(--default-border-width))]",
    ],
    [
      "medium",
      "[--tag-pad:calc(0.5rem_-_var(--default-border-width))]",
      "pointer-coarse:py-[calc(0.375rem-var(--default-border-width))]",
    ],
    ["large", "[--tag-pad:calc(0.625rem_-_var(--default-border-width))]", null],
  ] as const)(
    "sets %s tag padding and vertical padding on an empty multiple box",
    (size, expectedTagPad, expectedCoarsePy) => {
      render(
        <Autocomplete
          multiple
          aria-label="City"
          options={cities}
          size={size}
        />,
      );

      const classes = classesOf(getBox());
      expect(classes).toContain(expectedTagPad);
      expect(classes).toContain("py-(--tag-pad)");
      expect(classes).not.toContain("ps-(--tag-pad)");
      if (expectedCoarsePy !== null) {
        expect(classes).toContain(expectedCoarsePy);
      } else {
        expect(
          classes.some((name) => name.startsWith("pointer-coarse:py-")),
        ).toBe(false);
      }
    },
  );

  it.each([
    [
      "small",
      [
        "h-5",
        "[&>button]:size-4",
        "pointer-coarse:h-6",
        "pointer-coarse:[&>button]:size-5",
      ],
      ["h-6", "h-7"],
    ],
    ["medium", ["h-6", "pointer-coarse:h-7"], ["h-7"]],
    ["large", ["h-7"], []],
  ] as const)(
    "sets %s chip height and cross size classes",
    (size, expected, unexpected) => {
      render(
        <Autocomplete
          multiple
          aria-label="City"
          options={cities}
          defaultValue={cities.slice(0, 1)}
          size={size}
        />,
      );

      const chip = screen.getByRole("button", {
        name: "Clear Manila",
      }).parentElement;
      const classes = [...(chip?.classList ?? [])];
      for (const name of expected) {
        expect(classes).toContain(name);
      }
      for (const name of unexpected) {
        expect(classes).not.toContain(name);
      }
    },
  );

  it("adds no vertical margin to Clear and Open for small multiple", () => {
    render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        defaultValue={cities.slice(0, 1)}
        size="small"
      />,
    );

    for (const name of ["Open", "Clear"] as const) {
      const classes = classesOf(screen.getByRole("button", { name }));
      expect(classes).not.toContain("-my-0.5");
      expect(classes).not.toContain("pointer-coarse:my-0");
    }
  });

  it.each(["medium", "large"] as const)(
    "omits -my-0.5 on Clear and Open for %s multiple",
    (size) => {
      render(
        <Autocomplete
          multiple
          aria-label="City"
          options={cities}
          defaultValue={cities.slice(0, 1)}
          size={size}
        />,
      );

      for (const name of ["Open", "Clear"] as const) {
        const classes = classesOf(screen.getByRole("button", { name }));
        expect(classes).not.toContain("-my-0.5");
      }
    },
  );

  it("omits -my-0.5 on Clear and Open for a single small Autocomplete", () => {
    render(
      <Autocomplete
        aria-label="City"
        options={cities}
        value={cities[0]}
        size="small"
      />,
    );

    for (const name of ["Open", "Clear"] as const) {
      const classes = classesOf(screen.getByRole("button", { name }));
      expect(classes).not.toContain("-my-0.5");
    }
  });

  it.each([
    ["small", ["py-0", "pointer-coarse:py-0.5"]],
    ["medium", ["py-0.5"]],
    ["large", ["py-0.5"]],
  ] as const)(
    "sets %s input vertical padding for multiple",
    (size, expected) => {
      render(
        <Autocomplete
          multiple
          aria-label="City"
          options={cities}
          size={size}
        />,
      );

      const classes = classesOf(screen.getByRole("combobox", { name: "City" }));
      for (const name of expected) {
        expect(classes).toContain(name);
      }
    },
  );

  it("keeps single medium input vertical padding without py-0.5", () => {
    render(<Autocomplete aria-label="City" options={cities} size="medium" />);

    const classes = classesOf(screen.getByRole("combobox", { name: "City" }));
    expect(classes).toContain(
      "py-[calc(0.5625rem-var(--default-border-width))]",
    );
    expect(classes).not.toContain("py-0.5");
  });
});

describe("Autocomplete clear and arrow buttons", () => {
  it.each([
    ["small", "[button+&]:-ms-1", "[button+&]:-ms-1.5"],
    ["medium", "[button+&]:-ms-1.5", "[button+&]:-ms-1"],
    ["large", "[button+&]:-ms-1.5", "[button+&]:-ms-1"],
  ] as const)(
    "sets tight size, margin, and %s spacing on Clear and Open for single",
    (size, expectedGap, otherGap) => {
      render(
        <Autocomplete
          aria-label="City"
          options={cities}
          value={cities[0]}
          size={size}
        />,
      );

      for (const name of ["Clear", "Open"] as const) {
        const classes = classesOf(screen.getByRole("button", { name }));
        expect(classes).toContain("size-[calc(var(--control-icon)+0.25rem)]");
        expect(classes).toContain("pointer-coarse:size-9");
        expect(classes).toContain("last:-me-0.5");
        expect(classes).toContain(
          "pointer-coarse:last:-me-[calc((2.25rem_-_var(--control-icon))/2)]",
        );
        expect(classes).not.toContain("size-6");
        expect(classes).toContain(expectedGap);
        expect(classes).not.toContain(otherGap);
      }
    },
  );

  it.each([
    ["small", "[button+&]:-ms-1", "[button+&]:-ms-1.5"],
    ["medium", "[button+&]:-ms-1.5", "[button+&]:-ms-1"],
    ["large", "[button+&]:-ms-1.5", "[button+&]:-ms-1"],
  ] as const)(
    "sets tight size, margin, and %s spacing on Clear and Open for multiple",
    (size, expectedGap, otherGap) => {
      render(
        <Autocomplete
          multiple
          aria-label="City"
          options={cities}
          defaultValue={cities.slice(0, 1)}
          size={size}
        />,
      );

      for (const name of ["Clear", "Open"] as const) {
        const classes = classesOf(screen.getByRole("button", { name }));
        expect(classes).toContain("size-[calc(var(--control-icon)+0.25rem)]");
        expect(classes).toContain("pointer-coarse:size-9");
        expect(classes).toContain("last:-me-0.5");
        expect(classes).toContain(
          "pointer-coarse:last:-me-[calc((2.25rem_-_var(--control-icon))/2)]",
        );
        expect(classes).not.toContain("size-6");
        expect(classes).toContain(expectedGap);
        expect(classes).not.toContain(otherGap);
      }
    },
  );

  it("resets the end margin of Clear and Open for standard variant", () => {
    render(
      <Autocomplete
        variant="standard"
        aria-label="City"
        options={cities}
        value={cities[0]}
      />,
    );

    for (const name of ["Clear", "Open"] as const) {
      const classes = classesOf(screen.getByRole("button", { name }));
      expect(classes).toContain("last:me-0");
      expect(classes).toContain("pointer-coarse:last:me-0");
      expect(classes).not.toContain("last:-me-0.5");
      expect(classes).not.toContain(
        "pointer-coarse:last:-me-[calc((2.25rem_-_var(--control-icon))/2)]",
      );
    }
  });

  it("uses classes.action override size-8 on Clear and Open", () => {
    render(
      <Autocomplete
        aria-label="City"
        options={cities}
        value={cities[0]}
        classes={{ action: "size-8" }}
      />,
    );

    for (const name of ["Clear", "Open"] as const) {
      const classes = classesOf(screen.getByRole("button", { name }));
      expect(classes).toContain("size-8");
      expect(classes).not.toContain("size-[calc(var(--control-icon)+0.25rem)]");
    }
  });
});
