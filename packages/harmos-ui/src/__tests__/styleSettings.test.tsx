import { type ReactElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import Alert from "../components/Alert";
import AlertDialog from "../components/AlertDialog";
import Autocomplete from "../components/Autocomplete";
import Avatar from "../components/Avatar";
import Button from "../components/Button";
import Calendar from "../components/Calendar";
import Card, { CardActions, CardContent, CardHeader } from "../components/Card";
import Checkbox from "../components/Checkbox";
import Chip from "../components/Chip";
import Dialog, { DialogContent, DialogTitle } from "../components/Dialog";
import Drawer from "../components/Drawer";
import IconButton from "../components/IconButton";
import InputOTP from "../components/InputOTP";
import Label from "../components/Label";
import Link from "../components/Link";
import Menu, { MenuItem } from "../components/Menu";
import NumberField from "../components/NumberField";
import RadioGroup, { Radio } from "../components/RadioGroup";
import Select from "../components/Select";
import Stepper, { Step } from "../components/Stepper";
import Switch from "../components/Switch";
import Table, {
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
} from "../components/Table";
import TextField from "../components/TextField";
import { TimelineItem } from "../components/Timeline";
import ToggleButton from "../components/ToggleButton";
import Typography from "../components/Typography";
import createTheme, { type ThemeOptions } from "../theme/createTheme";
import ThemeProvider from "../theme/ThemeProvider";
import { FOCUS_RING } from "../utils/classes";

afterEach(cleanup);

const classesOf = (element: Element) => [...element.classList];

function present(element: Element | null): Element {
  if (element == null) throw new Error("no element");
  return element;
}

const rootOf = (ui: ReactElement) =>
  present(render(ui).container.firstElementChild);

/** The frame around the input of the only field on the page. */
const boxAround = (role: "textbox" | "combobox", name: string) =>
  present(screen.getByRole(role, { name }).parentElement);

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
];

const firstChildOf = (container: HTMLElement) =>
  present(container.firstElementChild);

const CONTROL_EDGE = "border-(color:--color-control-edge,transparent)";
const edgeOverTone = (share: number) =>
  `border-(color:--color-control-edge,color-mix(in_oklab,var(--tone-text)_${share}%,transparent))`;
const OUTLINED_BUTTON_EDGE = edgeOverTone(40);
const OUTLINED_BUTTON_HOVER_EDGE = `hover:${edgeOverTone(70)}`;

const DRAWER_SIDES = [
  { anchor: "left", width: "border-e-(length:--drawer-border-width)" },
  { anchor: "right", width: "border-s-(length:--drawer-border-width)" },
  { anchor: "top", width: "border-b-(length:--drawer-border-width)" },
  { anchor: "bottom", width: "border-t-(length:--drawer-border-width)" },
] as const;

/** A table with one header cell and one body cell. */
const oneColumnTable = (size: "small" | "medium", className?: string) => (
  <Table size={size}>
    <TableHead>
      <TableRow>
        <TableCell className={className}>Name</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow>
        <TableCell className={className}>Ana</TableCell>
      </TableRow>
    </TableBody>
  </Table>
);

describe("Card style settings", () => {
  it("reads the edge, the shadow and the filter of an outlined card", () => {
    const card = rootOf(<Card />);

    expect(classesOf(card)).toEqual(
      expect.arrayContaining([
        "border-edge",
        "shadow-(--card-shadow)",
        "card-filter",
      ]),
    );
  });

  it("keeps the elevation shadow of an elevation card", () => {
    const card = rootOf(<Card variant="elevation" />);

    expect(classesOf(card)).toContain("shadow-xs");
    expect(classesOf(card)).not.toContain("shadow-(--card-shadow)");
  });

  it.each([
    {
      part: "CardHeader",
      ui: <CardHeader title="Invoices" />,
      classes: ["p-(--card-padding)"],
    },
    {
      part: "CardContent",
      ui: <CardContent />,
      classes: ["p-(--card-padding)"],
    },
    {
      part: "CardActions",
      ui: <CardActions />,
      classes: ["px-(--card-padding)", "pb-(--card-padding)"],
    },
  ])("reads the card padding in $part", ({ ui, classes }) => {
    expect(classesOf(rootOf(ui))).toEqual(expect.arrayContaining(classes));
  });

  it("reads the heading weight and font in the title of CardHeader", () => {
    render(<CardHeader title="Invoices" />);

    expect(classesOf(screen.getByRole("heading"))).toEqual(
      expect.arrayContaining([
        "font-(weight:--heading-weight)",
        "font-(family-name:--font-heading,inherit)",
      ]),
    );
  });
});

