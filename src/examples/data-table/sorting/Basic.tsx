import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Employee {
  id: string;
  name: string;
  team: string;
  startedOn: Date;
  phone: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Employee>> = [
  { field: "name", headerName: "Name" },
  { field: "team", headerName: "Team" },
  { field: "startedOn", headerName: "First day", type: "date" },
  { field: "phone", headerName: "Phone", sortable: false },
];

const EMPLOYEES: ReadonlyArray<Employee> = [
  {
    id: "1",
    name: "Lea Navarro",
    team: "Support",
    startedOn: new Date(2021, 3, 12),
    phone: "0917 555 0101",
  },
  {
    id: "2",
    name: "Marco Lim",
    team: "Design",
    startedOn: new Date(2024, 8, 2),
    phone: "0917 555 0102",
  },
  {
    id: "3",
    name: "Nina Dizon",
    team: "Sales",
    startedOn: new Date(2019, 0, 7),
    phone: "0917 555 0103",
  },
  {
    id: "4",
    name: "Oscar Tan",
    team: "Design",
    startedOn: new Date(2022, 10, 21),
    phone: "0917 555 0104",
  },
];

const NEWEST_FIRST: DataTableInitialState = {
  sorting: { sortModel: [{ field: "startedOn", sort: "desc" }] },
};

export default function Basic() {
  return (
    <DataTable
      label="Employees"
      rows={EMPLOYEES}
      columns={COLUMNS}
      initialState={NEWEST_FIRST}
      hideFooter
    />
  );
}
