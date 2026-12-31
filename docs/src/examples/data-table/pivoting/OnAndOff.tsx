import { useState } from "react";
import { FormControlLabel, Switch } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type PivotModel,
} from "@romardoinog/harmos-ui-data-table";

interface Lesson {
  id: string;
  teacher: string;
  subject: string;
  students: number;
}

const ONE_DIGIT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

const COLUMNS: ReadonlyArray<DataTableColumn<Lesson>> = [
  { field: "teacher", headerName: "Teacher" },
  { field: "subject", headerName: "Subject" },
  {
    field: "students",
    headerName: "Students",
    type: "number",
    valueFormatter: (value) =>
      value == null ? "" : ONE_DIGIT.format(Number(value)),
  },
];

const LESSONS: ReadonlyArray<Lesson> = [
  { id: "1", teacher: "Ana Cruz", subject: "Math", students: 24 },
  { id: "2", teacher: "Ana Cruz", subject: "Physics", students: 18 },
  { id: "3", teacher: "Ben Reyes", subject: "Math", students: 30 },
  { id: "4", teacher: "Ben Reyes", subject: "Math", students: 22 },
  { id: "5", teacher: "Carla Lim", subject: "Physics", students: 15 },
];

const AVERAGE_CLASS: PivotModel = {
  rows: [{ field: "teacher" }],
  columns: [{ field: "subject" }],
  values: [{ field: "students", aggFunc: "avg" }],
};

export default function OnAndOff() {
  const [isActive, setIsActive] = useState(true);
  const [model, setModel] = useState(AVERAGE_CLASS);
  return (
    <>
      <FormControlLabel
        label="Show the average class"
        control={
          <Switch
            checked={isActive}
            onChange={(_event, checked) => setIsActive(checked)}
          />
        }
      />
      <DataTable
        label="Lessons"
        rows={LESSONS}
        columns={COLUMNS}
        pivotActive={isActive}
        onPivotActiveChange={setIsActive}
        pivotModel={model}
        onPivotModelChange={setModel}
        hideFooter
      />
    </>
  );
}
