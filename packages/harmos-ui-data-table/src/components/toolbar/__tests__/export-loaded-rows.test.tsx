import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { type DataSource } from "../../../features/data-source/types";
import {
  DataTable,
  ExportCsvTrigger,
  ExportExcelTrigger,
  ExportPrintTrigger,
  Toolbar,
} from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableProps } from "../../../types/props";

const PEOPLE = [{ id: 1, name: "Alice" }];

const COLUMNS = [{ field: "name", headerName: "Name" }];

const DATA_SOURCE: DataSource = {
  getRows: () => Promise.resolve({ rows: PEOPLE, rowCount: 1 }),
};

afterEach(cleanup);

/** Renders the table and waits for its rows. */
async function renderTable(props: Partial<DataTableProps>) {
  render(<DataTable label="People" columns={COLUMNS} showToolbar {...props} />);
  await screen.findByText("Alice");
}

async function openExportMenu() {
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: PANELS_LABELS.export }));
  const items = await screen.findAllByRole("menuitem");
  return items.map((item) => item.textContent);
}

function CsvToolbar() {
  return (
    <Toolbar>
      <ExportCsvTrigger />
    </Toolbar>
  );
}

function ExcelToolbar() {
  return (
    <Toolbar>
      <ExportExcelTrigger />
    </Toolbar>
  );
}

function PrintToolbar() {
  return (
    <Toolbar>
      <ExportPrintTrigger />
    </Toolbar>
  );
}

describe("export menu", () => {
  it("names the loaded rows in a table with a data source", async () => {
    await renderTable({ dataSource: DATA_SOURCE });

    const texts = await openExportMenu();

    expect(texts).toHaveLength(3);
    expect(texts).toEqual(
      expect.arrayContaining([
        "Download loaded rows as CSV",
        "Download loaded rows as Excel",
        "Print loaded rows",
      ]),
    );
    expect(texts).not.toContain("Download as CSV");
  });

  it("keeps the full export names in a table with rows", async () => {
    await renderTable({ rows: PEOPLE });

    const texts = await openExportMenu();

    expect(texts).toHaveLength(3);
    expect(texts).toEqual(
      expect.arrayContaining(["Download as CSV", "Download as Excel", "Print"]),
    );
  });
});

describe("export triggers in a table with a data source", () => {
  it.each([
    { slot: CsvToolbar, name: "Download loaded rows as CSV" },
    { slot: ExcelToolbar, name: "Download loaded rows as Excel" },
    { slot: PrintToolbar, name: "Print loaded rows" },
  ])("has the accessible name $name", async ({ slot, name }) => {
    await renderTable({
      dataSource: DATA_SOURCE,
      slots: { toolbar: slot },
    });

    const toolbar = within(screen.getByRole("toolbar"));
    const trigger = toolbar.getByRole("button");

    expect(trigger.textContent).toBe(name);
    expect(toolbar.getByRole("button", { name })).toBe(trigger);
  });
});
