import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Score {
  id: string;
  pupil: string;
  reading: number;
  maths: number;
  music: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Score>> = [
  { field: "pupil", headerName: "Pupil" },
  { field: "reading", headerName: "Reading", type: "number" },
  { field: "maths", headerName: "Maths", type: "number" },
  { field: "music", headerName: "Music", type: "number" },
];

const SCORES: ReadonlyArray<Score> = [
  { id: "ella", pupil: "Ella", reading: 88, maths: 92, music: 75 },
  { id: "felix", pupil: "Felix", reading: 79, maths: 85, music: 90 },
  { id: "grace", pupil: "Grace", reading: 95, maths: 70, music: 82 },
];

export default function FromCode() {
  const apiRef = useDataTableApiRef<Score>();

  function selectScores() {
    apiRef.current?.selectCellRange(
      { id: "ella", field: "reading" },
      { id: "grace", field: "music" },
    );
  }

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button variant="contained" onClick={selectScores}>
          Select the scores
        </Button>
        <Button
          variant="outlined"
          onClick={() => apiRef.current?.setCellSelectionModel(new Map())}
        >
          Clear
        </Button>
      </div>
      <DataTable
        label="Scores"
        apiRef={apiRef}
        rows={SCORES}
        columns={COLUMNS}
        cellSelection
        hideFooter
      />
    </>
  );
}