describe("Table style settings", () => {
  it("reads the edge, the shadow and the filter in TableContainer", () => {
    const frame = rootOf(<TableContainer />);

    expect(classesOf(frame)).toEqual(
      expect.arrayContaining([
        "border-edge",
        "shadow-(--card-shadow)",
        "card-filter",
      ]),
    );
  });

  it.each([
    {
      size: "medium" as const,
      expected: "px-(--cell-padding)",
      other: "px-[calc(var(--cell-padding)*0.75)]",
    },
    {
      size: "small" as const,
      expected: "px-[calc(var(--cell-padding)*0.75)]",
      other: "px-(--cell-padding)",
    },
  ])(
    "reads the cell padding in the cells of a $size table",
    ({ size, expected, other }) => {
      render(
        <Table size={size}>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>Ana</TableCell>
            </TableRow>
          </TableBody>
        </Table>,
      );

      for (const cell of [
        screen.getByRole("columnheader"),
        screen.getByRole("cell"),
      ]) {
        expect(classesOf(cell)).toContain(expected);
        expect(classesOf(cell)).not.toContain(other);
      }
    },
  );

  it.each([
    {
      size: "medium" as const,
      expected: "py-(--cell-padding-y)",
      others: ["py-3", "py-1.5", "py-[calc(var(--cell-padding-y)*0.5)]"],
    },
    {
      size: "small" as const,
      expected: "py-[calc(var(--cell-padding-y)*0.5)]",
      others: ["py-3", "py-1.5", "py-(--cell-padding-y)"],
    },
  ])(
    "reads the vertical cell padding in the cells of a $size table",
    ({ size, expected, others }) => {
      render(oneColumnTable(size));

      for (const cell of [
        screen.getByRole("columnheader"),
        screen.getByRole("cell"),
      ]) {
        expect(classesOf(cell)).toContain(expected);
        for (const other of others) {
          expect(classesOf(cell)).not.toContain(other);
        }
      }
    },
  );
});

describe("Window style settings", () => {
  it.each([
    {
      window: "Dialog",
      role: "dialog" as const,
      ui: (
        <Dialog defaultOpen>
          <DialogTitle>Window</DialogTitle>
        </Dialog>
      ),
    },
    {
      window: "AlertDialog",
      role: "alertdialog" as const,
      ui: (
        <AlertDialog defaultOpen>
          <DialogTitle>Window</DialogTitle>
        </AlertDialog>
      ),
    },
  ])(
    "reads the edge, fill, shadow and filter of $window",
    async ({ role, ui }) => {
      render(ui);

      expect(classesOf(await screen.findByRole(role))).toEqual(
        expect.arrayContaining([
          "border-edge",
          "bg-overlay",
          "shadow-(--overlay-shadow)",
          "overlay-filter",
        ]),
      );
    },
  );

  it("reads the fill, shadow and filter of a temporary Drawer", async () => {
    render(
      <Drawer defaultOpen aria-label="Menu">
        Links
      </Drawer>,
    );

    expect(classesOf(await screen.findByRole("dialog"))).toEqual(
      expect.arrayContaining([
        "bg-overlay",
        "shadow-(--drawer-shadow)",
        "overlay-filter",
      ]),
    );
  });

  it.each(DRAWER_SIDES)(
    "reads the edge, the shadow and the inner border of a Drawer at the $anchor",
    async ({ anchor, width }) => {
      render(
        <Drawer defaultOpen anchor={anchor} aria-label="Menu">
          Links
        </Drawer>,
      );

      const panel = classesOf(await screen.findByRole("dialog"));

      expect(panel).toEqual(
        expect.arrayContaining([
          "border-edge",
          "shadow-(--drawer-shadow)",
          width,
        ]),
      );
      expect(panel).not.toContain("shadow-(--overlay-shadow)");
      for (const side of DRAWER_SIDES) {
        if (side.width !== width) expect(panel).not.toContain(side.width);
      }
    },
  );

  it.each([
    { anchor: "left" as const, line: "border-e" },
    { anchor: "right" as const, line: "border-s" },
  ])(
    "reads the edge colour in a permanent Drawer at the $anchor",
    ({ anchor, line }) => {
      render(
        <Drawer variant="permanent" anchor={anchor} aria-label="Menu">
          Links
        </Drawer>,
      );

      const panel = classesOf(
        screen.getByRole("complementary", { name: "Menu" }),
      );

      expect(panel).toEqual(expect.arrayContaining(["border-edge", line]));
      expect(panel).not.toContain("border-line");
      for (const side of DRAWER_SIDES) {
        expect(panel).not.toContain(side.width);
      }
    },
  );

  it("reads the Drawer padding in the content of a temporary Drawer", async () => {
    render(
      <Drawer
        defaultOpen
        aria-label="Menu"
        classes={{ content: "test-content" }}
      >
        Links
      </Drawer>,
    );
    await screen.findByRole("dialog");

    const content = present(document.querySelector(".test-content"));

    expect(classesOf(content)).toContain("p-(--drawer-padding)");
  });

  it("reads the Drawer padding in the content of a permanent Drawer", () => {
    render(
      <Drawer variant="permanent" aria-label="Menu">
        Links
      </Drawer>,
    );

    const content = present(
      screen.getByRole("complementary", { name: "Menu" }).firstElementChild,
    );

    expect(classesOf(content)).toContain("p-(--drawer-padding)");
  });

  it("gives a permanent Drawer no shadow", () => {
    render(
      <Drawer variant="permanent" aria-label="Menu">
        Links
      </Drawer>,
    );

    const panel = screen.getByRole("complementary", { name: "Menu" });

    expect(classesOf(panel)).toContain("shadow-none");
    expect(classesOf(panel)).not.toContain("shadow-(--overlay-shadow)");
    expect(classesOf(panel)).not.toContain("shadow-(--drawer-shadow)");
  });

  it("reads the overlay padding in DialogContent", () => {
    expect(classesOf(rootOf(<DialogContent />))).toContain(
      "px-(--overlay-padding)",
    );
  });

  it("reads the backdrop colour behind an open Dialog", async () => {
    render(
      <Dialog defaultOpen classes={{ backdrop: "test-backdrop" }}>
        <DialogTitle>Window</DialogTitle>
      </Dialog>,
    );
    await screen.findByRole("dialog");

    const backdrop = present(document.querySelector(".test-backdrop"));

    expect(classesOf(backdrop)).toContain("bg-backdrop");
  });
});

