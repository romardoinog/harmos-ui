import {
  DataTable,
  type DataTableColumn,
  type RowParams,
} from "@romardoinog/harmos-ui-data-table";

interface Upload {
  id: string;
  file: string;
  status: string;
  /** Null if the upload has no problem. */
  problem: string | null;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Upload>> = [
  { field: "file", headerName: "File" },
  { field: "status", headerName: "Status" },
];

const UPLOADS: ReadonlyArray<Upload> = [
  { id: "1", file: "march.csv", status: "Done", problem: null },
  {
    id: "2",
    file: "april.csv",
    status: "Failed",
    problem: "Line 48 has no date. Add the date and upload the file again.",
  },
  { id: "3", file: "may.csv", status: "Done", problem: null },
  {
    id: "4",
    file: "june.csv",
    status: "Failed",
    problem: "The file is empty.",
  },
];

function renderProblem({ row }: RowParams<Upload>) {
  if (row.problem == null) return null;
  return <p className="p-5 text-sm">{row.problem}</p>;
}

export default function SomeRows() {
  return (
    <DataTable
      label="Uploads"
      rows={UPLOADS}
      columns={COLUMNS}
      getDetailPanelContent={renderProblem}
      getDetailPanelHeight={() => "auto"}
      hideFooter
    />
  );
}
