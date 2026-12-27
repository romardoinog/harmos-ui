import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Leave {
  id: string;
  person: string;
  start: Date;
  end: Date;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Leave>> = [
  { field: "person", headerName: "Person" },
  { field: "start", headerName: "First day", type: "date", editable: true },
  {
    field: "end",
    headerName: "Last day",
    type: "date",
    editable: true,
    preProcessEditCellProps: ({ props, otherFieldsProps }) => {
      const start = otherFieldsProps.start?.value;
      const end = props.value;
      const isWrong =
        start instanceof Date && end instanceof Date && end < start;
      return { ...props, error: isWrong ? "It ends before it starts." : null };
    },
  },
];

const LEAVES: ReadonlyArray<Leave> = [
  {
    id: "1",
    person: "Dan Lim",
    start: new Date(2027, 3, 5),
    end: new Date(2027, 3, 9),
  },
  {
    id: "2",
    person: "Ella Torres",
    start: new Date(2027, 4, 17),
    end: new Date(2027, 4, 18),
  },
];

export default function OtherFields() {
  return (
    <DataTable
      label="Days off"
      rows={LEAVES}
      columns={COLUMNS}
      editMode="row"
      hideFooter
    />
  );
}
