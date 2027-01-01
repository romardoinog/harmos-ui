import { createRef } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { type ComputedColumn } from "../../features/computed-columns/types";
import loadFormulaRuntime from "../../features/formulas/utils/load-formula-runtime";
import { DataTable } from "../../index";
import { EDITING_LABELS } from "../../labels/editing";
import { HEADER_LABELS } from "../../labels/header";
import { type DataTableApi } from "../../types/api";
import { type DataTableColumn } from "../../types/column";
import { type DataTableLabels } from "../../types/labels";
import { type DataTableProps } from "../../types/props";
import { loadFormulaEditor } from "../editors/use-formula-editor-preload";

interface Item {
  id: number;
  price: number;
  total: string;
}

const ITEMS: ReadonlyArray<Item> = [{ id: 1, price: 10, total: "=1/0" }];

const PRICE: DataTableColumn<Item> = {
  field: "price",
  headerName: "Price",
  type: "number",
};

const FORMULA_COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  PRICE,
  {
    field: "total",
    headerName: "Total",
    type: "number",
    allowFormulas: true,
  },
];

/** A computed column that reads a column the table does not have. */
const WRONG_COLUMN: ComputedColumn = {
  field: "sum",
  headerName: "Sum",
  formula: "=missing*2",
  type: "number",
};

const DIVIDE_BY_ZERO = "The formula divides by 0.";

const NO_COLUMN = "There is no column missing.";

const OWN_TEXT: Partial<DataTableLabels> = { formulaErrorText: () => "X1" };

// An edit that opens without the code of the formula editor keeps the field for a text.
beforeAll(async () => {
  await Promise.all([loadFormulaRuntime(), loadFormulaEditor()]);
});

afterEach(cleanup);

function renderItems(props: Partial<DataTableProps<Item>> = {}) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  render(
    <DataTable
      label="Items"
      rows={ITEMS}
      columns={[PRICE]}
      apiRef={apiRef}
      disableFormulaAutocomplete
      {...props}
    />,
  );

  function api() {
    const { current } = apiRef;
    if (current == null) throw new Error("The table gave no api.");
    return current;
  }

  return { user, api };
}

const renderFailedCell = (props: Partial<DataTableProps<Item>> = {}) =>
  renderItems({ columns: FORMULA_COLUMNS, ...props });

const renderWrongColumn = () =>
  renderItems({
    initialState: { computedColumns: { model: [WRONG_COLUMN] } },
    localeText: OWN_TEXT,
  });

/** Rests the mouse on the text of the failed cell and returns its tooltip. */
async function openCellTooltip({ user, api }: ReturnType<typeof renderItems>) {
  const cell = api().getCellElement(1, "total");
  if (cell == null) throw new Error("There is no cell 1, total.");
  await user.hover(within(cell).getByText("#DIV/0!"));
  return screen.findByRole("tooltip");
}

const TEXT_FIELD = { selector: "input, textarea" };

const formulaField = () =>
  screen.getByLabelText(EDITING_LABELS.computedColumnFormula, TEXT_FIELD);

const saveButton = () =>
  screen.getByRole("button", { name: EDITING_LABELS.save });

const isDisabled = (element: HTMLElement) =>
  element.hasAttribute("disabled") ||
  element.getAttribute("aria-disabled") === "true";

/** Puts text into a field in one input event, avoiding slow per-keystroke re-renders under load. */
async function fillField(user: UserEvent, field: HTMLElement, text: string) {
  await user.click(field);
  await user.paste(text);
}

/** Opens the editor of a new computed column and fills its title and its formula. */
async function typeNewColumn(
  { user, api }: ReturnType<typeof renderItems>,
  formula: string,
) {
  act(() => api().showComputedColumnEditor());
  // The form loads its code at the first use, so the test waits for its first field.
  const title = await screen.findByLabelText(
    EDITING_LABELS.computedColumnTitle,
    TEXT_FIELD,
  );
  await fillField(user, title, "Sum");
  await fillField(user, formulaField(), formula);
}

