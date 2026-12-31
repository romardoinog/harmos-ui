import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Person {
  id: string;
  name: string;
  email: string;
  team: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  {
    field: "name",
    headerName: "Name",
    renderCell: ({ row, rowNode, formattedValue }) => {
      // A group or a total has no row of its own, so `row` is empty there.
      if (rowNode.type !== "leaf") return formattedValue;
      return (
        <>
          <span className="block font-medium">{row.name}</span>
          <span className="block text-xs text-muted">{row.email}</span>
        </>
      );
    },
  },
  { field: "team", headerName: "Team" },
];

const PEOPLE: ReadonlyArray<Person> = [
  { id: "1", name: "Ana Cruz", email: "ana@example.com", team: "Design" },
  { id: "2", name: "Ben Reyes", email: "ben@example.com", team: "Support" },
  { id: "3", name: "Carla Santos", email: "carla@example.com", team: "Sales" },
];

export default function SameHeight() {
  return (
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      rowHeight={64}
      hideFooter
    />
  );
}
