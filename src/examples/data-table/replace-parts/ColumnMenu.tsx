import { MenuItem } from "@romardoinog/harmos-ui";
import {
  ColumnMenuItems,
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  useDataTable,
} from "@romardoinog/harmos-ui-data-table";

import { Copy } from "lucide-react";

interface Contact {
  id: string;
  name: string;
  phone: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Contact>> = [
  { field: "name", headerName: "Name" },
  { field: "phone", headerName: "Phone" },
];

const CONTACTS: ReadonlyArray<Contact> = [
  { id: "1", name: "Ana Cruz", phone: "555 0101" },
  { id: "2", name: "Ben Reyes", phone: "555 0102" },
  { id: "3", name: "Carla Lim", phone: "555 0103" },
  { id: "4", name: "Dan Garcia", phone: "555 0104" },
];

function ContactMenu({ field }: { field: string }) {
  const api = useDataTable();

  async function copyColumn() {
    const values: Array<string> = [];
    for (const id of api.getAllRowIds()) {
      values.push(String(api.getCellValue(id, field) ?? ""));
    }
    await navigator.clipboard.writeText(values.join("\n"));
  }

  return (
    <>
      <MenuItem icon={<Copy />} onClick={copyColumn}>
        Copy this column
      </MenuItem>
      <ColumnMenuItems field={field} />
    </>
  );
}

const SLOTS: DataTableSlots = { columnMenu: ContactMenu };

export default function ColumnMenu() {
  return (
    <DataTable
      label="Contacts"
      rows={CONTACTS}
      columns={COLUMNS}
      slots={SLOTS}
      layout="table"
      hideFooter
    />
  );
}
