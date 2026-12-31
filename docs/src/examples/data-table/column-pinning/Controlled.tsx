import { useState } from "react";
import { FormControlLabel, Switch } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type PinnedColumnsModel,
} from "@romardoinog/harmos-ui-data-table";

interface Employee {
  id: string;
  name: string;
  team: string;
  office: string;
  email: string;
  phone: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Employee>> = [
  { field: "team", headerName: "Team", width: 160 },
  { field: "name", headerName: "Name", width: 180 },
  { field: "office", headerName: "Office", width: 180 },
  { field: "email", headerName: "Email", width: 220 },
  { field: "phone", headerName: "Phone", width: 180 },
];

const EMPLOYEES: ReadonlyArray<Employee> = [
  {
    id: "1",
    name: "Ana Cruz",
    team: "Design",
    office: "Cebu",
    email: "ana@example.com",
    phone: "0900 000 0001",
  },
  {
    id: "2",
    name: "Ben Reyes",
    team: "Finance",
    office: "Manila",
    email: "ben@example.com",
    phone: "0900 000 0002",
  },
  {
    id: "3",
    name: "Carla Santos",
    team: "Support",
    office: "Davao",
    email: "carla@example.com",
    phone: "0900 000 0003",
  },
];

export default function Controlled() {
  const [pinned, setPinned] = useState<PinnedColumnsModel>({ start: ["name"] });
  const isNamePinned = pinned.start?.includes("name") === true;
  return (
    <>
      <FormControlLabel
        label="Keep the name in view"
        control={
          <Switch
            checked={isNamePinned}
            onChange={(_, checked) =>
              setPinned({ ...pinned, start: checked ? ["name"] : [] })
            }
          />
        }
      />
      <DataTable
        label="Employees"
        rows={EMPLOYEES}
        columns={COLUMNS}
        pinnedColumns={pinned}
        onPinnedColumnsChange={setPinned}
        hideFooter
      />
    </>
  );
}
