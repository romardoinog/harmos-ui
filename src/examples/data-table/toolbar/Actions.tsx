import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

import { Plus } from "lucide-react";

interface Guest {
  id: number;
  name: string;
  table: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Guest>> = [
  { field: "name", headerName: "Guest" },
  { field: "table", headerName: "Table", type: "number" },
];

const GUESTS: ReadonlyArray<Guest> = [
  { id: 1, name: "Ana Cruz", table: 4 },
  { id: 2, name: "Ben Reyes", table: 1 },
  { id: 3, name: "Carla Lim", table: 4 },
  { id: 4, name: "Dan Garcia", table: 2 },
];

export default function Actions() {
  const [guests, setGuests] = useState(GUESTS);

  function addGuest() {
    setGuests((current) => {
      const id = current.length + 1;
      return [...current, { id, name: `Guest ${id}`, table: 1 }];
    });
  }

  return (
    <DataTable
      label="Guests"
      rows={guests}
      columns={COLUMNS}
      showToolbar
      toolbarActions={
        <Button
          variant="contained"
          size="small"
          startIcon={<Plus />}
          onClick={addGuest}
        >
          Add a guest
        </Button>
      }
      hideFooter
    />
  );
}
