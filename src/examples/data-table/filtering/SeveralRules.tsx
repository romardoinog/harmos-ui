import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Ticket {
  id: string;
  subject: string;
  priority: string;
  daysOpen: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Ticket>> = [
  { field: "subject", headerName: "Subject" },
  {
    field: "priority",
    headerName: "Priority",
    type: "singleSelect",
    valueOptions: ["Low", "Normal", "High"],
  },
  { field: "daysOpen", headerName: "Days open", type: "number" },
];

const TICKETS: ReadonlyArray<Ticket> = [
  { id: "1", subject: "Cannot log in", priority: "High", daysOpen: 1 },
  { id: "2", subject: "Wrong address", priority: "Normal", daysOpen: 2 },
  { id: "3", subject: "Broken link", priority: "Low", daysOpen: 19 },
  { id: "4", subject: "Payment failed", priority: "High", daysOpen: 3 },
  { id: "5", subject: "Missing invoice", priority: "Normal", daysOpen: 11 },
  { id: "6", subject: "New logo", priority: "Low", daysOpen: 4 },
];

const URGENT: DataTableInitialState = {
  filter: {
    filterModel: {
      logicOperator: "or",
      items: [
        { id: 1, field: "priority", operator: "is", value: "High" },
        { id: 2, field: "daysOpen", operator: ">", value: 10 },
      ],
    },
  },
};

export default function SeveralRules() {
  return (
    <DataTable
      label="Support tickets"
      rows={TICKETS}
      columns={COLUMNS}
      initialState={URGENT}
      showToolbar
      hideFooter
    />
  );
}