describe("Popup style settings", () => {
  const popupClasses = [
    "border-edge",
    "bg-overlay",
    "shadow-(--popup-shadow)",
    "overlay-filter",
  ];

  it("reads the edge, fill, shadow and filter of an open Select list", async () => {
    render(
      <Select
        aria-label="Fruit"
        options={fruits}
        defaultOpen
        classes={{ popup: "test-popup" }}
      />,
    );
    await screen.findByRole("listbox");

    const popup = present(document.querySelector(".test-popup"));

    expect(classesOf(popup)).toEqual(expect.arrayContaining(popupClasses));
  });

  it("reads the edge, fill, shadow and filter of an open Menu", async () => {
    render(
      <Menu trigger={<button type="button">Actions</button>}>
        <MenuItem>Rename</MenuItem>
      </Menu>,
    );
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Actions" }));

    expect(classesOf(await screen.findByRole("menu"))).toEqual(
      expect.arrayContaining(popupClasses),
    );
  });
});

describe("Control style settings", () => {
  it.each(["contained", "outlined"] as const)(
    "reads the control shadow in a %s Button",
    (variant) => {
      render(<Button variant={variant}>Save</Button>);

      expect(classesOf(screen.getByRole("button"))).toContain(
        "shadow-(--control-shadow)",
      );
    },
  );

  it("gives a text Button no control shadow", () => {
    render(<Button variant="text">Save</Button>);

    expect(classesOf(screen.getByRole("button"))).not.toContain(
      "shadow-(--control-shadow)",
    );
  });

  it("reads the width, offset and colour of the focus ring of Button", () => {
    render(<Button>Save</Button>);

    expect(classesOf(screen.getByRole("button"))).toEqual(
      expect.arrayContaining([
        "focus-visible:outline-(length:--focus-width)",
        "focus-visible:outline-offset-(--focus-offset)",
        "focus-visible:outline-(--focus-color,var(--tone-text,currentColor))",
      ]),
    );
  });

  it("reads the width, offset and colour of the focus ring of Avatar", () => {
    const avatar = rootOf(<Avatar>AB</Avatar>);

    expect(classesOf(avatar)).toEqual(
      expect.arrayContaining(FOCUS_RING.split(" ")),
    );
  });

  it("keeps the size of the step buttons of a NumberField", () => {
    render(<NumberField aria-label="Amount" />);

    for (const name of ["Decrease", "Increase"]) {
      expect(classesOf(screen.getByRole("button", { name }))).toEqual(
        expect.arrayContaining(["size-7", "shrink-0"]),
      );
    }
  });

  it.each(["outlined", "filled"] as const)(
    "reads the shadow and the focus width in an %s TextField",
    (variant) => {
      render(<TextField aria-label="Name" variant={variant} />);

      expect(classesOf(boxAround("textbox", "Name"))).toEqual(
        expect.arrayContaining([
          "shadow-(--control-shadow)",
          "focus-within:outline-(length:--field-focus-width)",
        ]),
      );
    },
  );

  it("gives a standard TextField no control shadow", () => {
    render(<TextField aria-label="Name" variant="standard" />);

    expect(classesOf(boxAround("textbox", "Name"))).not.toContain(
      "shadow-(--control-shadow)",
    );
  });

  it("reads the field fill in an outlined TextField", () => {
    render(<TextField aria-label="Name" />);

    expect(classesOf(boxAround("textbox", "Name"))).toContain("bg-field-fill");
  });
});

