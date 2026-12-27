import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Drink {
  id: string;
  name: string;
  price: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Drink>> = [
  { field: "name", headerName: "Drink" },
  { field: "price", headerName: "Price", type: "number", editable: true },
];

const DRINKS: ReadonlyArray<Drink> = [
  { id: "1", name: "Black coffee", price: 90 },
  { id: "2", name: "Mango shake", price: 140 },
  { id: "3", name: "Ginger tea", price: 80 },
];

export default function OwnStep() {
  const apiRef = useDataTableApiRef<Drink>();
  const raisePrices = () => {
    const api = apiRef.current;
    if (api == null) return;
    const before = [...api.getRowModels().values()];
    const after = before.map((row) => ({ ...row, price: row.price + 10 }));
    // Add the step first. A change of the rows removes a step that no longer fits them.
    api.history.add({
      undo: () => api.updateRows(before),
      redo: () => api.updateRows(after),
      isValid: () => true,
    });
    api.updateRows(after);
  };
  return (
    <DataTable
      label="Drinks"
      apiRef={apiRef}
      rows={DRINKS}
      columns={COLUMNS}
      showToolbar
      hideFooter
      toolbarActions={
        <Button size="small" variant="outlined" onClick={raisePrices}>
          Add 10 to each price
        </Button>
      }
    />
  );
}
