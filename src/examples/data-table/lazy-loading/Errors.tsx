import { useMemo } from "react";
import {
  type DataSource,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Recording {
  id: string;
  bird: string;
  seconds: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Recording>> = [
  { field: "id", headerName: "Number", width: 130 },
  { field: "bird", headerName: "Bird" },
  { field: "seconds", headerName: "Seconds", type: "number" },
];

const BIRDS = ["Kingfisher", "Sunbird", "Swallow"] as const;

const RECORDINGS: ReadonlyArray<Recording> = Array.from(
  { length: 75 },
  (_, index) => ({
    id: String(index + 1),
    bird: BIRDS[index % BIRDS.length] ?? "Swallow",
    seconds: 5 + ((index * 13) % 50),
  }),
);

/** Stands for a server that refuses the second request, and answers every other one. */
function createRecordingSource(): DataSource<Recording> {
  let hasFailed = false;
  return {
    async getRows({ start, end }) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      if (start > 0 && !hasFailed) {
        hasFailed = true;
        throw new Error("The server is busy.");
      }
      return {
        rows: RECORDINGS.slice(start, end + 1),
        pageInfo: { hasNextPage: end + 1 < RECORDINGS.length },
      };
    },
  };
}

export default function Errors() {
  const dataSource = useMemo(createRecordingSource, []);
  return (
    <DataTable
      label="Recordings"
      dataSource={dataSource}
      lazyLoading
      columns={COLUMNS}
      height={400}
      disableColumnSorting
      disableColumnFilter
    />
  );
}
