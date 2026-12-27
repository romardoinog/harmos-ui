import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import loadFormulaRuntime from "../../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { PANELS_LABELS } from "../../../labels/panels";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { loadFormulaEditor } from "../../editors/use-formula-editor-preload";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", age: 30 },
  { id: 2, name: "Bob", age: 40 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
];

const OWN_SLOTS = {
  toolbar: () => <div data-testid="own-toolbar">Own toolbar</div>,
  footer: () => <div data-testid="own-footer">Own footer</div>,
};

beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      {...props}
    />,
  );
  return { user: userEvent.setup() };
}

function getElement(selector: string) {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`no element for ${selector}`);
  return element;
}

/** The only element with the frame corners in the table. */
function getFrame() {
  const frames =
    getElement("[data-table-root]").querySelectorAll<HTMLElement>(
      ".rounded-3xl",
    );
  expect(frames.length).toBe(1);
  const frame = frames[0];
  if (frame === undefined) throw new Error("no frame");
  return frame;
}

/** The element around the grid container. */
function getBody() {
  const grid = screen.getByRole("grid", { name: "People" });
  const body = grid.parentElement?.parentElement?.parentElement;
  if (body === null || body === undefined) throw new Error("no body");
  return body;
}

describe("one frame", () => {
  it("holds the toolbar, the formula bar, the grid and the footer in this order, without the open panel", async () => {
    const { user } = renderTable({ showToolbar: true, showFormulaBar: true });

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.columns }),
    );
    // The panel and the formula bar load their code at the first use.
    await screen.findByRole("dialog", { name: PANELS_LABELS.columns });
    await screen.findByLabelText(EDITING_LABELS.formulaBar, {
      selector: "input, textarea",
    });

    const frame = getFrame();
    for (const name of ["border-edge", "flex-col"]) {
      expect(frame.classList.contains(name)).toBe(true);
    }
    const body = getBody();
    expect(
      frame.contains(
        screen.getByRole("dialog", { name: PANELS_LABELS.columns }),
      ),
    ).toBe(false);
    expect(Array.from(frame.children)).toEqual([
      getElement("[data-table-toolbar]"),
      getElement("[data-formula-bar]"),
      body,
      getElement("[data-table-footer]"),
    ]);
  });

  it("holds an own toolbar and an own footer", () => {
    renderTable({ showToolbar: true, slots: OWN_SLOTS });

    const frame = getFrame();
    expect(frame.contains(screen.getByTestId("own-toolbar"))).toBe(true);
    expect(frame.contains(screen.getByTestId("own-footer"))).toBe(true);
  });

  it.each([
    {
      title: "the toolbar without showToolbar",
      props: {},
      absent: "[data-table-toolbar]",
      present: "[data-table-footer]",
      bodyIndex: 0,
    },
    {
      title: "the footer with hideFooter",
      props: { showToolbar: true, hideFooter: true },
      absent: "[data-table-footer]",
      present: "[data-table-toolbar]",
      bodyIndex: 1,
    },
  ])("has no strip for $title", ({ props, absent, present, bodyIndex }) => {
    renderTable(props);

    expect(document.querySelector(absent)).toBeNull();
    const expected: Element[] = [getElement(present)];
    expected.splice(bodyIndex, 0, getBody());
    expect(Array.from(getFrame().children)).toEqual(expected);
  });
});

describe("frame strips", () => {
  it.each([
    { strips: "with a toolbar and a footer", props: { showToolbar: true } },
    { strips: "without a toolbar and a footer", props: { hideFooter: true } },
  ])("gives the edges the larger space $strips", ({ props }) => {
    renderTable(props);

    const classes = Array.from(getFrame().classList);
    expect(classes).toContain("[--edge-padding:1.125rem]");
    expect(classes).not.toContain(
      "[--edge-padding:calc(var(--cell-padding)+0.5rem)]",
    );
    expect(
      classes.filter((name) => name.includes(":[--edge-padding:")),
    ).toEqual([]);
  });

  it.each([
    {
      strip: "toolbar",
      selector: "[data-table-toolbar]",
      classes: [
        "px-(--edge-padding)",
        "pt-4",
        "pb-2",
        "border-b",
        "border-line",
      ],
    },
    {
      strip: "footer",
      selector: "[data-table-footer]",
      classes: [
        "px-(--edge-padding)",
        "pt-2",
        "pb-3.5",
        "border-t",
        "border-line",
      ],
    },
  ])(
    "pads the $strip and divides it from the grid with a line",
    ({ selector, classes }) => {
      renderTable({ showToolbar: true });

      const strip = getElement(selector);
      for (const name of classes) {
        expect(strip.classList.contains(name)).toBe(true);
      }
      expect(strip.classList.contains("p-2")).toBe(false);
      expect(strip.classList.contains("py-3")).toBe(false);
    },
  );

  it.each([
    { strip: "toolbar", selector: "[data-table-toolbar]" },
    { strip: "footer", selector: "[data-table-footer]" },
  ])("hides the $strip while it is empty", ({ selector }) => {
    renderTable({ showToolbar: true });

    expect(getElement(selector).classList.contains("empty:hidden")).toBe(true);
  });

  it.each([
    { strip: "toolbar", selector: "[data-table-toolbar]" },
    { strip: "footer", selector: "[data-table-footer]" },
  ])("draws no line and no padding on the $strip in print", ({ selector }) => {
    renderTable({ showToolbar: true });

    const strip = getElement(selector);
    expect(strip.classList.contains("print:border-0")).toBe(true);
    expect(strip.classList.contains("print:p-0")).toBe(true);
  });

  it.each([
    { hideFooterSelectedRowCount: false },
    { hideFooterSelectedRowCount: true },
  ])(
    "leaves the default footer out of the page until it has a count to show, hidden count: $hideFooterSelectedRowCount",
    async ({ hideFooterSelectedRowCount }) => {
      const { user } = renderTable({
        pagination: false,
        hideFooterRowCount: true,
        checkboxSelection: true,
        hideFooterSelectedRowCount,
      });
      expect(document.querySelector("[data-table-footer]")).toBeNull();

      const [rowBox] = screen.getAllByRole("checkbox", {
        name: SHELL_LABELS.selectRow,
      });
      if (rowBox === undefined) throw new Error("no row checkbox");
      await user.click(rowBox);

      expect(
        screen.getByRole("checkbox", { name: SHELL_LABELS.unselectRow }),
      ).toBeDefined();
      if (hideFooterSelectedRowCount) {
        expect(document.querySelector("[data-table-footer]")).toBeNull();
      } else {
        expect(
          within(getElement("[data-table-footer]")).getByText(
            SHELL_LABELS.selectedRows(1),
          ),
        ).toBeDefined();
      }
    },
  );
});
