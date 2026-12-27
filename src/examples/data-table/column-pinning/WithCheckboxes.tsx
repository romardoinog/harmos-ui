import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Applicant {
  id: string;
  name: string;
  position: string;
  city: string;
  experience: number;
  available: string;
}

const INITIAL_STATE: DataTableInitialState = {
  pinnedColumns: { start: ["name"] },
};

const COLUMNS: ReadonlyArray<DataTableColumn<Applicant>> = [
  { field: "name", headerName: "Name", width: 180 },
  { field: "position", headerName: "Position", width: 220 },
  { field: "city", headerName: "City", width: 180 },
  {
    field: "experience",
    headerName: "Years of work",
    type: "number",
    width: 160,
  },
  { field: "available", headerName: "Can start in", width: 180 },
];

const APPLICANTS: ReadonlyArray<Applicant> = [
  {
    id: "1",
    name: "Ana Cruz",
    position: "Product designer",
    city: "Cebu",
    experience: 6,
    available: "June",
  },
  {
    id: "2",
    name: "Ben Reyes",
    position: "Data engineer",
    city: "Manila",
    experience: 3,
    available: "April",
  },
  {
    id: "3",
    name: "Carla Santos",
    position: "Product designer",
    city: "Davao",
    experience: 9,
    available: "May",
  },
];

export default function WithCheckboxes() {
  return (
    <DataTable
      label="Applicants"
      rows={APPLICANTS}
      columns={COLUMNS}
      initialState={INITIAL_STATE}
      checkboxSelection
      hideFooter
    />
  );
}
