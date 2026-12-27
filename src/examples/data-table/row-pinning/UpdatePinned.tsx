import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Sale {
  id: string;
  drink: string;
  cups: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Sale>> = [
  { field: "drink", headerName: "Drink" },
  { field: "cups", headerName: "Cups", type: "number" },
];

const SALES: ReadonlyArray<Sale> = [
  { id: "coffee", drink: "Coffee", cups: 12 },
  { id: "tea", drink: "Tea", cups: 5 },
  { id: "cocoa", drink: "Cocoa", cups: 3 },
];

const PINNED_ROWS = { bottom: [{ id: "all", drink: "All drinks", cups: 20 }] };

export default function UpdatePinned() {
  const apiRef = useDataTableApiRef<Sale>();

  function sellCoffee() {
    const api = apiRef.current;
    if (api == null) return;
    const updates = ["coffee", "all"].map((id) => ({
      id,
      cups: (api.getRow(id)?.cups ?? 0) + 1,
    }));
    api.updateRows(updates);
  }

  return (
    <>
      <Button variant="contained" onClick={sellCoffee}>
        Sell a coffee
      </Button>
      <DataTable
        label="Drinks"
        apiRef={apiRef}
        rows={SALES}
        columns={COLUMNS}
        pinnedRows={PINNED_ROWS}
        hideFooter
      />
    </>
  );
}
