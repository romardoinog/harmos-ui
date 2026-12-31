import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Seller {
  id: string;
  name: string;
  sales: number;
  target: number;
  bonus: number | string;
  note: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Seller>> = [
  { field: "name", headerName: "Name" },
  { field: "sales", headerName: "Sales", type: "number", editable: true },
  { field: "target", headerName: "Target", type: "number", editable: true },
  {
    field: "bonus",
    headerName: "Bonus",
    type: "number",
    editable: true,
    allowFormulas: true,
  },
  {
    field: "note",
    headerName: "Note",
    editable: true,
    allowFormulas: true,
    width: 220,
  },
];

const PEOPLE = [
  { id: "1", name: "Ana", sales: 82500, target: 80000 },
  { id: "2", name: "Ben", sales: 61200, target: 75000 },
  { id: "3", name: "Carla", sales: 97340, target: 90000 },
] as const;

const SELLERS: ReadonlyArray<Seller> = PEOPLE.map((person) => ({
  ...person,
  bonus: "=IF(sales > target, ROUND(sales * 0.05, 0), 0)",
  note: '=CONCAT(name, ": ", ROUND(sales / target * 100, 0), "% of the target")',
}));

export default function Functions() {
  return (
    <DataTable label="Sellers" rows={SELLERS} columns={COLUMNS} hideFooter />
  );
}
