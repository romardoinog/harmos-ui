import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Hour {
  id: string;
  time: string;
  monday: string;
  tuesday: string;
  wednesday: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Hour>> = [
  { field: "time", headerName: "Time", width: 110 },
  {
    field: "monday",
    headerName: "Monday",
    colSpan: (value, row) => {
      if (value !== row.tuesday) return 1;
      return value === row.wednesday ? 3 : 2;
    },
  },
  {
    field: "tuesday",
    headerName: "Tuesday",
    colSpan: (value, row) => (value === row.wednesday ? 2 : 1),
  },
  { field: "wednesday", headerName: "Wednesday" },
];

const HOURS: ReadonlyArray<Hour> = [
  {
    id: "1",
    time: "08:00",
    monday: "Maths",
    tuesday: "Biology",
    wednesday: "English",
  },
  {
    id: "2",
    time: "09:00",
    monday: "Maths",
    tuesday: "Project work",
    wednesday: "Project work",
  },
  {
    id: "3",
    time: "10:00",
    monday: "History",
    tuesday: "Project work",
    wednesday: "Project work",
  },
  {
    id: "4",
    time: "11:00",
    monday: "Lunch",
    tuesday: "Lunch",
    wednesday: "Lunch",
  },
];

export default function Timetable() {
  return (
    <DataTable
      label="Timetable"
      rows={HOURS}
      columns={COLUMNS}
      rowSpanning
      disableColumnSorting
      hideFooter
    />
  );
}
