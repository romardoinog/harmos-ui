import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Subscriber {
  id: string;
  name: string;
  email: string;
  wantsNews: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Subscriber>> = [
  { field: "name", headerName: "Name" },
  { field: "email", headerName: "Email" },
  { field: "wantsNews", headerName: "Wants news", type: "boolean" },
];

const SUBSCRIBERS: ReadonlyArray<Subscriber> = [
  { id: "1", name: "Gil Robles", email: "gil@example.com", wantsNews: true },
  { id: "2", name: "Hana Reyes", email: "hana@example.com", wantsNews: false },
  { id: "3", name: "Ivan Cortez", email: "ivan@example.com", wantsNews: true },
  { id: "4", name: "Kate Uy", email: "kate@example.com", wantsNews: true },
];

function getNewsReaderIds() {
  return SUBSCRIBERS.filter(({ wantsNews }) => wantsNews).map(({ id }) => id);
}

export default function FromCode() {
  const apiRef = useDataTableApiRef<Subscriber>();
  return (
    <>
      <Button
        variant="contained"
        onClick={() =>
          apiRef.current?.exportDataAsCsv({
            fileName: "news-readers",
            fields: ["email", "name"],
            getRowsToExport: getNewsReaderIds,
          })
        }
      >
        Download the news readers
      </Button>
      <DataTable
        apiRef={apiRef}
        label="Subscribers"
        rows={SUBSCRIBERS}
        columns={COLUMNS}
        hideFooter
      />
    </>
  );
}
