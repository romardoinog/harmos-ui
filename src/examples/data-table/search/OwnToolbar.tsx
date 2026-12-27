import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  QuickFilter,
  Toolbar,
} from "@romardoinog/harmos-ui-data-table";

interface Recipe {
  id: string;
  name: string;
  mainPart: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Recipe>> = [
  { field: "name", headerName: "Recipe" },
  { field: "mainPart", headerName: "Main ingredient" },
  { field: "minutes", headerName: "Minutes", type: "number" },
];

const RECIPES: ReadonlyArray<Recipe> = [
  { id: "1", name: "Chicken adobo", mainPart: "Chicken", minutes: 60 },
  { id: "2", name: "Tomato soup", mainPart: "Tomato", minutes: 25 },
  { id: "3", name: "Garlic rice", mainPart: "Rice", minutes: 15 },
  { id: "4", name: "Chicken salad", mainPart: "Chicken", minutes: 20 },
];

function SearchToolbar() {
  return (
    <Toolbar>
      <QuickFilter placeholder="Find a recipe" className="w-full max-w-sm" />
    </Toolbar>
  );
}

const SLOTS: DataTableSlots = { toolbar: SearchToolbar };

export default function OwnToolbar() {
  return (
    <DataTable
      label="Recipes"
      rows={RECIPES}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      hideFooter
    />
  );
}
