import {
  type ColumnGroup,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Branch {
  id: string;
  name: string;
  foodCash: number;
  foodCard: number;
  drinksCash: number;
  drinksCard: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Branch>> = [
  { field: "name", headerName: "Branch" },
  { field: "foodCash", headerName: "Food, cash", type: "number" },
  { field: "foodCard", headerName: "Food, card", type: "number" },
  { field: "drinksCash", headerName: "Drinks, cash", type: "number" },
  { field: "drinksCard", headerName: "Drinks, card", type: "number" },
];

const GROUPS: ReadonlyArray<ColumnGroup> = [
  {
    groupId: "sales",
    headerName: "Sales of today",
    children: [
      {
        groupId: "food",
        headerName: "Food",
        children: [{ field: "foodCash" }, { field: "foodCard" }],
      },
      {
        groupId: "drinks",
        headerName: "Drinks",
        children: [{ field: "drinksCash" }, { field: "drinksCard" }],
      },
    ],
  },
];

const BRANCHES: ReadonlyArray<Branch> = [
  {
    id: "1",
    name: "Harbour",
    foodCash: 8200,
    foodCard: 14100,
    drinksCash: 3900,
    drinksCard: 5200,
  },
  {
    id: "2",
    name: "Station",
    foodCash: 12750,
    foodCard: 9300,
    drinksCash: 6100,
    drinksCard: 4450,
  },
  {
    id: "3",
    name: "University",
    foodCash: 4300,
    foodCard: 17800,
    drinksCash: 2250,
    drinksCard: 9700,
  },
];

export default function Nested() {
  return (
    <DataTable
      label="Sales per branch"
      rows={BRANCHES}
      columns={COLUMNS}
      columnGroupingModel={GROUPS}
      columnGroupHeaderHeight={34}
      hideFooter
    />
  );
}
