import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
  FILTER_OPERATORS,
  type FilterOperator,
} from "@romardoinog/harmos-ui-data-table";

interface Book {
  id: string;
  title: string;
  pages: number;
  copies: number;
}

const TITLE_OPERATORS = FILTER_OPERATORS.string.filter(
  ({ value }) => value === "contains" || value === "startsWith",
);

const COPIES_OPERATORS: ReadonlyArray<FilterOperator<Book>> = [
  ...FILTER_OPERATORS.number,
  {
    value: "soldOut",
    label: "is sold out",
    requiresFilterValue: false,
    getApplyFilterFn: () => (copies) => copies === 0,
  },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Book>> = [
  { field: "title", headerName: "Title", filterOperators: TITLE_OPERATORS },
  { field: "pages", headerName: "Pages", type: "number" },
  {
    field: "copies",
    headerName: "Copies",
    type: "number",
    filterOperators: COPIES_OPERATORS,
  },
];

const BOOKS: ReadonlyArray<Book> = [
  { id: "1", title: "The Quiet River", pages: 240, copies: 12 },
  { id: "2", title: "The Glass Door", pages: 312, copies: 0 },
  { id: "3", title: "River of Salt", pages: 198, copies: 3 },
  { id: "4", title: "The Long Table", pages: 420, copies: 0 },
];

const STARTS_WITH_THE: DataTableInitialState = {
  filter: {
    filterModel: {
      items: [{ id: 1, field: "title", operator: "startsWith", value: "the" }],
    },
  },
};

export default function PickOperators() {
  return (
    <DataTable
      label="Books in the shop"
      rows={BOOKS}
      columns={COLUMNS}
      initialState={STARTS_WITH_THE}
      showToolbar
      hideFooter
    />
  );
}
