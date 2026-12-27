import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Person {
  id: string;
  name: string;
  role: string;
  city: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Full name" },
  { field: "role", headerName: "Role" },
  { field: "city" },
];

const PEOPLE: ReadonlyArray<Person> = [
  { id: "1", name: "Ana Cruz", role: "Designer", city: "Cebu" },
  { id: "2", name: "Ben Reyes", role: "Engineer", city: "Manila" },
  { id: "3", name: "Carla Santos", role: "Writer", city: "Davao" },
  { id: "4", name: "Dino Garcia", role: "Engineer", city: "Iloilo" },
];

export default function Basic() {
  return (
    <DataTable label="People" rows={PEOPLE} columns={COLUMNS} hideFooter />
  );
}
