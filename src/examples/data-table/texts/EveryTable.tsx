import { createTheme, ThemeProvider } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type DataTableLabels,
} from "@romardoinog/harmos-ui-data-table";

interface Person {
  id: string;
  name: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
];

const TEACHERS: ReadonlyArray<Person> = [
  { id: "1", name: "Ana Cruz" },
  { id: "2", name: "Ben Reyes" },
];

const STUDENTS: ReadonlyArray<Person> = [
  { id: "1", name: "Carla Lim" },
  { id: "2", name: "Dan Garcia" },
  { id: "3", name: "Ella Ramos" },
];

const SHARED_TEXTS: Partial<DataTableLabels> = {
  search: "Find a person",
  noResults: "Nobody has this name.",
  displayedRows: ({ count }) => (count === 1 ? "1 person" : `${count} people`),
};

const STUDENT_TEXTS: Partial<DataTableLabels> = { search: "Find a student" };

const THEME = createTheme({
  components: {
    DataTable: {
      defaultProps: {
        localeText: SHARED_TEXTS,
        showToolbar: true,
        hideFooterPagination: true,
      },
    },
  },
});

export default function EveryTable() {
  return (
    <ThemeProvider theme={THEME}>
      <DataTable label="Teachers" rows={TEACHERS} columns={COLUMNS} />
      <DataTable
        label="Students"
        rows={STUDENTS}
        columns={COLUMNS}
        localeText={STUDENT_TEXTS}
      />
    </ThemeProvider>
  );
}