describe("Control edge setting", () => {
  it.each<{
    control: string;
    ui: ReactElement;
    find: (container: HTMLElement) => Element;
    expected: string;
    replaced: string;
  }>([
    {
      control: "a contained Button",
      ui: <Button variant="contained">Save</Button>,
      find: firstChildOf,
      expected: CONTROL_EDGE,
      replaced: "border-transparent",
    },
    {
      control: "an outlined Button",
      ui: <Button variant="outlined">Save</Button>,
      find: firstChildOf,
      expected: OUTLINED_BUTTON_EDGE,
      replaced: "border-(--tone-text)/40",
    },
    {
      control: "an outlined Button under the pointer",
      ui: <Button variant="outlined">Save</Button>,
      find: firstChildOf,
      expected: OUTLINED_BUTTON_HOVER_EDGE,
      replaced: "hover:border-(--tone-text)/70",
    },
    {
      control: "a soft Chip",
      ui: <Chip label="Paid" variant="soft" />,
      find: firstChildOf,
      expected: CONTROL_EDGE,
      replaced: "border-transparent",
    },
    {
      control: "a filled Chip",
      ui: <Chip label="Paid" variant="filled" />,
      find: firstChildOf,
      expected: CONTROL_EDGE,
      replaced: "border-transparent",
    },
    {
      control: "an outlined Chip",
      ui: <Chip label="Paid" variant="outlined" />,
      find: firstChildOf,
      expected: edgeOverTone(50),
      replaced: "border-(--tone-text)/50",
    },
    {
      control: "a standard Alert",
      ui: <Alert variant="standard">Saved</Alert>,
      find: firstChildOf,
      expected: CONTROL_EDGE,
      replaced: "border-transparent",
    },
    {
      control: "a filled Alert",
      ui: <Alert variant="filled">Saved</Alert>,
      find: firstChildOf,
      expected: CONTROL_EDGE,
      replaced: "border-transparent",
    },
    {
      control: "an outlined Alert",
      ui: <Alert variant="outlined">Saved</Alert>,
      find: firstChildOf,
      expected: edgeOverTone(60),
      replaced: "border-(--tone-text)/60",
    },
    {
      control: "a ToggleButton",
      ui: <ToggleButton>Bold</ToggleButton>,
      find: firstChildOf,
      expected: CONTROL_EDGE,
      replaced: "border-transparent",
    },
    {
      control: "a filled TextField",
      ui: <TextField aria-label="Name" variant="filled" />,
      find: () => boxAround("textbox", "Name"),
      expected: CONTROL_EDGE,
      replaced: "border-transparent",
    },
    {
      control: "a filled NumberField",
      ui: <NumberField aria-label="Amount" variant="filled" />,
      find: () => boxAround("textbox", "Amount"),
      expected: CONTROL_EDGE,
      replaced: "border-transparent",
    },
    {
      control: "a filled Autocomplete",
      ui: <Autocomplete aria-label="Fruit" options={fruits} variant="filled" />,
      find: () => boxAround("combobox", "Fruit"),
      expected: CONTROL_EDGE,
      replaced: "border-transparent",
    },
    {
      control: "a filled Select",
      ui: <Select aria-label="Fruit" options={fruits} variant="filled" />,
      find: () => screen.getByRole("combobox", { name: "Fruit" }),
      expected: CONTROL_EDGE,
      replaced: "border-transparent",
    },
  ])(
    "reads the control edge in $control",
    ({ ui, find, expected, replaced }) => {
      const control = classesOf(find(render(ui).container));

      expect(control).toContain(expected);
      expect(control).not.toContain(replaced);
    },
  );

  it.each([
    {
      control: "Switch",
      ui: <Switch aria-label="Alerts" />,
      classes: [
        "inset-ring-(length:--default-border-width)",
        "inset-ring-(color:--color-control-edge,transparent)",
      ],
    },
    {
      control: "Avatar",
      ui: <Avatar>AB</Avatar>,
      classes: [
        "outline-(length:--default-border-width)",
        "-outline-offset-(--default-border-width)",
        "outline-(color:--color-control-edge,transparent)",
      ],
    },
  ])(
    "draws the control edge of $control without a border",
    ({ ui, classes }) => {
      const control = classesOf(rootOf(ui));

      expect(control).toEqual(expect.arrayContaining(classes));
      expect(control.filter((name) => name.startsWith("border"))).toEqual([]);
    },
  );

  it.each(["outlined", "standard"] as const)(
    "leaves the border of an %s TextField to the field",
    (variant) => {
      render(<TextField aria-label="Name" variant={variant} />);

      const box = classesOf(boxAround("textbox", "Name"));

      expect(box.join(" ")).not.toContain("--color-control-edge");
      expect(box).toContain("border-field");
    },
  );
});

