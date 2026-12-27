import {
  DataTable,
  type DataTableColumn,
  type DataTableInitialState,
} from "@romardoinog/harmos-ui-data-table";

interface Article {
  id: string;
  title: string;
  author: string;
  keywords: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Article>> = [
  { field: "title", headerName: "Title" },
  { field: "author", headerName: "Author" },
  { field: "keywords", headerName: "Keywords" },
];

const ARTICLES: ReadonlyArray<Article> = [
  {
    id: "1",
    title: "Change your password",
    author: "Mia Castro",
    keywords: "login account security",
  },
  {
    id: "2",
    title: "Read your invoice",
    author: "Noel Pascual",
    keywords: "payment money bill",
  },
  {
    id: "3",
    title: "Add a team member",
    author: "Mia Castro",
    keywords: "account invite user",
  },
];

const FIND_ACCOUNT: DataTableInitialState = {
  columns: { columnVisibilityModel: { keywords: false } },
  filter: {
    filterModel: {
      items: [],
      quickFilterValues: ["account"],
      quickFilterExcludeHiddenColumns: false,
    },
  },
};

export default function HiddenColumns() {
  return (
    <DataTable
      label="Help articles"
      rows={ARTICLES}
      columns={COLUMNS}
      initialState={FIND_ACCOUNT}
      showToolbar
      hideFooter
    />
  );
}
