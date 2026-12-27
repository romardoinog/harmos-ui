import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

import { Plus } from "lucide-react";

interface Guest {
  id: string;
  name: string;
  seats: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Guest>> = [
  { field: "name", headerName: "Guest", editable: true },
  { field: "seats", headerName: "Seats", type: "number", editable: true },
];

const GUESTS: ReadonlyArray<Guest> = [
  { id: "1", name: "Grace Ong", seats: 2 },
  { id: "2", name: "Hugo Ramos", seats: 4 },
];

export default function AddRow() {
  const apiRef = useDataTableApiRef<Guest>();
  const addGuest = () => {
    const id = crypto.randomUUID();
    apiRef.current?.updateRows([{ id, name: "", seats: 1 }]);
    apiRef.current?.startCellEditMode({ id, field: "name" });
  };
  return (
    <DataTable
      label="Guests"
      apiRef={apiRef}
      rows={GUESTS}
      columns={COLUMNS}
      showToolbar
      toolbarActions={
        <Button size="small" startIcon={<Plus />} onClick={addGuest}>
          Add guest
        </Button>
      }
    />
  );
}
