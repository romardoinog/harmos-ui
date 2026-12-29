import { useState } from "react";
import { Alert } from "@romardoinog/harmos-ui";
import {
  type DataSource,
  type DataSourceError,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Printer {
  id: string;
  name: string;
  floor: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Printer>> = [
  { field: "name", headerName: "Printer" },
  { field: "floor", headerName: "Floor", type: "number" },
];

const PRINTERS: ReadonlyArray<Printer> = [
  { id: "1", name: "Reception", floor: 1 },
  { id: "2", name: "Design team", floor: 2 },
  { id: "3", name: "Meeting room", floor: 3 },
];

let isServerBusy = true;

/** Stands for a server that fails first, and answers when a person tries again. */
const PRINTER_SOURCE: DataSource<Printer> = {
  async getRows() {
    const isBusy = isServerBusy;
    await new Promise((resolve) => setTimeout(resolve, 600));
    isServerBusy = !isBusy;
    if (isBusy) throw new Error("The server is busy.");
    return { rows: PRINTERS, rowCount: PRINTERS.length };
  },
};

export default function Errors() {
  const [message, setMessage] = useState<string | null>(null);

  function showError({ cause }: DataSourceError) {
    setMessage(cause instanceof Error ? cause.message : "Unknown problem");
  }

  return (
    <>
      <DataTable
        label="Printers"
        dataSource={PRINTER_SOURCE}
        loadingRowCount={3}
        onDataSourceError={showError}
        columns={COLUMNS}
        disableColumnSorting
        disableColumnFilter
        hideFooter
      />
      {message == null ? null : (
        <Alert severity="info" onClose={() => setMessage(null)}>
          The app received this error: {message}
        </Alert>
      )}
    </>
  );
}
