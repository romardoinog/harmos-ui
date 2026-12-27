import {
  DataTable,
  type DataTableColumn,
  type GroupingColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Employee {
  id: string;
  name: string;
  role: string;
  /** From the top of the company down to the direct manager. */
  managers: ReadonlyArray<string>;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Employee>> = [
  { field: "role", headerName: "Role" },
];

const PERSON_COLUMN: GroupingColumn<Employee> = { headerName: "Person" };

const EMPLOYEES: ReadonlyArray<Employee> = [
  { id: "1", name: "Ana", role: "Director", managers: [] },
  { id: "2", name: "Ben", role: "Head of sales", managers: ["Ana"] },
  { id: "3", name: "Carla", role: "Seller", managers: ["Ana", "Ben"] },
  { id: "4", name: "Dan", role: "Seller", managers: ["Ana", "Ben"] },
  { id: "5", name: "Ella", role: "Head of design", managers: ["Ana"] },
  { id: "6", name: "Felix", role: "Designer", managers: ["Ana", "Ella"] },
];

const getPath = ({ managers, name }: Employee) => [...managers, name];

export default function Team() {
  return (
    <DataTable
      label="Team"
      rows={EMPLOYEES}
      columns={COLUMNS}
      treeData
      getTreeDataPath={getPath}
      groupingColDef={PERSON_COLUMN}
      defaultGroupingExpansionDepth={-1}
      hideFooter
    />
  );
}
