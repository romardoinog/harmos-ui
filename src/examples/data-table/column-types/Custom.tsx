import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Paint {
  id: string;
  name: string;
  colour: string;
  litres: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Paint>> = [
  { field: "name", headerName: "Paint" },
  {
    field: "colour",
    headerName: "Colour",
    type: "custom",
    sortable: false,
    filterable: false,
    renderCell: ({ row, rowNode, formattedValue }) => {
      // A group or a total has no row of its own, so `row` is empty there.
      if (rowNode.type !== "leaf") return formattedValue;
      return (
        <span className="inline-flex items-center gap-2 align-middle">
          <span
            className="size-4 rounded-md border border-line"
            style={{ backgroundColor: row.colour }}
          />
          {row.colour}
        </span>
      );
    },
  },
  { field: "litres", headerName: "Litres", type: "number", width: 110 },
];

const PAINTS: ReadonlyArray<Paint> = [
  { id: "1", name: "Mango", colour: "#f2a93b", litres: 40 },
  { id: "2", name: "Deep sea", colour: "#1f5f8b", litres: 12 },
  { id: "3", name: "Rice paper", colour: "#f4efe3", litres: 85 },
  { id: "4", name: "Palm leaf", colour: "#3f7d4e", litres: 27 },
];

export default function Custom() {
  return (
    <DataTable label="Paints" rows={PAINTS} columns={COLUMNS} hideFooter />
  );
}
