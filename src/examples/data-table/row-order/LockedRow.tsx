import {
  DataTable,
  type DataTableColumn,
  type RowReorderContext,
} from "@romardoinog/harmos-ui-data-table";

interface Stop {
  id: string;
  place: string;
  reason: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Stop>> = [
  { field: "place", headerName: "Stop", sortable: false },
  { field: "reason", headerName: "Reason", sortable: false },
];

const STOPS: ReadonlyArray<Stop> = [
  { id: "depot", place: "Depot", reason: "Start of the route" },
  { id: "market", place: "Market", reason: "Two boxes" },
  { id: "school", place: "School", reason: "One parcel" },
  { id: "clinic", place: "Clinic", reason: "Cold box" },
];

function isValidPlace({ targetNode, dropPosition }: RowReorderContext<Stop>) {
  return targetNode.id !== "depot" || dropPosition === "below";
}

export default function LockedRow() {
  return (
    <DataTable
      label="Stops"
      rows={STOPS}
      columns={COLUMNS}
      rowReordering
      isRowReorderable={({ rowNode }) => rowNode.id !== "depot"}
      isValidRowReorder={isValidPlace}
      hideFooter
    />
  );
}
