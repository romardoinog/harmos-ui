import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Member {
  id: number;
  name: string;
  points: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Member>> = [
  { field: "id", headerName: "Number", type: "number", width: 120 },
  { field: "name", headerName: "Member" },
  { field: "points", headerName: "Points", type: "number" },
];

const MEMBERS: ReadonlyArray<Member> = Array.from(
  { length: 5000 },
  (_, index) => ({
    id: index + 1,
    name: `Member ${index + 1}`,
    points: (index * 37) % 900,
  }),
);

const PLACES = [
  { label: "First row", rowIndex: 0 },
  { label: "Row 2,500", rowIndex: 2499 },
  { label: "Last row", rowIndex: MEMBERS.length - 1 },
] as const;

export default function GoToRow() {
  const apiRef = useDataTableApiRef<Member>();
  return (
    <>
      <div className="flex flex-wrap gap-3">
        {PLACES.map(({ label, rowIndex }) => (
          <Button
            key={label}
            variant="outlined"
            onClick={() => apiRef.current?.scrollToIndexes({ rowIndex })}
          >
            {label}
          </Button>
        ))}
      </div>
      <DataTable
        label="Members"
        apiRef={apiRef}
        rows={MEMBERS}
        columns={COLUMNS}
        height={360}
        pagination={false}
        hideFooter
      />
    </>
  );
}
