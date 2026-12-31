import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  useDataTableApiRef,
} from "@romardoinog/harmos-ui-data-table";

interface Course {
  id: string;
  name: string;
  teacher: string;
  weeks: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Course>> = [
  { field: "name", headerName: "Course" },
  { field: "teacher", headerName: "Teacher" },
  { field: "weeks", headerName: "Weeks", type: "number" },
];

const COURSES: ReadonlyArray<Course> = [
  { id: "1", name: "Pottery", teacher: "Ana Cruz", weeks: 6 },
  { id: "2", name: "Photography", teacher: "Ben Reyes", weeks: 10 },
  { id: "3", name: "Cooking", teacher: "Carla Lim", weeks: 4 },
  { id: "4", name: "Guitar", teacher: "Dan Garcia", weeks: 12 },
];

export default function SaveAndRestore() {
  const apiRef = useDataTableApiRef<Course>();
  const [saved, setSaved] = useState<DataTableInitialState | null>(null);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="contained"
          onClick={() => setSaved(apiRef.current?.exportState() ?? null)}
        >
          Save
        </Button>
        <Button
          variant="outlined"
          disabled={saved == null}
          onClick={() => {
            if (saved != null) apiRef.current?.restoreState(saved);
          }}
        >
          Restore
        </Button>
      </div>
      <DataTable
        label="Courses"
        apiRef={apiRef}
        rows={COURSES}
        columns={COLUMNS}
        showToolbar
        hideFooter
      />
    </>
  );
}
