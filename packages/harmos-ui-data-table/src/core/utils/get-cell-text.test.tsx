import { createRef } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ROOT_ROW_ID } from "../../features/rows/types";
import { GROUPING_FIELD } from "../../features/tree/types";
import { getFooterId } from "../../features/tree/utils/node-ids";
import { DataTable } from "../../index";
import { type DataTableApi } from "../../types/api";
import { type DataTableColumn } from "../../types/column";
import { type DataTableProps } from "../../types/props";

type Order = {
  id: number;
  product: string;
  status: string;
  placed: Date;
  amount: number;
  customer: { name: string };
  currency: { code: string };
};

const PLACED = new Date(2026, 0, 5);

const ORDERS: ReadonlyArray<Order> = [
  {
    id: 1,
    product: "Lamp",
    status: "open",
    placed: PLACED,
    amount: 10,
    customer: { name: "Ada" },
    currency: { code: "EUR" },
  },
  {
    id: 2,
    product: "Lamp",
    status: "open",
    placed: PLACED,
    amount: 20,
    customer: { name: "Bo" },
    currency: { code: "EUR" },
  },
];

// The row is typed as a whole `Order`, so the formatter throws in a row that the table makes.
const withCustomer = (value: unknown, row: Order) =>
  `${String(value)} for ${row.customer.name}`;

const PRODUCT: DataTableColumn<Order> = {
  field: "product",
  valueFormatter: withCustomer,
};

const AMOUNT: DataTableColumn<Order> = {
  field: "amount",
  type: "number",
  valueFormatter: (value: unknown, row: Order) =>
    `${String(value)} ${row.currency.code}`,
};

afterEach(cleanup);

function renderOrders(props: Partial<DataTableProps<Order>>) {
  const apiRef = createRef<DataTableApi<Order>>();
  render(
    <DataTable<Order>
      label="Orders"
      rows={ORDERS}
      columns={[PRODUCT]}
      apiRef={apiRef}
      defaultGroupingExpansionDepth={-1}
      // The cell of a group then holds only its text.
      groupingColDef={{ hideDescendantCount: true }}
      {...props}
    />,
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("apiRef is empty");
    return apiRef.current;
  };
  const cellText = (id: number | string, field: string) => {
    const cell = api().getCellElement(id, field);
    if (cell == null) throw new Error(`no cell ${id} ${field}`);
    return cell.textContent;
  };
  /** The id of the group that holds the first order. */
  const groupId = () => {
    const parentId = api().getRowNode(1)?.parentId;
    if (parentId == null || parentId === ROOT_ROW_ID) {
      throw new Error("The first order is in no group.");
    }
    return parentId;
  };
  return { api, cellText, groupId };
}

describe("a valueFormatter that reads a nested field of the row", () => {
  it("leaves the plain key in a group and formats the rows of the app", () => {
    const { cellText, groupId } = renderOrders({
      rowGroupingModel: ["product"],
    });

    expect(cellText(groupId(), GROUPING_FIELD)).toBe("Lamp");
    expect(cellText(1, "product")).toBe("Lamp for Ada");
    expect(cellText(2, "product")).toBe("Lamp for Bo");
  });

  it("keeps the table on the page when a person groups by its column", () => {
    const { api, cellText, groupId } = renderOrders({});
    expect(cellText(1, "product")).toBe("Lamp for Ada");

    act(() => api().setRowGroupingModel(["product"]));

    expect(cellText(groupId(), GROUPING_FIELD)).toBe("Lamp");
    expect(cellText(1, "product")).toBe("Lamp for Ada");
  });

  it.each<{ name: string; column: DataTableColumn<Order>; text: string }>([
    {
      name: "the label of the option for a singleSelect",
      column: {
        field: "status",
        type: "singleSelect",
        valueOptions: [{ value: "open", label: "Waiting for payment" }],
      },
      text: "Waiting for payment",
    },
    {
      name: "the formatted date for a date",
      column: { field: "placed", type: "date" },
      text: new Intl.DateTimeFormat().format(PLACED),
    },
  ])("shows $name in a group", ({ column, text }) => {
    const { cellText, groupId } = renderOrders({
      columns: [{ ...column, valueFormatter: withCustomer }],
      rowGroupingModel: [column.field],
    });

    expect(cellText(groupId(), GROUPING_FIELD)).toBe(text);
  });

  it("shows the plain sum in the row of a group", () => {
    const { cellText, groupId } = renderOrders({
      columns: [{ field: "product" }, AMOUNT],
      rowGroupingModel: ["product"],
      aggregationModel: { amount: "sum" },
    });

    expect(cellText(groupId(), "amount")).toBe("30");
    expect(cellText(1, "amount")).toBe("10 EUR");
  });

  it("shows the plain sum in the row of totals", () => {
    const { cellText } = renderOrders({
      columns: [{ field: "product" }, AMOUNT],
      aggregationModel: { amount: "sum" },
    });

    expect(cellText(getFooterId(ROOT_ROW_ID), "amount")).toBe("30");
    expect(cellText(1, "amount")).toBe("10 EUR");
  });
});

describe("a valueFormatter that reads only the value", () => {
  it("still formats the key of a group", () => {
    const { cellText, groupId } = renderOrders({
      columns: [
        { field: "product", valueFormatter: (value) => `<${String(value)}>` },
      ],
      rowGroupingModel: ["product"],
    });

    expect(cellText(groupId(), GROUPING_FIELD)).toBe("<Lamp>");
  });
});

describe("a valueFormatter that throws for a row of the app", () => {
  it("still throws out of getCellParams", () => {
    const { api } = renderOrders({
      columns: [
        { field: "product" },
        {
          // Hidden, so only the call below reads the cell.
          field: "amount",
          type: "number",
          valueFormatter: () => {
            throw new Error("no rate for EUR");
          },
        },
      ],
      columnVisibilityModel: { amount: false },
    });

    expect(() => api().getCellParams(1, "amount")).toThrow("no rate for EUR");
  });
});