describe("Pressed look setting", () => {
  it.each(["contained", "outlined"] as const)(
    "moves a %s Button and changes its shadow while it is pressed",
    (variant) => {
      render(<Button variant={variant}>Save</Button>);

      expect(classesOf(screen.getByRole("button"))).toEqual(
        expect.arrayContaining([
          "active:[transform:translate(var(--press-offset),var(--press-offset))]",
          "active:[--control-shadow:var(--control-shadow-pressed)]",
        ]),
      );
    },
  );

  it.each([
    { variant: "contained" as const, appClass: "-translate-x-1/2" },
    { variant: "contained" as const, appClass: "shadow-lg" },
    { variant: "outlined" as const, appClass: "-translate-x-1/2" },
    { variant: "outlined" as const, appClass: "shadow-lg" },
  ])(
    "lets $appClass of the app keep its effect on a pressed $variant Button",
    ({ variant, appClass }) => {
      const names = classesOf(
        rootOf(
          <Button variant={variant} className={appClass}>
            Save
          </Button>,
        ),
      );

      expect(names).toContain(appClass);
      expect(
        names.filter((name) => /^active:-?(translate|shadow)-/.test(name)),
      ).toEqual([]);
    },
  );

  it.each([
    { control: "a text Button", ui: <Button variant="text">Save</Button> },
    { control: "an IconButton", ui: <IconButton aria-label="Close" /> },
  ])("gives $control no control edge and no pressed look", ({ ui }) => {
    const names = rootOf(ui).getAttribute("class") ?? "";

    expect(names).not.toContain("--color-control-edge");
    expect(names).not.toContain("--press-offset");
    expect(names).not.toContain("--control-shadow-pressed");
  });
});

describe("Label weight setting", () => {
  const labelWeight = "font-(weight:--label-weight)";

  it.each<{
    part: string;
    ui: ReactElement;
    find: (container: HTMLElement) => Element;
  }>([
    { part: "Button", ui: <Button>Save</Button>, find: firstChildOf },
    { part: "Chip", ui: <Chip label="Paid" />, find: firstChildOf },
    { part: "Label", ui: <Label>Name</Label>, find: firstChildOf },
    { part: "Link", ui: <Link href="#">Docs</Link>, find: firstChildOf },
    {
      part: "Typography subtitle1",
      ui: <Typography variant="subtitle1">Title</Typography>,
      find: firstChildOf,
    },
    {
      part: "Typography subtitle2",
      ui: <Typography variant="subtitle2">Title</Typography>,
      find: firstChildOf,
    },
    {
      part: "Typography button",
      ui: <Typography variant="button">Title</Typography>,
      find: firstChildOf,
    },
    {
      part: "Typography overline",
      ui: <Typography variant="overline">Title</Typography>,
      find: firstChildOf,
    },
    {
      part: "the label of a TextField",
      ui: <TextField label="Name" />,
      find: () => screen.getByText("Name"),
    },
    {
      part: "ToggleButton",
      ui: <ToggleButton>Bold</ToggleButton>,
      find: firstChildOf,
    },
    { part: "Avatar", ui: <Avatar>AB</Avatar>, find: firstChildOf },
    {
      part: "a header cell",
      ui: oneColumnTable("medium"),
      find: () => screen.getByRole("columnheader"),
    },
    {
      part: "TableFooter",
      ui: (
        <table>
          <TableFooter>
            <TableRow>
              <TableCell>Total</TableCell>
            </TableRow>
          </TableFooter>
        </table>
      ),
      find: () => screen.getByRole("rowgroup"),
    },
  ])("reads the label weight in $part", ({ ui, find }) => {
    const part = classesOf(find(render(ui).container));

    expect(part).toContain(labelWeight);
    expect(part).not.toContain("font-medium");
  });

  it("keeps the prefix of the label weight on the chosen day of Calendar", () => {
    render(<Calendar defaultValue={new Date(2026, 2, 10)} />);

    const day = classesOf(
      present(
        document.querySelector('td[data-day="2026-03-10"]:not([data-outside])'),
      ),
    );

    expect(day).toContain(`[&>button]:${labelWeight}`);
    expect(day).not.toContain("[&>button]:font-medium");
  });
});

describe("Border width setting on small marks", () => {
  const marked = "border-[length:max(1.5px,var(--default-border-width))]";

  it.each<{
    mark: string;
    ui: ReactElement;
    find: (container: HTMLElement) => Element;
    expected: string;
    replaced: string;
    colour: string;
  }>([
    {
      mark: "Checkbox",
      ui: <Checkbox aria-label="Agree" />,
      find: () => screen.getByRole("checkbox"),
      expected: marked,
      replaced: "border-[1.5px]",
      colour: "border-field",
    },
    {
      mark: "Radio",
      ui: (
        <RadioGroup aria-label="Plan">
          <Radio value="free" aria-label="Free" />
        </RadioGroup>
      ),
      find: () => screen.getByRole("radio"),
      expected: marked,
      replaced: "border-[1.5px]",
      colour: "border-field",
    },
    {
      mark: "the icon of the current Step",
      ui: (
        <Stepper activeStep={0}>
          <Step label="Cart" />
        </Stepper>
      ),
      find: (container) => present(container.querySelector("li > span")),
      expected: marked,
      replaced: "border-[1.5px]",
      colour: "border-(--tone)",
    },
    {
      mark: "the outlined dot of TimelineItem",
      ui: (
        <ol>
          <TimelineItem variant="outlined">Sent</TimelineItem>
        </ol>
      ),
      find: (container) =>
        present(container.querySelector('[aria-hidden="true"] > span')),
      expected: "border-[length:max(2px,var(--default-border-width))]",
      replaced: "border-2",
      colour: "border-(--tone-text)",
    },
  ])(
    "reads the border width in $mark and keeps its colour",
    ({ ui, find, expected, replaced, colour }) => {
      const mark = classesOf(find(render(ui).container));

      expect(mark).toEqual(expect.arrayContaining([expected, colour]));
      expect(mark).not.toContain(replaced);
    },
  );
});

