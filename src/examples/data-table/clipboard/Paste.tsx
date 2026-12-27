import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Dish {
  id: string;
  name: string;
  price: number;
  portions: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Dish>> = [
  { field: "name", headerName: "Dish" },
  { field: "price", headerName: "Price", type: "number", editable: true },
  { field: "portions", headerName: "Portions", type: "number", editable: true },
];

const DISHES: ReadonlyArray<Dish> = [
  { id: "1", name: "Adobo", price: 180, portions: 20 },
  { id: "2", name: "Sinigang", price: 210, portions: 15 },
  { id: "3", name: "Pancit", price: 150, portions: 30 },
];

/** Two rows with two cells. A tab stands between the cells. */
const SAMPLE = "195\t25\n220\t18";

/** Stands for the request to your server. It returns the saved row. */
async function saveDish(dish: Dish): Promise<Dish> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return dish;
}

export default function Paste() {
  const [message, setMessage] = useState("Nothing pasted yet");
  return (
    <>
      <Button
        variant="outlined"
        onClick={() => navigator.clipboard.writeText(SAMPLE)}
      >
        Copy two rows
      </Button>
      <DataTable
        label="Dishes"
        rows={DISHES}
        columns={COLUMNS}
        cellSelection
        processRowUpdate={saveDish}
        onClipboardPasteEnd={({ newRows }) =>
          setMessage(`Changed rows: ${newRows.size}`)
        }
        hideFooter
      />
      <p role="status" className="text-sm text-muted">
        {message}
      </p>
    </>
  );
}
