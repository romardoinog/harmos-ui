import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Ticket {
  id: string;
  title: string;
  team: string;
  priority: string;
  hours: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Ticket>> = [
  { field: "title", headerName: "Ticket", pivotable: false },
  { field: "team", headerName: "Team" },
  { field: "priority", headerName: "Priority" },
  { field: "hours", headerName: "Hours", type: "number" },
];

const TICKETS: ReadonlyArray<Ticket> = [
  { id: "1", title: "Slow search", team: "Web", priority: "High", hours: 12 },
  { id: "2", title: "Wrong total", team: "Data", priority: "High", hours: 5 },
  { id: "3", title: "New icon", team: "Web", priority: "Low", hours: 2 },
  { id: "4", title: "Lost email", team: "Support", priority: "High", hours: 7 },
  { id: "5", title: "Typing error", team: "Web", priority: "Low", hours: 1 },
  { id: "6", title: "Old report", team: "Data", priority: "Low", hours: 4 },
];

export default function Panel() {
  return (
    <DataTable
      label="Tickets"
      rows={TICKETS}
      columns={COLUMNS}
      initialState={{
        pivoting: {
          active: true,
          model: {
            rows: [{ field: "team" }],
            columns: [{ field: "priority" }],
            values: [{ field: "hours", aggFunc: "sum" }],
          },
        },
      }}
      showToolbar
      layout="table"
      hideFooter
    />
  );
}
