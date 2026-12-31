import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  type CellParams,
  type DataSource,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Parcel {
  id: string;
  receiver: string;
  status: string;
}

function SendButton({ id, row, api, tabIndex }: CellParams<Parcel>) {
  const [isSaving, setIsSaving] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  async function send() {
    setIsSaving(true);
    try {
      await api.saveCellValues(id, { status: "Sent" });
      setHasFailed(false);
    } catch {
      setHasFailed(true);
    }
    setIsSaving(false);
  }

  return (
    <Button
      size="small"
      tabIndex={tabIndex}
      loading={isSaving}
      disabled={row.status === "Sent"}
      aria-label={
        hasFailed
          ? `Try again to send the parcel of ${row.receiver}`
          : `Send the parcel of ${row.receiver}`
      }
      onClick={send}
    >
      {hasFailed ? "Try again" : "Send"}
    </Button>
  );
}

const COLUMNS: ReadonlyArray<DataTableColumn<Parcel>> = [
  { field: "receiver", headerName: "Receiver" },
  { field: "status", headerName: "Status" },
  {
    field: "send",
    headerName: "Send",
    type: "custom",
    renderCell: (params) => <SendButton {...params} />,
  },
];

let parcels: ReadonlyArray<Parcel> = [
  { id: "1", receiver: "Dennis Yap", status: "Packed" },
  { id: "2", receiver: "Elena Torres", status: "Sent" },
  { id: "3", receiver: "Fe Mercado", status: "Packed" },
];

/** Stands for your server. */
const PARCEL_SOURCE: DataSource<Parcel> = {
  async getRows() {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return { rows: parcels, rowCount: parcels.length };
  },
  async updateRow({ rowId, updatedRow }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    parcels = parcels.map((parcel) =>
      parcel.id === rowId ? updatedRow : parcel,
    );
    return updatedRow;
  },
};

export default function FromCode() {
  return (
    <DataTable
      label="Parcels"
      dataSource={PARCEL_SOURCE}
      loadingRowCount={3}
      columns={COLUMNS}
      disableColumnSorting
      disableColumnFilter
      hideFooter
    />
  );
}
