import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  ColumnsPanelTrigger,
  ComputedColumnsPanelTrigger,
  DataTable,
  DensityMenu,
  ExportMenu,
  FilterPanelTrigger,
  PivotPanelTrigger,
  QuickFilter,
  RedoButton,
  Toolbar,
  ToolbarButton,
  UndoButton,
} from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableProps } from "../../../types/props";

const PEOPLE = [{ id: 1, name: "Alice" }];

const COLUMNS = [{ field: "name", headerName: "Name" }];

/** Keeps the focus ring of a text button inside of the button. */
const INSET_FOCUS = "[--focus-offset:calc(var(--focus-width)*-1)]";

const RULE = { id: 1, field: "name", operator: "contains", value: "Ali" };

const FILTERS_BUTTON = new RegExp(`^${PANELS_LABELS.filters}`);

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps> = {}) {
  render(
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      showToolbar
      onUndo={() => {}}
      onRedo={() => {}}
      {...props}
    />,
  );
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });

function expectScreenReaderText(element: HTMLElement, text: string) {
  const label = within(element).getByText(text);
  expect(label.tagName).toBe("SPAN");
  expect(label.classList.contains("sr-only")).toBe(true);
  expect(label.classList.contains("@5xl:not-sr-only")).toBe(false);
}

function OwnTexts() {
  return (
    <Toolbar>
      <ColumnsPanelTrigger>Own columns</ColumnsPanelTrigger>
      <FilterPanelTrigger>Own filters</FilterPanelTrigger>
      <PivotPanelTrigger>Own pivot</PivotPanelTrigger>
      <ComputedColumnsPanelTrigger>Own formula</ComputedColumnsPanelTrigger>
      <DensityMenu>Own density</DensityMenu>
      <ExportMenu>Own export</ExportMenu>
      <UndoButton>Own undo</UndoButton>
      <RedoButton>Own redo</RedoButton>
    </Toolbar>
  );
}

function Variants() {
  return (
    <Toolbar>
      <QuickFilter />
      <ToolbarButton>Default variant</ToolbarButton>
      <ToolbarButton variant="text">Text variant</ToolbarButton>
      <ToolbarButton variant="outlined">Outlined variant</ToolbarButton>
      <ToolbarButton variant="contained">Contained variant</ToolbarButton>
    </Toolbar>
  );
}

describe("triggers with an icon only", () => {
  it.each([
    PANELS_LABELS.columns,
    PANELS_LABELS.filters,
    PANELS_LABELS.pivot,
    HEADER_LABELS.addComputedColumn,
    PANELS_LABELS.density,
    PANELS_LABELS.export,
    PANELS_LABELS.undo,
    PANELS_LABELS.redo,
  ])("gives the text %s to a screen reader and as a title", (text) => {
    renderTable();

    const trigger = button(text);

    expectScreenReaderText(trigger, text);
    expect(trigger.getAttribute("title")).toBe(text);
  });

  it("gives the filters trigger no title while rules are active", () => {
    renderTable({
      initialState: { filter: { filterModel: { items: [RULE] } } },
    });

    const trigger = button(FILTERS_BUTTON);

    expectScreenReaderText(trigger, PANELS_LABELS.filters);
    expect(trigger.hasAttribute("title")).toBe(false);
  });

  it.each([
    "Own columns",
    "Own filters",
    "Own pivot",
    "Own formula",
    "Own density",
    "Own export",
    "Own undo",
    "Own redo",
  ])("shows the own text %s as given, without a title", (text) => {
    renderTable({ slots: { toolbar: OwnTexts } });

    const trigger = button(text);

    expect(trigger.textContent).toBe(text);
    expect(trigger.hasAttribute("title")).toBe(false);
    expect(trigger.querySelector(".sr-only")).toBeNull();
  });
});

describe("focus ring of the toolbar buttons", () => {
  it.each([
    { name: "Default variant", isInset: true },
    { name: "Text variant", isInset: true },
    { name: "Outlined variant", isInset: false },
    { name: "Contained variant", isInset: false },
    { name: PANELS_LABELS.search, isInset: true },
  ])("is inside of the button for $name: $isInset", ({ name, isInset }) => {
    renderTable({ slots: { toolbar: Variants } });

    expect(button(name).classList.contains(INSET_FOCUS)).toBe(isInset);
  });
});