describe("An app class over a style setting", () => {
  const panel = () => screen.findByRole("dialog");
  const content = () => present(document.querySelector(".test-content"));
  const openDrawer = (
    anchor: "left" | "right" | "top" | "bottom",
    className?: string,
    contentClass = "",
  ) => (
    <Drawer
      defaultOpen
      anchor={anchor}
      aria-label="Menu"
      className={className}
      classes={{ content: `test-content ${contentClass}` }}
    >
      Links
    </Drawer>
  );

  it.each<{
    part: string;
    plain: ReactElement;
    changed: ReactElement;
    find: (container: HTMLElement) => Element | Promise<Element>;
    appClasses: ReadonlyArray<string>;
    defaultClass: string;
  }>([
    {
      part: "a contained Button",
      plain: <Button variant="contained">Save</Button>,
      changed: (
        <Button variant="contained" className="border-2 border-red-500">
          Save
        </Button>
      ),
      find: firstChildOf,
      appClasses: ["border-2", "border-red-500"],
      defaultClass: CONTROL_EDGE,
    },
    {
      part: "an outlined Button",
      plain: <Button variant="outlined">Save</Button>,
      changed: (
        <Button variant="outlined" className="border-2 border-red-500">
          Save
        </Button>
      ),
      find: firstChildOf,
      appClasses: ["border-2", "border-red-500"],
      defaultClass: OUTLINED_BUTTON_EDGE,
    },
    {
      part: "an outlined Button under the pointer",
      plain: <Button variant="outlined">Save</Button>,
      changed: (
        <Button variant="outlined" className="hover:border-red-500">
          Save
        </Button>
      ),
      find: firstChildOf,
      appClasses: ["hover:border-red-500"],
      defaultClass: OUTLINED_BUTTON_HOVER_EDGE,
    },
    {
      part: "a soft Chip",
      plain: <Chip label="Paid" />,
      changed: <Chip label="Paid" className="border-2 border-red-500" />,
      find: firstChildOf,
      appClasses: ["border-2", "border-red-500"],
      defaultClass: CONTROL_EDGE,
    },
    {
      part: "an outlined Chip",
      plain: <Chip label="Paid" variant="outlined" />,
      changed: (
        <Chip
          label="Paid"
          variant="outlined"
          className="border-2 border-red-500"
        />
      ),
      find: firstChildOf,
      appClasses: ["border-2", "border-red-500"],
      defaultClass: edgeOverTone(50),
    },
    {
      part: "an outlined Alert",
      plain: <Alert variant="outlined">Saved</Alert>,
      changed: (
        <Alert variant="outlined" className="border-2 border-red-500">
          Saved
        </Alert>
      ),
      find: firstChildOf,
      appClasses: ["border-2", "border-red-500"],
      defaultClass: edgeOverTone(60),
    },
    {
      part: "a ToggleButton",
      plain: <ToggleButton>Bold</ToggleButton>,
      changed: (
        <ToggleButton className="border-2 border-red-500">Bold</ToggleButton>
      ),
      find: firstChildOf,
      appClasses: ["border-2", "border-red-500"],
      defaultClass: CONTROL_EDGE,
    },
    {
      part: "the box of a filled TextField",
      plain: <TextField aria-label="Name" variant="filled" />,
      changed: (
        <TextField
          aria-label="Name"
          variant="filled"
          classes={{ box: "border-2 border-red-500" }}
        />
      ),
      find: () => boxAround("textbox", "Name"),
      appClasses: ["border-2", "border-red-500"],
      defaultClass: CONTROL_EDGE,
    },
    {
      part: "Switch",
      plain: <Switch aria-label="Alerts" />,
      changed: <Switch aria-label="Alerts" className="inset-ring-red-500" />,
      find: firstChildOf,
      appClasses: ["inset-ring-red-500"],
      defaultClass: "inset-ring-(color:--color-control-edge,transparent)",
    },
    {
      part: "Avatar",
      plain: <Avatar>AB</Avatar>,
      changed: <Avatar className="outline-red-500">AB</Avatar>,
      find: firstChildOf,
      appClasses: ["outline-red-500"],
      defaultClass: "outline-(color:--color-control-edge,transparent)",
    },
    {
      part: "the pressed offset of Button",
      plain: <Button variant="contained">Save</Button>,
      changed: (
        <Button variant="contained" className="active:[transform:none]">
          Save
        </Button>
      ),
      find: firstChildOf,
      appClasses: ["active:[transform:none]"],
      defaultClass:
        "active:[transform:translate(var(--press-offset),var(--press-offset))]",
    },
    {
      part: "the pressed shadow of Button",
      plain: <Button variant="outlined">Save</Button>,
      changed: (
        <Button variant="outlined" className="active:[--control-shadow:none]">
          Save
        </Button>
      ),
      find: firstChildOf,
      appClasses: ["active:[--control-shadow:none]"],
      defaultClass: "active:[--control-shadow:var(--control-shadow-pressed)]",
    },
    {
      part: "the shadow of a Drawer",
      plain: openDrawer("left"),
      changed: openDrawer("left", "shadow-none"),
      find: panel,
      appClasses: ["shadow-none"],
      defaultClass: "shadow-(--drawer-shadow)",
    },
    {
      part: "the border of a Drawer at the left",
      plain: openDrawer("left"),
      changed: openDrawer("left", "border-e-4"),
      find: panel,
      appClasses: ["border-e-4"],
      defaultClass: "border-e-(length:--drawer-border-width)",
    },
    {
      part: "the border of a Drawer at the right",
      plain: openDrawer("right"),
      changed: openDrawer("right", "border-s-4"),
      find: panel,
      appClasses: ["border-s-4"],
      defaultClass: "border-s-(length:--drawer-border-width)",
    },
    {
      part: "the border of a Drawer at the top",
      plain: openDrawer("top"),
      changed: openDrawer("top", "border-b-4"),
      find: panel,
      appClasses: ["border-b-4"],
      defaultClass: "border-b-(length:--drawer-border-width)",
    },
    {
      part: "the border of a Drawer at the bottom",
      plain: openDrawer("bottom"),
      changed: openDrawer("bottom", "border-t-4"),
      find: panel,
      appClasses: ["border-t-4"],
      defaultClass: "border-t-(length:--drawer-border-width)",
    },
    {
      part: "the content of a Drawer",
      plain: openDrawer("left"),
      changed: openDrawer("left", undefined, "p-6"),
      find: async () => {
        await panel();
        return content();
      },
      appClasses: ["p-6"],
      defaultClass: "p-(--drawer-padding)",
    },
    {
      part: "a cell of a medium Table",
      plain: oneColumnTable("medium"),
      changed: oneColumnTable("medium", "py-5"),
      find: () => screen.getByRole("cell"),
      appClasses: ["py-5"],
      defaultClass: "py-(--cell-padding-y)",
    },
    {
      part: "a cell of a small Table",
      plain: oneColumnTable("small"),
      changed: oneColumnTable("small", "py-5"),
      find: () => screen.getByRole("cell"),
      appClasses: ["py-5"],
      defaultClass: "py-[calc(var(--cell-padding-y)*0.5)]",
    },
    {
      part: "the weight of Button",
      plain: <Button>Save</Button>,
      changed: <Button className="font-bold">Save</Button>,
      find: firstChildOf,
      appClasses: ["font-bold"],
      defaultClass: "font-(weight:--label-weight)",
    },
    {
      part: "the border width of Checkbox",
      plain: <Checkbox aria-label="Agree" />,
      changed: <Checkbox aria-label="Agree" className="border-4" />,
      find: () => screen.getByRole("checkbox"),
      appClasses: ["border-4"],
      defaultClass: "border-[length:max(1.5px,var(--default-border-width))]",
    },
  ])(
    "lets the app class win in $part",
    async ({ plain, changed, find, appClasses, defaultClass }) => {
      // Without this first render, a missing default class would pass the test.
      const before = await find(render(plain).container);
      expect(classesOf(before)).toContain(defaultClass);
      cleanup();

      const after = await find(render(changed).container);

      expect(classesOf(after)).toEqual(expect.arrayContaining([...appClasses]));
      expect(classesOf(after)).not.toContain(defaultClass);
    },
  );
});

