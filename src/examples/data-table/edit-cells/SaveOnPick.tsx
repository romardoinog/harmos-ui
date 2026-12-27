import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type EditCellParams,
} from "@romardoinog/harmos-ui-data-table";

interface Request {
  id: string;
  subject: string;
  size: string;
}

const SIZES = ["S", "M", "L"] as const;

function SizeEditor({ id, field, value, api }: EditCellParams<Request>) {
  async function pick(size: string) {
    const isValid = await api.setEditCellValue({ id, field, value: size });
    if (isValid) api.stopCellEditMode({ id, field });
  }
  return (
    <div className="flex h-full items-center gap-1 px-2">
      {SIZES.map((size) => (
        <Button
          key={size}
          size="small"
          variant={size === value ? "contained" : "text"}
          aria-pressed={size === value}
          onClick={() => void pick(size)}
        >
          {size}
        </Button>
      ))}
    </div>
  );
}

const COLUMNS: ReadonlyArray<DataTableColumn<Request>> = [
  { field: "subject", headerName: "Request" },
  {
    field: "size",
    headerName: "Size",
    editable: true,
    width: 190,
    renderEditCell: (params) => <SizeEditor {...params} />,
  },
];

const REQUESTS: ReadonlyArray<Request> = [
  { id: "1", subject: "New sign for the entrance", size: "M" },
  { id: "2", subject: "Replace a light", size: "S" },
  { id: "3", subject: "Paint the meeting room", size: "L" },
];

export default function SaveOnPick() {
  return (
    <DataTable label="Requests" rows={REQUESTS} columns={COLUMNS} hideFooter />
  );
}
