import { type DataTableDoc } from "../../types/docs.types";
import GUIDE from "./data-source.md?raw";

export default {
  slug: "data-source",
  title: "Data source",
  group: "Server data",
  order: 1,
  summary:
    "A data source is one object that loads the rows from your server. The table calls it for each new sort, filter and page. The table also shows the loading and error states.",
  api: ["DataTable"],
  props: [
    "dataSource",
    "onDataSourceError",
    "dataSourceKeepPreviousData",
    "dataSourceCache",
    "dataSourceRevalidateMs",
    "loadingRowCount",
    "rowCount",
    "apiRef",
  ],
  methods: [
    "dataSource.fetchRows",
    "dataSource.editRow",
    "dataSource.clearCache",
  ],
  types: [
    "DataSource",
    "GetRowsParams",
    "GetRowsResponse",
    "DataSourceCache",
    "DataSourceError",
  ],
  examples: [
    {
      file: "Basic",
      title: "Sort, filter and pages",
      text: "`getRows` gets the sort, the filter, the search words and the range of rows. Return the rows of that range and the `rowCount` of all rows. Define the `dataSource` outside the component, because a new object loads the rows again.",
    },
    {
      file: "KeepRows",
      title: "Keep the old rows",
      text: "By default, grey rows replace the old rows while a page loads. With `dataSourceKeepPreviousData`, the old rows stay until the new rows arrive. To see this, open the next page.",
    },
    {
      file: "Errors",
      title: "Errors",
      text: "If `getRows` throws an error, the table shows a message with the button Try again. The button asks the server, and never the cache. `onDataSourceError` gives the error to your app. This server fails at the first request and answers the second one.",
    },
    {
      file: "Cache",
      title: "The cache",
      text: "The table keeps each answer for 5 minutes. If you open page 2 and go back, the number of requests does not change. `fetchRows` with `skipCache` asks the server again. `clearCache` removes the answers and loads nothing. `dataSourceCache={null}` disables the cache.",
    },
    {
      file: "OwnCache",
      title: "Your own cache",
      text: "The built-in cache exists only as long as the table. To keep the answers longer, pass your own `dataSourceCache` with `get`, `set` and `clear`. If you close and open this table, it shows its rows immediately.",
    },
    {
      file: "Revalidate",
      title: "Fresh values",
      text: "`dataSourceRevalidateMs` asks the server again after each interval, without a loading state. Here, the minutes change every 3 seconds.",
    },
  ],
  guide: GUIDE,
} satisfies DataTableDoc;
