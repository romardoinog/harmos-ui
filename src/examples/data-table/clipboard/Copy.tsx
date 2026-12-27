import { useState } from "react";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Address {
  id: string;
  name: string;
  street: string;
  city: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Address>> = [
  { field: "name", headerName: "Name" },
  { field: "street", headerName: "Street" },
  { field: "city", headerName: "City" },
];

const ADDRESSES: ReadonlyArray<Address> = [
  { id: "1", name: "Ana Cruz", street: "12 Mabini Street", city: "Manila" },
  { id: "2", name: "Ben Reyes", street: "48 Rizal Avenue", city: "Makati" },
  { id: "3", name: "Carla Santos", street: "7 Luna Road", city: "Cebu" },
];

export default function Copy() {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  return (
    <>
      <DataTable
        label="Addresses"
        rows={ADDRESSES}
        columns={COLUMNS}
        cellSelection
        onClipboardCopy={setCopiedText}
        hideFooter
      />
      <pre className="w-full overflow-x-auto rounded-2xl bg-panel p-3 text-xs">
        {copiedText ?? "Nothing copied yet"}
      </pre>
    </>
  );
}
