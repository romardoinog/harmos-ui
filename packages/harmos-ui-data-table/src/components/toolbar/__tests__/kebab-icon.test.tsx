import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { type PivotModel } from "../../../features/pivoting/types";
import { ActionsCell, ActionsCellItem, DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { ROWS_LABELS } from "../../../labels/rows";
import { type DataTableColumn } from "../../../types/column";

import { KebabIcon } from "../icons";

type Sale = { id: number; product: string; region: string };

const SALES: ReadonlyArray<Sale> = [{ id: 1, product: "Tea", region: "North" }];

const COLUMNS: ReadonlyArray<DataTableColumn<Sale>> = [
  { field: "product", headerName: "Product" },
  { field: "region", headerName: "Region" },
];

afterEach(cleanup);

function getKebabDrawing() {
  const { container, unmount } = render(<KebabIcon />);
  const drawing = container.querySelector("svg")?.innerHTML;
  unmount();
  if (drawing === undefined || drawing === "") {
    throw new Error("KebabIcon draws nothing");
  }
  return drawing;
}

function expectKebab(name: string) {
  const icons = screen.getByRole("button", { name }).querySelectorAll("svg");

  expect(icons).toHaveLength(1);
  expect(icons[0]?.innerHTML).toBe(getKebabDrawing());
  expect(icons[0]?.classList.contains("rotate-90")).toBe(false);
}

function renderPivot(model: Partial<PivotModel> = {}) {
  render(
    <DataTable
      label="Sales"
      rows={SALES}
      columns={COLUMNS}
      showToolbar
      initialState={{
        openPanel: "pivot",
        pivoting: {
          model: { rows: [], columns: [], values: [], ...model },
        },
      }}
    />,
  );
}

describe("KebabIcon", () => {
  it("draws three dots one above the other", () => {
    const { container } = render(<KebabIcon />);
    const path = container.querySelector("path")?.getAttribute("d") ?? "";

    const starts = [...path.matchAll(/M\s*(-?[\d.]+)[\s,]*(-?[\d.]+)/g)];

    expect(path.match(/m/gi)).toHaveLength(3);
    expect(starts.map((start) => Number(start[1]))).toEqual([12, 12, 12]);
    expect(new Set(starts.map((start) => Number(start[2]))).size).toBe(3);
  });
});

describe("icon of a menu button", () => {
  it.each(["table", "cards"] as const)(
    "is the kebab on the column menu in the %s layout",
    (layout) => {
      render(
        <DataTable
          label="Sales"
          rows={SALES}
          columns={COLUMNS}
          layout={layout}
        />,
      );

      expectKebab(HEADER_LABELS.columnMenu("Product"));
    },
  );

  it("is the kebab on the menu of the actions of a row", () => {
    const columns: ReadonlyArray<DataTableColumn<Sale>> = [
      ...COLUMNS,
      {
        field: "actions",
        type: "actions",
        renderCell: (params) => (
          <ActionsCell {...params}>
            <ActionsCellItem
              label="Delete"
              icon={<span aria-hidden="true">*</span>}
              showInMenu
            />
          </ActionsCell>
        ),
      },
    ];
    render(<DataTable label="Sales" rows={SALES} columns={columns} />);

    expectKebab(ROWS_LABELS.moreActions);
  });

  it.each<{ state: string; model: Partial<PivotModel> }>([
    { state: "an unused", model: {} },
    { state: "a used", model: { rows: [{ field: "product" }] } },
  ])("is the kebab on the menu of $state pivot field", async ({ model }) => {
    renderPivot(model);
    // The panel loads its code at the first use.
    await screen.findByRole("button", {
      name: PANELS_LABELS.pivotFieldMenu("Product"),
    });

    expectKebab(PANELS_LABELS.pivotFieldMenu("Product"));
  });
});
