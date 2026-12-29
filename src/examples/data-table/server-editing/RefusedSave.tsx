import { useMemo, useState } from "react";
import { Alert } from "@romardoinog/harmos-ui";
import {
  type DataSource,
  type DataSourceError,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Booking {
  id: string;
  guest: string;
  nights: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Booking>> = [
  { field: "guest", headerName: "Guest" },
  { field: "nights", headerName: "Nights", type: "number", editable: true },
];

const FIRST_BOOKINGS: ReadonlyArray<Booking> = [
  { id: "1", guest: "Lea Navarro", nights: 2 },
  { id: "2", guest: "Marco Lim", nights: 5 },
  { id: "3", guest: "Nina Dizon", nights: 1 },
];

/** Stands for your server, which accepts at most 14 nights. */
function createBookingSource(onSave: () => void): DataSource<Booking> {
  const bookings = new Map(FIRST_BOOKINGS.map((item) => [item.id, item]));
  return {
    async getRows() {
      await new Promise((resolve) => setTimeout(resolve, 600));
      return { rows: [...bookings.values()], rowCount: bookings.size };
    },
    async updateRow({ updatedRow }) {
      onSave();
      await new Promise((resolve) => setTimeout(resolve, 600));
      if (updatedRow.nights > 14) {
        throw new Error("A guest can stay 14 nights at most.");
      }
      bookings.set(updatedRow.id, updatedRow);
      return updatedRow;
    },
  };
}

export default function RefusedSave() {
  const [message, setMessage] = useState<string | null>(null);
  const dataSource = useMemo(
    () => createBookingSource(() => setMessage(null)),
    [],
  );

  function showError({ type, cause }: DataSourceError) {
    if (type !== "updateRow") return;
    setMessage(cause instanceof Error ? cause.message : "Unknown problem");
  }

  return (
    <>
      <DataTable
        label="Bookings"
        dataSource={dataSource}
        loadingRowCount={3}
        onDataSourceError={showError}
        columns={COLUMNS}
        disableColumnSorting
        disableColumnFilter
        hideFooter
      />
      {message == null ? null : <Alert severity="error">{message}</Alert>}
    </>
  );
}
