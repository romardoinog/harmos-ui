import { type ComponentProps, type ReactNode, useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import createTheme, { type ThemeOptions } from "../theme/createTheme";
import ThemeProvider from "../theme/ThemeProvider";
import Button from "./Button";

declare module "./Button" {
  interface ButtonVariantOverrides {
    dashed: true;
  }
}

type ButtonTheme = NonNullable<
  NonNullable<ThemeOptions["components"]>["Button"]
>;

afterEach(cleanup);

const renderThemed = (entry: ButtonTheme, ui: ReactNode) =>
  render(
    <ThemeProvider theme={createTheme({ components: { Button: entry } })}>
      {ui}
    </ThemeProvider>,
  );

const classesOf = (name = "Save") => [
  ...screen.getByRole("button", { name }).classList,
];

const isDisabled = (element: HTMLElement) =>
  element.hasAttribute("disabled") ||
  element.getAttribute("aria-disabled") === "true";

describe("Button", () => {
  it("is a primary button of type button without a provider", () => {
    render(<Button>Save</Button>);

    const button = screen.getByRole("button", { name: "Save" });
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
    expect(classesOf()).toContain("tone-primary");
    expect(classesOf()).not.toContain("w-full");
  });

  it.each([
    "secondary",
    "success",
    "warning",
    "error",
    "info",
    "inherit",
  ] as const)("sets the tone class for the colour %s", (color) => {
    render(<Button color={color}>Save</Button>);

    expect(classesOf()).toContain(`tone-${color}`);
    expect(classesOf()).not.toContain("tone-primary");
  });

  it("takes the full width with fullWidth", () => {
    render(<Button fullWidth>Save</Button>);

    expect(classesOf()).toContain("w-full");
  });

  it("is a link with href", () => {
    render(<Button href="/docs">Docs</Button>);

    const link = screen.getByRole("link", { name: "Docs" });
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/docs");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("runs onClick on a click", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    await userEvent.setup().click(screen.getByRole("button", { name: "Save" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it.each(["disabled", "loading"] as const)(
    "is disabled and ignores clicks while %s",
    async (state) => {
      const onClick = vi.fn();
      render(
        <Button {...{ [state]: true }} onClick={onClick}>
          Save
        </Button>,
      );
      const button = screen.getByRole("button", { name: "Save" });

      await userEvent.setup().click(button);

      expect(isDisabled(button)).toBe(true);
      expect(onClick).not.toHaveBeenCalled();
    },
  );

  it("is busy while loading and keeps its accessible name", () => {
    render(<Button loading>Save</Button>);

    const button = screen.getByRole("button", { name: "Save" });
    expect(button.getAttribute("aria-busy")).toBe("true");
  });

  it("renders startIcon before the text and endIcon after it", () => {
    render(
      <Button startIcon={<span>[start]</span>} endIcon={<span>[end]</span>}>
        Save
      </Button>,
    );

    expect(screen.getByRole("button").textContent).toBe("[start]Save[end]");
  });

  it("styles the icon slots from the theme, then from the classes prop", () => {
    renderThemed(
      { classes: { startIcon: "mr-4 italic", endIcon: "ml-4" } },
      <Button
        startIcon={<span>[start]</span>}
        endIcon={<span>[end]</span>}
        classes={{ startIcon: "mr-1", endIcon: "underline" }}
        className="rounded-sm"
      >
        Save
      </Button>,
    );
    const button = screen.getByRole("button");

    const start = screen.getByText("[start]").closest(".mr-1");
    const end = screen.getByText("[end]").closest(".ml-4");

    expect(start).not.toBeNull();
    expect(start).not.toBe(button);
    expect(start?.classList.contains("italic")).toBe(true);
    expect(start?.classList.contains("mr-4")).toBe(false);
    expect(start?.classList.contains("rounded-sm")).toBe(false);
    expect(end).not.toBeNull();
    expect(end).not.toBe(button);
    expect(end?.classList.contains("underline")).toBe(true);
    expect(end?.classList.contains("rounded-sm")).toBe(false);
  });
});

interface SaveFormProps {
  onSubmit: () => void;
  onClick?: () => void;
}

/** A form that saves for as long as the test runs, so its button stays in `loading`. */
function SaveForm({ onSubmit, onClick }: SaveFormProps) {
  const [isSaving, setSaving] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
        setSaving(true);
      }}
    >
      <input aria-label="Name" />
      <Button type="submit" loading={isSaving} onClick={onClick}>
        Save
      </Button>
    </form>
  );
}

