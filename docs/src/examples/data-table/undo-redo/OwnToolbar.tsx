import {
  DataTable,
  type DataTableColumn,
  RedoButton,
  Toolbar,
  ToolbarButton,
  UndoButton,
  useDataTable,
  useDataTableValue,
} from "@romardoinog/harmos-ui-data-table";

interface Ingredient {
  id: string;
  name: string;
  grams: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Ingredient>> = [
  { field: "name", headerName: "Ingredient", editable: true },
  { field: "grams", headerName: "Grams", type: "number", editable: true },
];

const INGREDIENTS: ReadonlyArray<Ingredient> = [
  { id: "1", name: "Rice", grams: 300 },
  { id: "2", name: "Coconut milk", grams: 250 },
  { id: "3", name: "Ginger", grams: 20 },
];

function HistoryToolbar() {
  const api = useDataTable();
  const count = useDataTableValue((state) => state.undoSteps.length);
  return (
    <Toolbar>
      <UndoButton>Undo</UndoButton>
      <RedoButton>Redo</RedoButton>
      <ToolbarButton disabled={count === 0} onClick={() => api.history.clear()}>
        Keep all changes
      </ToolbarButton>
      <span className="ms-auto text-sm text-muted">Changes: {count}</span>
    </Toolbar>
  );
}

const SLOTS = { toolbar: HistoryToolbar } as const;

export default function OwnToolbar() {
  return (
    <DataTable
      label="Ingredients"
      rows={INGREDIENTS}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      hideFooter
    />
  );
}
