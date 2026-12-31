import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Course {
  id: string;
  title: string;
  teacher: string;
  weeks: number;
  notes: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Course>> = [
  { field: "title", headerName: "Course" },
  { field: "teacher", headerName: "Teacher" },
  { field: "weeks", headerName: "Weeks", type: "number" },
  { field: "notes", headerName: "Notes", filterable: false },
];

const COURSES: ReadonlyArray<Course> = [
  {
    id: "1",
    title: "Watercolour",
    teacher: "Ines Molina",
    weeks: 6,
    notes: "Bring a brush",
  },
  {
    id: "2",
    title: "First aid",
    teacher: "Jun Ocampo",
    weeks: 2,
    notes: "Only on Saturday",
  },
  {
    id: "3",
    title: "Bread baking",
    teacher: "Kate Uy",
    weeks: 4,
    notes: "Two places left",
  },
  {
    id: "4",
    title: "Photography",
    teacher: "Ines Molina",
    weeks: 8,
    notes: "Bring a camera",
  },
];

export default function HeaderOnly() {
  return (
    <DataTable
      label="Courses"
      rows={COURSES}
      columns={COLUMNS}
      headerFilters
      disableColumnFilter
      showToolbar
      hideFooter
    />
  );
}