type User = ReturnType<typeof userEvent.setup>;

describe("Button that starts to load", () => {
  it("keeps the focus after the click that sets loading", async () => {
    render(<SaveForm onSubmit={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Save" });

    await userEvent.setup().click(button);

    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(document.activeElement).toBe(button);
    // jsdom leaves the focus on a native disabled button, and a browser takes it away.
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.getAttribute("aria-disabled")).toBe("true");
  });

  it.each([
    {
      input: "a click on it",
      press: (user: User) => user.click(screen.getByRole("button")),
    },
    {
      input: "Enter on it",
      press: (user: User) => user.keyboard("{Enter}"),
    },
    {
      input: "Enter in a field of the form",
      press: (user: User) => user.type(screen.getByRole("textbox"), "{Enter}"),
    },
  ])("does not send the form again on $input", async ({ press }) => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onClick = vi.fn();
    render(<SaveForm onSubmit={onSubmit} onClick={onClick} />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);

    await press(user);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("has the native disabled attribute with disabled and without loading", () => {
    render(<Button disabled>Save</Button>);

    const button = screen.getByRole("button", { name: "Save" });
    expect(button.hasAttribute("disabled")).toBe(true);
  });
});

describe("Button theme", () => {
  it("applies defaultProps when the prop is absent or undefined", () => {
    renderThemed(
      { defaultProps: { color: "error" } },
      <>
        <Button>Absent</Button>
        <Button color={undefined}>Undefined</Button>
        <Button color="info">Passed</Button>
      </>,
    );

    expect(classesOf("Absent")).toContain("tone-error");
    expect(classesOf("Undefined")).toContain("tone-error");
    expect(classesOf("Passed")).toContain("tone-info");
    expect(classesOf("Passed")).not.toContain("tone-error");
  });

  const layers: ReadonlyArray<{
    title: string;
    theme: ButtonTheme;
    props: ComponentProps<typeof Button>;
    wins: string;
    loses: string;
  }> = [
    {
      title: "theme classes over own classes",
      theme: { classes: { root: "w-auto" } },
      props: { fullWidth: true },
      wins: "w-auto",
      loses: "w-full",
    },
    {
      title: "theme variants over theme classes",
      theme: {
        classes: { root: "rounded-none" },
        variants: [
          { props: { variant: "text" }, classes: { root: "rounded-full" } },
        ],
      },
      props: {},
      wins: "rounded-full",
      loses: "rounded-none",
    },
    {
      title: "the classes prop over theme variants",
      theme: {
        variants: [
          { props: { variant: "text" }, classes: { root: "rounded-full" } },
        ],
      },
      props: { classes: { root: "rounded-md" } },
      wins: "rounded-md",
      loses: "rounded-full",
    },
    {
      title: "className over the classes prop",
      theme: {},
      props: { classes: { root: "rounded-md" }, className: "rounded-sm" },
      wins: "rounded-sm",
      loses: "rounded-md",
    },
    {
      title: "className over theme classes",
      theme: { classes: { root: "rounded-none" } },
      props: { className: "rounded-sm" },
      wins: "rounded-sm",
      loses: "rounded-none",
    },
  ];

  it.each(layers)("ranks $title", ({ theme, props, wins, loses }) => {
    renderThemed(theme, <Button {...props}>Save</Button>);

    expect(classesOf()).toContain(wins);
    expect(classesOf()).not.toContain(loses);
  });

  it.each([
    { variant: "outlined", color: "error", applied: true },
    { variant: "outlined", color: "primary", applied: false },
    { variant: "text", color: "error", applied: false },
  ] as const)(
    "applies a variant only if every prop is equal: $variant $color",
    ({ variant, color, applied }) => {
      renderThemed(
        {
          variants: [
            {
              props: { variant: "outlined", color: "error" },
              classes: { root: "border-dashed" },
            },
          ],
        },
        <Button variant={variant} color={color}>
          Save
        </Button>,
      );

      expect(classesOf().includes("border-dashed")).toBe(applied);
    },
  );

  it("matches a variant against own and theme default values", () => {
    renderThemed(
      {
        defaultProps: { color: "error" },
        variants: [
          { props: { size: "medium" }, classes: { root: "border-dashed" } },
          { props: { color: "error" }, classes: { root: "italic" } },
        ],
      },
      <>
        <Button>Default</Button>
        <Button size="large">Large</Button>
      </>,
    );

    expect(classesOf("Default")).toContain("border-dashed");
    expect(classesOf("Default")).toContain("italic");
    expect(classesOf("Large")).not.toContain("border-dashed");
  });

  it("applies the classes of a variant name that the app adds", () => {
    renderThemed(
      {
        variants: [
          { props: { variant: "dashed" }, classes: { root: "border-dashed" } },
        ],
      },
      <Button variant="dashed">Save</Button>,
    );

    expect(classesOf()).toContain("border-dashed");
  });

  it("matches a small size variant against sm and small, and not md", () => {
    renderThemed(
      {
        variants: [{ props: { size: "small" }, classes: { root: "x-small" } }],
      },
      <>
        <Button size="sm">Short</Button>
        <Button size="small">Long</Button>
        <Button size="md">Medium</Button>
      </>,
    );

    expect(classesOf("Short")).toContain("x-small");
    expect(classesOf("Long")).toContain("x-small");
    expect(classesOf("Medium")).not.toContain("x-small");
  });

  it("applies size defaultProps from the theme", () => {
    renderThemed({ defaultProps: { size: "small" } }, <Button>Save</Button>);

    expect(classesOf()).toContain("min-h-8");
  });
});

describe("Button sizes", () => {
  it.each([
    {
      label: "xs",
      props: { size: "xs" },
      present: [
        "min-h-6",
        "px-2",
        "gap-1",
        "rounded-lg",
        "pointer-coarse:min-h-11",
      ],
      absent: [],
    },
    {
      label: "sm",
      props: { size: "sm" },
      present: ["min-h-8", "px-3", "gap-1.5"],
      absent: [],
    },
    {
      label: "md",
      props: { size: "md" },
      present: ["min-h-10", "px-4", "gap-2"],
      absent: [],
    },
    {
      label: "default (no size)",
      props: {},
      present: ["min-h-10", "px-4", "gap-2"],
      absent: [],
    },
    {
      label: "medium",
      props: { size: "medium" },
      present: ["min-h-10", "px-4", "gap-2"],
      absent: [],
    },
    {
      label: "lg",
      props: { size: "lg" },
      present: ["min-h-12", "px-5", "gap-2.5"],
      absent: ["gap-2"],
    },
  ] as ReadonlyArray<{
    label: string;
    props: Pick<ComponentProps<typeof Button>, "size">;
    present: ReadonlyArray<string>;
    absent: ReadonlyArray<string>;
  }>)("sets the classes for $label", ({ props, present, absent }) => {
    render(<Button {...props}>Save</Button>);

    const classes = classesOf();
    for (const name of present) expect(classes).toContain(name);
    for (const name of absent) expect(classes).not.toContain(name);
  });

  it.each([
    ["small", "sm"],
    ["medium", "md"],
    ["large", "lg"],
  ] as const)(
    "gives the same className for %s and %s",
    (longSize, shortSize) => {
      render(
        <>
          <Button size={longSize}>Long</Button>
          <Button size={shortSize}>Short</Button>
        </>,
      );

      expect(screen.getByRole("button", { name: "Long" }).className).toBe(
        screen.getByRole("button", { name: "Short" }).className,
      );
    },
  );

  it("renders one root with gap-2.5 for startIcon and endIcon at lg", () => {
    render(
      <Button
        size="lg"
        startIcon={<span>[start]</span>}
        endIcon={<span>[end]</span>}
      >
        Save
      </Button>,
    );

    expect(screen.getAllByRole("button")).toHaveLength(1);
    const classes = [...screen.getByRole("button").classList];
    expect(classes).toContain("gap-2.5");
    expect(classes).not.toContain("gap-2");
  });

  it("gives the hidden loading content gap-[inherit] at xs", () => {
    render(
      <Button loading size="xs">
        Save
      </Button>,
    );

    const content = screen.getByText("Save");
    expect([...content.classList]).toContain("gap-[inherit]");
    expect([...content.classList]).toContain("opacity-0");
  });

  it("accepts xs and rejects huge as a size", () => {
    render(<Button size="xs">Tiny</Button>);
    expect(classesOf("Tiny")).toContain("min-h-6");

    const invalid = () => (
      // @ts-expect-error huge is not a valid ControlSize
      <Button size="huge">Huge</Button>
    );
    expect(typeof invalid).toBe("function");
  });
});

describe("Button icon padding", () => {
  it.each([
    ["xs", "[--icon-pad:--spacing(1)]"],
    ["sm", "[--icon-pad:--spacing(1.5)]"],
    ["md", "[--icon-pad:--spacing(2)]"],
    ["lg", "[--icon-pad:--spacing(2.5)]"],
  ] as const)("sets %s icon padding variable on the root", (size, expected) => {
    render(<Button size={size}>Save</Button>);

    expect(classesOf()).toContain(expected);
  });

  it("adds ps-(--icon-pad) and not pe-(--icon-pad) with startIcon only", () => {
    render(<Button startIcon={<span aria-hidden="true" />}>Save</Button>);

    const classes = classesOf();
    expect(classes).toContain("ps-(--icon-pad)");
    expect(classes).not.toContain("pe-(--icon-pad)");
  });

  it("adds pe-(--icon-pad) and not ps-(--icon-pad) with endIcon only", () => {
    render(<Button endIcon={<span aria-hidden="true" />}>Save</Button>);

    const classes = classesOf();
    expect(classes).toContain("pe-(--icon-pad)");
    expect(classes).not.toContain("ps-(--icon-pad)");
  });

  it("adds both ps-(--icon-pad) and pe-(--icon-pad) with both icons", () => {
    render(
      <Button
        startIcon={<span aria-hidden="true" />}
        endIcon={<span aria-hidden="true" />}
      >
        Save
      </Button>,
    );

    const classes = classesOf();
    expect(classes).toContain("ps-(--icon-pad)");
    expect(classes).toContain("pe-(--icon-pad)");
  });

  it("adds neither ps-(--icon-pad) nor pe-(--icon-pad) with neither icon", () => {
    render(<Button>Save</Button>);

    const classes = classesOf();
    expect(classes).not.toContain("ps-(--icon-pad)");
    expect(classes).not.toContain("pe-(--icon-pad)");
  });

  it("keeps px-4 with startIcon at size md", () => {
    render(
      <Button size="md" startIcon={<span aria-hidden="true" />}>
        Save
      </Button>,
    );

    expect(classesOf()).toContain("px-4");
  });

  it("replaces ps-(--icon-pad) and px-4 when classes.root sets px-6", () => {
    render(
      <Button
        size="md"
        startIcon={<span aria-hidden="true" />}
        classes={{ root: "px-6" }}
      >
        Save
      </Button>,
    );

    const classes = classesOf();
    expect(classes).toContain("px-6");
    expect(classes).not.toContain("ps-(--icon-pad)");
    expect(classes).not.toContain("px-4");
  });
});

describe("Button icon padding without a label", () => {
  const emptyChildren: ReadonlyArray<{ label: string; children?: ReactNode }> =
    [
      { label: "not passed" },
      { label: "null", children: null },
      { label: "false", children: false },
      { label: "true", children: true },
      { label: '""', children: "" },
    ];

  it.each(emptyChildren)(
    "omits icon padding with startIcon when children is $label",
    ({ children }) => {
      render(
        <Button
          aria-label="Add"
          startIcon={<span aria-hidden="true" data-testid="icon" />}
        >
          {children}
        </Button>,
      );

      const button = screen.getByRole("button", { name: "Add" });
      const classes = [...button.classList];
      expect(classes).not.toContain("ps-(--icon-pad)");
      expect(classes).not.toContain("pe-(--icon-pad)");
      expect(classes).toContain("px-4");
      expect(button.contains(screen.getByTestId("icon"))).toBe(true);
    },
  );

  it.each(emptyChildren)(
    "omits icon padding with endIcon when children is $label",
    ({ children }) => {
      render(
        <Button
          aria-label="Add"
          endIcon={<span aria-hidden="true" data-testid="icon" />}
        >
          {children}
        </Button>,
      );

      const button = screen.getByRole("button", { name: "Add" });
      const classes = [...button.classList];
      expect(classes).not.toContain("ps-(--icon-pad)");
      expect(classes).not.toContain("pe-(--icon-pad)");
      expect(classes).toContain("px-4");
      expect(button.contains(screen.getByTestId("icon"))).toBe(true);
    },
  );

  it("omits icon padding and keeps px-4 with both icons and no children", () => {
    render(
      <Button
        aria-label="Add"
        startIcon={<span aria-hidden="true" />}
        endIcon={<span aria-hidden="true" />}
      />,
    );

    const classes = classesOf("Add");
    expect(classes).not.toContain("ps-(--icon-pad)");
    expect(classes).not.toContain("pe-(--icon-pad)");
    expect(classes).toContain("px-4");
  });

  it.each([
    ["xs", "px-2", "[--icon-pad:--spacing(1)]"],
    ["sm", "px-3", "[--icon-pad:--spacing(1.5)]"],
    ["md", "px-4", "[--icon-pad:--spacing(2)]"],
    ["lg", "px-5", "[--icon-pad:--spacing(2.5)]"],
  ] as const)(
    "keeps %s side padding %s and icon pad variable with startIcon and no children",
    (size, padding, iconPad) => {
      render(
        <Button
          aria-label="Add"
          size={size}
          startIcon={<span aria-hidden="true" />}
        />,
      );

      const classes = classesOf("Add");
      expect(classes).toContain(padding);
      expect(classes).toContain(iconPad);
      expect(classes).not.toContain("ps-(--icon-pad)");
    },
  );

  it("adds ps-(--icon-pad) when children is 0 with startIcon", () => {
    render(<Button startIcon={<span aria-hidden="true" />}>{0}</Button>);

    expect(classesOf("0")).toContain("ps-(--icon-pad)");
  });

  it("adds pe-(--icon-pad) when children is an element with endIcon", () => {
    render(
      <Button endIcon={<span aria-hidden="true" />}>
        <span>Add</span>
      </Button>,
    );

    expect(classesOf("Add")).toContain("pe-(--icon-pad)");
  });

  it("omits icon padding when loading with startIcon and no children", () => {
    render(
      <Button
        aria-label="Add"
        loading
        startIcon={<span aria-hidden="true" />}
      />,
    );

    const classes = classesOf("Add");
    expect(classes).not.toContain("ps-(--icon-pad)");
    expect(classes).not.toContain("pe-(--icon-pad)");
  });

  const emptyChildArrays: ReadonlyArray<{
    label: string;
    children: ReadonlyArray<ReactNode>;
  }> = [
    { label: "[false, false]", children: [false, false] },
    { label: "[null, undefined]", children: [null, undefined] },
    { label: '[false, ""]', children: [false, ""] },
    { label: "[]", children: [] },
  ];

  it.each(emptyChildArrays)(
    "omits icon padding when children is $label",
    ({ children }) => {
      render(
        <Button
          aria-label="Add"
          startIcon={<span aria-hidden="true" />}
          endIcon={<span aria-hidden="true" />}
        >
          {children}
        </Button>,
      );

      const classes = classesOf("Add");
      expect(classes).not.toContain("ps-(--icon-pad)");
      expect(classes).not.toContain("pe-(--icon-pad)");
      expect(classes).toContain("px-4");
    },
  );

  it('adds ps-(--icon-pad) when children is [false, "Save"] with startIcon', () => {
    render(
      <Button startIcon={<span aria-hidden="true" />}>
        {[false, "Save"]}
      </Button>,
    );

    expect(classesOf("Save")).toContain("ps-(--icon-pad)");
  });

  it("adds pe-(--icon-pad) when children is [0] with endIcon", () => {
    render(<Button endIcon={<span aria-hidden="true" />}>{[0]}</Button>);

    expect(classesOf("0")).toContain("pe-(--icon-pad)");
  });
});

describe("Button icon padding with fullWidth", () => {
  it("omits ps-(--icon-pad) and keeps w-full and px-4 with fullWidth and startIcon", () => {
    render(
      <Button fullWidth startIcon={<span aria-hidden="true" />}>
        Save
      </Button>,
    );

    const classes = classesOf();
    expect(classes).toContain("w-full");
    expect(classes).toContain("px-4");
    expect(classes).not.toContain("ps-(--icon-pad)");
  });

  it("omits pe-(--icon-pad) and keeps w-full and px-4 with fullWidth and endIcon", () => {
    render(
      <Button fullWidth endIcon={<span aria-hidden="true" />}>
        Save
      </Button>,
    );

    const classes = classesOf();
    expect(classes).toContain("w-full");
    expect(classes).toContain("px-4");
    expect(classes).not.toContain("pe-(--icon-pad)");
  });

  it("omits both icon padding classes with fullWidth and both icons", () => {
    render(
      <Button
        fullWidth
        startIcon={<span aria-hidden="true" />}
        endIcon={<span aria-hidden="true" />}
      >
        Save
      </Button>,
    );

    const classes = classesOf();
    expect(classes).not.toContain("ps-(--icon-pad)");
    expect(classes).not.toContain("pe-(--icon-pad)");
  });

  it.each([
    ["xs", "px-2"],
    ["sm", "px-3"],
    ["md", "px-4"],
    ["lg", "px-5"],
  ] as const)(
    "keeps %s side padding %s and omits ps-(--icon-pad) with fullWidth and startIcon",
    (size, padding) => {
      render(
        <Button fullWidth size={size} startIcon={<span aria-hidden="true" />}>
          Save
        </Button>,
      );

      const classes = classesOf();
      expect(classes).toContain(padding);
      expect(classes).not.toContain("ps-(--icon-pad)");
    },
  );

  it("adds ps-(--icon-pad) with fullWidth={false} and startIcon", () => {
    render(
      <Button fullWidth={false} startIcon={<span aria-hidden="true" />}>
        Save
      </Button>,
    );

    expect(classesOf()).toContain("ps-(--icon-pad)");
  });
});

describe("Button with an empty icon", () => {
  const emptyIcons: ReadonlyArray<{ label: string; icon?: ReactNode }> = [
    { label: "null", icon: null },
    { label: "undefined", icon: undefined },
    { label: "false", icon: false },
    { label: "true", icon: true },
    { label: '""', icon: "" },
  ];

  it.each(emptyIcons)(
    "holds no icon slot and no icon padding with startIcon={$label}",
    ({ icon }) => {
      render(<Button startIcon={icon}>Save</Button>);

      const button = screen.getByRole("button", { name: "Save" });
      expect(button.querySelector("span")).toBeNull();
      expect(classesOf()).not.toContain("ps-(--icon-pad)");
      expect(classesOf()).not.toContain("pe-(--icon-pad)");
    },
  );

  it.each(emptyIcons)(
    "holds no icon slot and no icon padding with endIcon={$label}",
    ({ icon }) => {
      render(<Button endIcon={icon}>Save</Button>);

      const button = screen.getByRole("button", { name: "Save" });
      expect(button.querySelector("span")).toBeNull();
      expect(classesOf()).not.toContain("ps-(--icon-pad)");
      expect(classesOf()).not.toContain("pe-(--icon-pad)");
    },
  );

  it("keeps the end icon and its padding with startIcon={false}", () => {
    render(
      <Button startIcon={false} endIcon={<i>[end]</i>}>
        Save
      </Button>,
    );

    const button = screen.getByRole("button");
    const slots = button.querySelectorAll("span");
    expect(slots).toHaveLength(1);
    expect(button.lastChild).toBe(slots[0]);
    expect(button.textContent).toBe("Save[end]");
    expect([...button.classList]).toContain("pe-(--icon-pad)");
    expect([...button.classList]).not.toContain("ps-(--icon-pad)");
  });

  it("keeps the start icon and its padding with endIcon={false}", () => {
    render(
      <Button startIcon={<i>[start]</i>} endIcon={false}>
        Save
      </Button>,
    );

    const button = screen.getByRole("button");
    const slots = button.querySelectorAll("span");
    expect(slots).toHaveLength(1);
    expect(button.firstChild).toBe(slots[0]);
    expect(button.textContent).toBe("[start]Save");
    expect([...button.classList]).toContain("ps-(--icon-pad)");
    expect([...button.classList]).not.toContain("pe-(--icon-pad)");
  });

  it("shows a startIcon of 0 before the text", () => {
    render(<Button startIcon={0}>Save</Button>);

    expect(screen.getByRole("button").textContent).toBe("0Save");
  });
});
