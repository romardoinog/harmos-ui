import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type DataSource } from "../../../features/data-source/types";
import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableProps } from "../../../types/props";

const PEOPLE = [{ id: 1, name: "Alice", age: 30 }];

const COLUMNS = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" as const },
];

const DATA_SOURCE: DataSource = {
  getRows: vi.fn(() => Promise.resolve({ rows: PEOPLE, rowCount: 1 })),
};

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps>) {
  render(<DataTable label="People" columns={COLUMNS} showToolbar {...props} />);
}

const queryButton = (name: string) => screen.queryByRole("button", { name });

describe("Pivot in the toolbar and server pagination", () => {
  it("is gone without a data source, and the computed column stays", () => {
    renderTable({ rows: PEOPLE, rowCount: 10, paginationMode: "server" });

    expect(queryButton(PANELS_LABELS.pivot)).toBeNull();
    expect(queryButton(HEADER_LABELS.addComputedColumn)).not.toBeNull();
  });

  it.each<{ name: string; props: Partial<DataTableProps> }>([
    { name: "the client mode", props: { rows: PEOPLE } },
    {
      name: "a data source",
      props: { dataSource: DATA_SOURCE, paginationMode: "server" },
    },
  ])("stays with $name", ({ props }) => {
    renderTable(props);

    expect(queryButton(PANELS_LABELS.pivot)).not.toBeNull();
  });
});
