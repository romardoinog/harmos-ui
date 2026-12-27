import { ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  useDataTable,
  useDataTableValue,
} from "@romardoinog/harmos-ui-data-table";

interface Parcel {
  id: string;
  receiver: string;
  status: string;
}

const STATUSES: ReadonlyArray<string> = ["Packed", "Sent", "Delivered"];

const COLUMNS: ReadonlyArray<DataTableColumn<Parcel>> = [
  { field: "receiver", headerName: "Receiver" },
  { field: "status", headerName: "Status" },
];

const PARCELS: ReadonlyArray<Parcel> = [
  { id: "1", receiver: "Ana Cruz", status: "Delivered" },
  { id: "2", receiver: "Ben Reyes", status: "Packed" },
  { id: "3", receiver: "Carla Lim", status: "Sent" },
  { id: "4", receiver: "Dan Garcia", status: "Delivered" },
  { id: "5", receiver: "Ella Ramos", status: "Sent" },
];

function StatusFilter() {
  const api = useDataTable();
  const status = useDataTableValue(({ filterModel }) => {
    const value = filterModel.items[0]?.value ?? null;
    return value == null ? null : String(value);
  });
  return (
    <ToggleButtonGroup
      exclusive
      aria-label="Status"
      value={status}
      onChange={(_event, value) => {
        const rule = { field: "status", operator: "equals", value };
        api.setFilterModel({ items: value == null ? [] : [rule] });
      }}
    >
      {STATUSES.map((name) => (
        <ToggleButton key={name} value={name}>
          {name}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

const SLOTS: DataTableSlots = { filterPanel: StatusFilter };

export default function FilterButtons() {
  return (
    <DataTable
      label="Parcels"
      rows={PARCELS}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      hideFooter
    />
  );
}
