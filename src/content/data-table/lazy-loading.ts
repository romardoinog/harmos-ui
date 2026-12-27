import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "lazy-loading",
  title: "Lazy loading",
  group: "Server data",
  order: 2,
  summary:
    "The table loads more rows while a person scrolls, without pages. For a long list on a server, for example messages or measurements, use lazy loading.",
  api: ["DataTable"],
  props: [
    "lazyLoading",
    "dataSource",
    "lazyLoadingRequestThrottleMs",
    "height",
    "rowCount",
    "initialState",
    "onRowsScrollEnd",
    "scrollEndThreshold",
    "apiRef",
  ],
  methods: [
    "dataSource.fetchRows",
    "dataSource.editRow",
    "dataSource.clearCache",
    "getRenderRange",
    "setRowCount",
  ],
  types: ["DataSource", "GetRowsParams", "GetRowsResponse"],
  examples: [
    {
      file: "KnownCount",
      title: "Known number of rows",
      text: "Add `lazyLoading` to a table with a `dataSource`. If the server returns a `rowCount`, the scroll bar immediately shows the full length. If you drag it far down, the table loads only the rows in view.",
    },
    {
      file: "UnknownCount",
      title: "Unknown number of rows",
      text: "Return `pageInfo` with `hasNextPage` and no `rowCount`. Each time a person reaches the end, the table loads the next rows. If `hasNextPage` is `false`, the table stops.",
    },
    {
      file: "RequestSize",
      title: "The size of a request",
      text: "The page size in `initialState` is the number of rows of one request. `lazyLoadingRequestThrottleMs` is the shortest time between two requests while a person scrolls.",
    },
    {
      file: "Errors",
      title: "A request that fails",
      text: "If a request fails, the loaded rows stay. The button Try again asks the server for the missing rows. This server refuses the second request. To see this, scroll to the end.",
    },
    {
      file: "LoadAgain",
      title: "Load some rows again",
      text: "`fetchRows` loads the rows from `start` to `end` again. With `keepRows`, the other loaded rows stay. With `skipCache`, the table asks the server and not the cache. If you click the button, only the first five rows get a new time.",
    },
    {
      file: "OwnRequests",
      title: "Without a data source",
      text: "`onRowsScrollEnd` runs near the end of the rows. In this callback, load the next rows. Then add them to your own state. `scrollEndThreshold` is the distance to the end in pixels.",
    },
  ],
} satisfies DataTableDoc;
