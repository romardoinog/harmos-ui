import { useState } from "react";
import { Stack, ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type FilterModel,
} from "@romardoinog/harmos-ui-data-table";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
  status: string;
}

const STATUSES = ["Open", "Paid", "Late"] as const;

const COLUMNS: ReadonlyArray<DataTableColumn<Invoice>> = [
  { field: "customer", headerName: "Customer" },
  { field: "amount", headerName: "Amount", type: "number" },
  {
    field: "status",
    headerName: "Status",
    type: "singleSelect",
    valueOptions: STATUSES,
  },
];

const INVOICES: ReadonlyArray<Invoice> = [
  { id: "1", customer: "Blue Door Café", amount: 3200, status: "Paid" },
  { id: "2", customer: "Santos Bakery", amount: 850, status: "Open" },
  { id: "3", customer: "River Clinic", amount: 12400, status: "Late" },
  { id: "4", customer: "Print House", amount: 2100, status: "Open" },
  { id: "5", customer: "Hill School", amount: 6700, status: "Paid" },
];

const LATE: FilterModel = {
  items: [{ id: "status", field: "status", operator: "is", value: "Late" }],
};

export default function Controlled() {
  const [filterModel, setFilterModel] = useState(LATE);
  const rule = filterModel.items.find(({ id }) => id === "status") ?? null;

  function pickStatus(status: string | null) {
    const others = filterModel.items.filter(({ id }) => id !== "status");
    const item = { id: "status", field: "status", operator: "is" };
    const items =
      status == null ? others : [...others, { ...item, value: status }];
    setFilterModel({ ...filterModel, items });
  }

  const pressed =
    rule?.field === "status" &&
    rule.operator === "is" &&
    typeof rule.value === "string"
      ? rule.value
      : null;

  return (
    <>
      <Stack direction="row">
        <ToggleButtonGroup
          exclusive
          aria-label="Status"
          value={pressed}
          onChange={(_, status) => pickStatus(status)}
        >
          {STATUSES.map((status) => (
            <ToggleButton key={status} value={status}>
              {status}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>
      <DataTable
        label="Invoices"
        rows={INVOICES}
        columns={COLUMNS}
        filterModel={filterModel}
        onFilterModelChange={setFilterModel}
        showToolbar
        hideFooter
      />
    </>
  );
}
