import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Course {
  id: string;
  code: string;
  title: string;
  teacher: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Course>> = [
  { field: "code", headerName: "Code", width: 220 },
  { field: "title", headerName: "Title", width: 130 },
  { field: "teacher", headerName: "Teacher", width: 220 },
];

const COURSES: ReadonlyArray<Course> = [
  {
    id: "1",
    code: "BIO-1",
    title: "Plants and animals of the coast",
    teacher: "Ana Cruz",
  },
  {
    id: "2",
    code: "HIS-2",
    title: "Trade routes before 1500",
    teacher: "Ben Reyes",
  },
  {
    id: "3",
    code: "MAT-1",
    title: "Numbers for daily life",
    teacher: "Carla Santos",
  },
];

export default function FitButton() {
  const apiRef = useDataTableApiRef<Course>();
  return (
    <>
      <Button
        variant="outlined"
        onClick={() => void apiRef.current?.autosizeColumns()}
      >
        Fit the columns
      </Button>
      <DataTable
        label="Courses"
        apiRef={apiRef}
        rows={COURSES}
        columns={COLUMNS}
        layout="table"
        hideFooter
      />
    </>
  );
}
