import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Laptop {
  id: string;
  model: string;
  user: string;
  office: string;
  age: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Laptop>> = [
  { field: "model", headerName: "Model" },
  { field: "user", headerName: "User" },
  { field: "office", headerName: "Office" },
  { field: "age", headerName: "Age in years", type: "number" },
];

const LAPTOPS: ReadonlyArray<Laptop> = [
  { id: "1", model: "Swift 14", user: "Ana", office: "Manila", age: 2 },
  { id: "2", model: "Nova 13", user: "Ben", office: "Cebu", age: 5 },
  { id: "3", model: "Swift 16", user: "Carla", office: "Manila", age: 1 },
  { id: "4", model: "Nova 15", user: "Dan", office: "Davao", age: 4 },
  { id: "5", model: "Swift 14", user: "Ella", office: "Cebu", age: 3 },
];

const START: DataTableInitialState = {
  sorting: { sortModel: [{ field: "age", sort: "desc" }] },
  columns: {
    columnVisibilityModel: { office: false },
    orderedFields: ["user", "model", "age", "office"],
  },
  density: "compact",
};

export default function StartState() {
  return (
    <DataTable
      label="Laptops"
      rows={LAPTOPS}
      columns={COLUMNS}
      initialState={START}
      showToolbar
      hideFooter
    />
  );
}
