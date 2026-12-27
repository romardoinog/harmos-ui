import { useState } from "react";
import { Stack, ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type TabNavigation,
} from "@romardoinog/harmos-ui-data-table";

interface Exam {
  id: string;
  student: string;
  subject: string;
  points: number;
}

const MODES: ReadonlyArray<TabNavigation> = [
  "none",
  "content",
  "header",
  "all",
];

const COLUMNS: ReadonlyArray<DataTableColumn<Exam>> = [
  { field: "student", headerName: "Student" },
  { field: "subject", headerName: "Subject" },
  { field: "points", headerName: "Points", type: "number" },
];

const EXAMS: ReadonlyArray<Exam> = [
  { id: "1", student: "Ana Cruz", subject: "Math", points: 88 },
  { id: "2", student: "Ben Reyes", subject: "History", points: 74 },
  { id: "3", student: "Carla Lim", subject: "Math", points: 95 },
];

export default function TabKey() {
  const [mode, setMode] = useState<TabNavigation>("content");
  return (
    <>
      <Stack direction="row">
        <ToggleButtonGroup
          exclusive
          aria-label="What the Tab key walks through"
          value={mode}
          onChange={(_event, value) =>
            setMode(
              (current) => MODES.find((name) => name === value) ?? current,
            )
          }
        >
          {MODES.map((name) => (
            <ToggleButton key={name} value={name}>
              {name}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>
      <DataTable
        label="Exams"
        rows={EXAMS}
        columns={COLUMNS}
        tabNavigation={mode}
        layout="table"
        hideFooter
      />
    </>
  );
}