describe("Typography style settings", () => {
  const displayWeight = "font-(weight:--display-weight)";
  const headingWeight = "font-(weight:--heading-weight)";
  const headingFont = "font-(family-name:--font-heading,inherit)";

  it.each([
    { variant: "h1" as const, weight: displayWeight, other: headingWeight },
    { variant: "h2" as const, weight: displayWeight, other: headingWeight },
    { variant: "h3" as const, weight: headingWeight, other: displayWeight },
    { variant: "h4" as const, weight: headingWeight, other: displayWeight },
    { variant: "h5" as const, weight: headingWeight, other: displayWeight },
    { variant: "h6" as const, weight: headingWeight, other: displayWeight },
  ])(
    "reads the weight and the heading font in $variant",
    ({ variant, weight, other }) => {
      const text = rootOf(<Typography variant={variant}>Title</Typography>);

      expect(classesOf(text)).toEqual(
        expect.arrayContaining([weight, headingFont]),
      );
      expect(classesOf(text)).not.toContain(other);
    },
  );

  it("gives body1 no heading weight and no heading font", () => {
    const text = rootOf(<Typography variant="body1">Text</Typography>);

    expect(classesOf(text)).not.toContain(displayWeight);
    expect(classesOf(text)).not.toContain(headingWeight);
    expect(classesOf(text)).not.toContain(headingFont);
  });
});

