import {
  DataTable,
  type DataTableColumn,
  type DataTableSlots,
  Toolbar,
  ToolbarButton,
  useDataTable,
  useDataTableValue,
} from "@romardoinog/harmos-ui-data-table";

import { BadgeCheck, RotateCcw } from "lucide-react";

interface Repair {
  id: string;
  bike: string;
  days: number;
  isReady: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Repair>> = [
  { field: "bike", headerName: "Bike" },
  { field: "days", headerName: "Days in the shop", type: "number" },
  { field: "isReady", headerName: "Ready", type: "boolean" },
];

const REPAIRS: ReadonlyArray<Repair> = [
  { id: "1", bike: "Red city bike", days: 3, isReady: true },
  { id: "2", bike: "Blue road bike", days: 1, isReady: false },
  { id: "3", bike: "Kids bike", days: 5, isReady: true },
  { id: "4", bike: "Cargo bike", days: 8, isReady: false },
];

const READY_RULE = { field: "isReady", operator: "is", value: true };

function RepairToolbar() {
  const api = useDataTable();
  const hasFilter = useDataTableValue(
    (state) => state.filterModel.items.length > 0,
  );
  const isOnlyReady = useDataTableValue((state) =>
    state.filterModel.items.some(
      ({ field, value }) => field === "isReady" && value === true,
    ),
  );
  return (
    <Toolbar aria-label="Repairs">
      <ToolbarButton
        startIcon={<BadgeCheck />}
        aria-pressed={isOnlyReady}
        onClick={() =>
          api.setFilterModel({ items: isOnlyReady ? [] : [READY_RULE] })
        }
      >
        Only ready
      </ToolbarButton>
      <ToolbarButton
        startIcon={<RotateCcw />}
        disabled={!hasFilter}
        onClick={() => api.setFilterModel({ items: [] })}
      >
        Show all
      </ToolbarButton>
    </Toolbar>
  );
}

const SLOTS: DataTableSlots = { toolbar: RepairToolbar };

export default function OwnButton() {
  return (
    <DataTable
      label="Repairs"
      rows={REPAIRS}
      columns={COLUMNS}
      slots={SLOTS}
      showToolbar
      hideFooter
    />
  );
}
