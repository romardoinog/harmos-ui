import { Pagination } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  useDataTable,
  useDataTableValue,
} from "@romardoinog/harmos-ui-data-table";

interface Recipe {
  id: string;
  name: string;
  minutes: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Recipe>> = [
  { field: "name", headerName: "Recipe" },
  { field: "minutes", headerName: "Minutes", type: "number" },
];

const RECIPES: ReadonlyArray<Recipe> = [
  { id: "1", name: "Chicken adobo", minutes: 50 },
  { id: "2", name: "Garlic rice", minutes: 15 },
  { id: "3", name: "Sour soup", minutes: 70 },
  { id: "4", name: "Mango salad", minutes: 10 },
  { id: "5", name: "Grilled fish", minutes: 35 },
  { id: "6", name: "Noodles with egg", minutes: 25 },
  { id: "7", name: "Coconut cake", minutes: 90 },
];

function RecipeFooter() {
  const api = useDataTable();
  const page = useDataTableValue((state) => state.paginationModel.page);
  const pageCount = useDataTableValue((_state, table) =>
    Math.ceil(table.getRowCount() / table.getPaginationModel().pageSize),
  );
  return (
    <Pagination
      aria-label="Pages of recipes"
      page={page + 1}
      count={pageCount}
      onChange={(nextPage) => api.setPage(nextPage - 1)}
      className="flex justify-center"
    />
  );
}

const SLOTS: DataTableSlots = { footer: RecipeFooter };

export default function OwnFooter() {
  return (
    <DataTable
      label="Recipes"
      rows={RECIPES}
      columns={COLUMNS}
      slots={SLOTS}
      pageSizeOptions={[3]}
      initialState={{
        pagination: { paginationModel: { page: 0, pageSize: 3 } },
      }}
    />
  );
}