describe("A theme class over a style setting", () => {
  const firstChild = (container: HTMLElement) =>
    present(container.firstElementChild);

  it.each<{
    component: string;
    ui: ReactElement;
    find: (container: HTMLElement) => Element | Promise<Element>;
    components: NonNullable<ThemeOptions["components"]>;
    themeClass: string;
    defaultClass: string;
  }>([
    {
      component: "Card",
      ui: <Card />,
      find: firstChild,
      components: { Card: { classes: { root: "shadow-lg" } } },
      themeClass: "shadow-lg",
      defaultClass: "shadow-(--card-shadow)",
    },
    {
      component: "Card",
      ui: <Card />,
      find: firstChild,
      components: { Card: { classes: { root: "backdrop-blur-xl" } } },
      themeClass: "backdrop-blur-xl",
      defaultClass: "card-filter",
    },
    {
      component: "Dialog",
      ui: (
        <Dialog defaultOpen>
          <DialogTitle>Window</DialogTitle>
        </Dialog>
      ),
      find: () => screen.findByRole("dialog"),
      components: { Dialog: { classes: { root: "backdrop-blur-xl" } } },
      themeClass: "backdrop-blur-xl",
      defaultClass: "overlay-filter",
    },
    {
      component: "CardContent",
      ui: <CardContent />,
      find: firstChild,
      components: { CardContent: { classes: { root: "p-3" } } },
      themeClass: "p-3",
      defaultClass: "p-(--card-padding)",
    },
    {
      component: "Button",
      ui: <Button variant="contained">Save</Button>,
      find: firstChild,
      components: { Button: { classes: { root: "shadow-none" } } },
      themeClass: "shadow-none",
      defaultClass: "shadow-(--control-shadow)",
    },
    {
      component: "Button",
      ui: <Button>Save</Button>,
      find: firstChild,
      components: {
        Button: { classes: { root: "focus-visible:outline-3" } },
      },
      themeClass: "focus-visible:outline-3",
      defaultClass: "focus-visible:outline-(length:--focus-width)",
    },
    {
      component: "Typography",
      ui: <Typography variant="h3">Title</Typography>,
      find: firstChild,
      components: { Typography: { classes: { root: "font-normal" } } },
      themeClass: "font-normal",
      defaultClass: "font-(weight:--heading-weight)",
    },
  ])(
    "lets $themeClass of the theme replace $defaultClass in $component",
    async ({ ui, find, components, themeClass, defaultClass }) => {
      // Without this first render, a missing default class would pass the test.
      const plain = await find(render(ui).container);
      expect(classesOf(plain)).toContain(defaultClass);
      cleanup();

      const themed = await find(
        render(
          <ThemeProvider theme={createTheme({ components })}>
            {ui}
          </ThemeProvider>,
        ).container,
      );

      expect(classesOf(themed)).toContain(themeClass);
      expect(classesOf(themed)).not.toContain(defaultClass);
    },
  );
});

describe("A field with an error that has focus", () => {
  const errorFocus = "group-data-invalid/field:focus-within:border-stop";

  it.each([
    {
      field: "outlined TextField",
      ui: <TextField aria-label="Name" error />,
      role: "textbox" as const,
      name: "Name",
    },
    {
      field: "filled TextField",
      ui: <TextField aria-label="Name" variant="filled" error />,
      role: "textbox" as const,
      name: "Name",
    },
    {
      field: "standard TextField",
      ui: <TextField aria-label="Name" variant="standard" error />,
      role: "textbox" as const,
      name: "Name",
    },
    {
      field: "NumberField",
      ui: <NumberField aria-label="Amount" error />,
      role: "textbox" as const,
      name: "Amount",
    },
    {
      field: "Autocomplete",
      ui: <Autocomplete aria-label="Fruit" options={fruits} error />,
      role: "combobox" as const,
      name: "Fruit",
    },
  ])("keeps the error border on the box of $field", ({ ui, role, name }) => {
    render(ui);

    expect(classesOf(boxAround(role, name))).toContain(errorFocus);
  });

  it("keeps the error border on Select with focus and with an open list", () => {
    render(<Select aria-label="Fruit" options={fruits} error />);

    expect(classesOf(screen.getByRole("combobox"))).toEqual(
      expect.arrayContaining([
        errorFocus,
        "group-data-invalid/field:data-popup-open:border-stop",
      ]),
    );
  });

  it("keeps the error border on each box of InputOTP", () => {
    render(<InputOTP error />);

    const boxes = screen.getAllByRole("textbox");

    expect(boxes).toHaveLength(6);
    for (const box of boxes) {
      expect(classesOf(box)).toContain(
        "group-data-invalid/field:focus:border-stop",
      );
    }
  });
});