describe("the text of a formula error with its own `formulaErrorText`", () => {
  it("is in the tooltip of a failed cell", async () => {
    const table = renderFailedCell({ localeText: OWN_TEXT });

    const tooltip = await openCellTooltip(table);

    expect(tooltip.textContent).toBe("X1");
    expect(screen.queryByText(DIVIDE_BY_ZERO)).toBeNull();
  });

  it("is in the name and the tooltip of the mark on a computed column", async () => {
    const { user } = renderWrongColumn();
    const mark = await screen.findByRole("img", {
      name: /^Computed column with a problem:/,
    });

    expect(mark.getAttribute("aria-label")).toBe(
      "Computed column with a problem: X1",
    );

    await user.hover(mark);
    const tooltip = await screen.findByRole("tooltip");

    expect(tooltip.textContent).toContain("X1");
    expect(tooltip.textContent).not.toContain(NO_COLUMN);
  });

  it("is in the column menu of a computed column", async () => {
    const { user } = renderWrongColumn();

    await user.click(
      screen.getByRole("button", { name: HEADER_LABELS.columnMenu("Sum") }),
    );
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByText(WRONG_COLUMN.formula)).toBeDefined();

    expect(within(menu).getByText("X1")).toBeDefined();
    expect(within(menu).queryByText(NO_COLUMN)).toBeNull();
  });

  it("is in the preview of a formula in the computed column editor", async () => {
    const table = renderItems({ localeText: OWN_TEXT });

    await typeNewColumn(table, "=1/0");
    // The formula has no problem of its own, so the editor shows the preview.
    expect(isDisabled(saveButton())).toBe(false);

    expect(await screen.findByText("#DIV/0! X1")).toBeDefined();
    expect(screen.queryByText(DIVIDE_BY_ZERO, { exact: false })).toBeNull();
  });

  it("is in the problems of the computed column editor", async () => {
    const table = renderItems({ localeText: OWN_TEXT });

    await typeNewColumn(table, WRONG_COLUMN.formula);
    expect(isDisabled(saveButton())).toBe(true);

    expect(await screen.findByText("X1")).toBeDefined();
    expect(screen.queryByText(NO_COLUMN)).toBeNull();
  });
});

/** Writes the name of the reason, so a test sees what a place gives to the label. */
const REASON_NAME: Partial<DataTableLabels> = {
  formulaErrorText: (message, reason) => reason?.name ?? `app: ${message}`,
};

describe("the reason that `formulaErrorText` gets", () => {
  it("comes from the tooltip of a failed cell", async () => {
    const table = renderFailedCell({ localeText: REASON_NAME });

    const tooltip = await openCellTooltip(table);

    expect(tooltip.textContent).toBe("divideByZero");
  });

  it("comes from the mark and the menu of a computed column", async () => {
    const { user } = renderItems({
      initialState: { computedColumns: { model: [WRONG_COLUMN] } },
      localeText: REASON_NAME,
    });
    const mark = await screen.findByRole("img", {
      name: /^Computed column with a problem:/,
    });

    expect(mark.getAttribute("aria-label")).toBe(
      "Computed column with a problem: noColumn",
    );

    await user.click(
      screen.getByRole("button", { name: HEADER_LABELS.columnMenu("Sum") }),
    );
    const menu = await screen.findByRole("menu");

    expect(within(menu).getByText("noColumn")).toBeDefined();
  });

  it("comes from the preview of a formula", async () => {
    const table = renderItems({ localeText: REASON_NAME });

    await typeNewColumn(table, "=1/0");

    expect(await screen.findByText("#DIV/0! divideByZero")).toBeDefined();
  });

  it("comes from the problems of the computed column editor", async () => {
    const table = renderItems({ localeText: REASON_NAME });

    await typeNewColumn(table, WRONG_COLUMN.formula);

    expect(await screen.findByText("noColumn")).toBeDefined();
  });

  it("is null for the error of a function of the app in the preview", async () => {
    const table = renderItems({
      localeText: REASON_NAME,
      formulaFunctions: [
        {
          functionName: "RATE",
          minArgs: 0,
          maxArgs: 0,
          apply: () => {
            throw new Error("No rate");
          },
        },
      ],
    });

    await typeNewColumn(table, "=RATE()");

    expect(await screen.findByText("#ERROR! app: No rate")).toBeDefined();
  });

  it("is null for a value of the app that looks like a failed formula", async () => {
    const { user, api } = renderItems({
      columns: [
        PRICE,
        {
          field: "total",
          headerName: "Total",
          valueGetter: () => ({
            kind: "error",
            code: "#REF!",
            message: "Server text",
          }),
        },
      ],
      localeText: {
        formulaErrorText: (message, reason) => `${message} / ${String(reason)}`,
      },
    });
    const cell = api().getCellElement(1, "total");
    if (cell == null) throw new Error("There is no cell 1, total.");

    // A value that looks like a failed formula shows its code as the text of the cell.
    await user.hover(within(cell).getByText("#REF!"));
    const tooltip = await screen.findByRole("tooltip");

    expect(tooltip.textContent).toBe("Server text / null");
  });
});

describe("two problems with the same text in the computed column editor", () => {
  it("show once", async () => {
    const formula = "=missing+nothing";
    const table = renderItems({ localeText: OWN_TEXT });
    const { issues } = await table.api().validateComputedColumn({
      field: "sum",
      headerName: "Sum",
      formula,
      type: "number",
    });
    expect(issues).toHaveLength(2);

    await typeNewColumn(table, formula);
    expect(isDisabled(saveButton())).toBe(true);

    expect(await screen.findAllByText("X1")).toHaveLength(1);
  });
});

describe("the text of a formula error without `localeText`", () => {
  it("is the English message in the tooltip of a failed cell", async () => {
    const table = renderFailedCell();

    const tooltip = await openCellTooltip(table);

    expect(tooltip.textContent).toBe(DIVIDE_BY_ZERO);
  });
});
