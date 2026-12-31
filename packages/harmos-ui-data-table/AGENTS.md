# Harmos UI data table for AI agents

`DataTable` shows many rows that a person sorts, searches, filters, edits, groups and exports. One component holds every feature. Read this file before you write or change a table in an app that uses `@romardoinog/harmos-ui-data-table`.

The table is built with Harmos UI. Read `node_modules/@romardoinog/harmos-ui/AGENTS.md` first: its main rule, "the theme owns the look", also counts here.

## Set up the app once

Import the styles after the ones of Harmos UI. Without the last line, the table has missing styles, and no build error tells you.

```css
@import "tailwindcss";
@import "@romardoinog/harmos-ui/styles.css";
@import "@romardoinog/harmos-ui/baseline.css";
@import "@romardoinog/harmos-ui-data-table/styles.css";
```

The table needs no provider and no license.

## Pick the right table

| Need | Use |
|---|---|
| A few rows to read | `Table` of `@romardoinog/harmos-ui` |
| Up to about 30 rows with one search or one filter | `Table`, with a `TextField` and a `Select` above it |
| Rows to sort, filter, page, select, edit or export | `DataTable` with `rows` |
| Rows that stay on a server | `DataTable` with a `dataSource`. An export then holds only the loaded rows |

## The smallest table

```tsx
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Order {
  id: string;
  customer: string;
  total: number;
  orderedOn: Date;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Order>> = [
  { field: "customer", headerName: "Customer" },
  { field: "total", headerName: "Total", type: "number" },
  { field: "orderedOn", headerName: "Ordered on", type: "date" },
];

export default function OrderTable({
  orders,
}: {
  orders: ReadonlyArray<Order>;
}) {
  return (
    <DataTable label="Orders" rows={orders} columns={COLUMNS} showToolbar />
  );
}
```

`label` and `columns` are required. `label` is the name of the table for a screen reader. It does not show on the screen, so add a heading above the table if the page needs one.

## Rules that prevent most mistakes

1. **Keep `columns`, `rows`, `dataSource` and `slots` stable.** Create them outside of the component, or with `useMemo`. A new `columns` array resets the order and the widths that a person chose. A new `dataSource` loads everything again from the first page. A new component in `slots` starts again on each render. In a table with groups or totals, also keep `aggregationFunctions`, `isGroupExpandedByDefault` and the functions inside `groupingColDef` stable, because a new one computes the groups or the totals again.
2. **Give each row an `id`.** If the id has another name, set `getRowId={(row) => row.orderNumber}`.
3. **Set the `type` of each column** that is not a short text. It decides the sort, the filter and the editor.
4. **Give a `date` or `dateTime` column `Date` objects.** Turn a text into one with `valueGetter: (value) => (value == null ? null : new Date(String(value)))`.
5. **Keep the value and the look apart.** `valueGetter` returns the value, `valueFormatter` returns the shown text, and `renderCell` returns a component. The sort and the filter use the value. The search and a CSV file use the text. The search skips `date`, `dateTime` and `boolean` columns, and in a `number` column a word must equal the whole text. `getApplyQuickFilterFn` of the column changes that.
6. **Call no hook inside `renderCell`.** Return a component, and call the hook in that component.
7. **Pass a `…Model` prop only together with its callback.** Without the prop, the table keeps that state itself. To set only the start, use `initialState`.
8. **Set a `height` if the table must scroll inside itself.** Without it, the table is as high as its rows.
9. **Turn off the selection if nothing uses it:** `rowSelection={false}`. By default, a click on a row selects it.
10. **Check the kind of a row in a table with groups, totals or a pivot.** The table makes rows there, and `row` is an empty object in them. In `renderCell`, read `rowNode.type` first. If a `valueFormatter` throws for such a row, the table shows the plain value.
11. **Mark the text of a `renderCell` that can be cut off.** The table shows a tooltip with the whole text only for a text it draws itself. In a `renderCell`, put `data-cell-text` on the element that holds the text. That element must hold text only, with no element inside, and must be a block element that cuts the text itself with `min-w-0 truncate`. The tooltip then shows on hover and on keyboard focus of the cell, if the text is cut.

   ```tsx
   renderCell: ({ formattedValue }) => (
     <div data-cell-text="" className="min-w-0 truncate font-medium">
       {formattedValue}
     </div>
   ),
   ```

## Columns

| `type` | The value | Its filter operators |
|---|---|---|
| `string`, the default | a text | `contains`, `doesNotContain`, `equals`, `doesNotEqual`, `startsWith`, `endsWith`, `isEmpty`, `isNotEmpty`, `isAnyOf` |
| `longText` | a text that opens in full | the same as `string` |
| `number` | a number | `=`, `!=`, `>`, `>=`, `<`, `<=`, `isEmpty`, `isNotEmpty`, `isAnyOf` |
| `date`, `dateTime` | a `Date` | `is`, `not`, `after`, `onOrAfter`, `before`, `onOrBefore`, `isEmpty`, `isNotEmpty` |
| `boolean` | `true` or `false` | `is` |
| `singleSelect` | one of `valueOptions` | `is`, `not`, `isAnyOf` |
| `multiSelect` | an array of `valueOptions` | `contains`, `doesNotContain`, `isAnyOf`, `isEmpty`, `isNotEmpty` |
| `actions` | none: buttons in an `ActionsCell` | none |
| `custom` | anything, drawn by `renderCell` | the same as `string` |

- `valueOptions` is a list of values, or of `{ value, label }` if the value is a code.
- A column without `width` and `flex` shares the free space, and is at least 100 pixels wide. `flex` sets its share, and `width` fixes it.
- `editable: true` lets a person edit the cells. `sortable`, `filterable`, `hideable`, `groupable` and `resizable` are true by default.
- For a price, use `type: "number"` with a `valueFormatter`. Don't put a formatted text into the row, because the sort then compares letters.

## Pick a feature

| Need | Use |
|---|---|
| Search box, column and filter dropdowns, sort menu, density, export | `showToolbar` |
| An "Add" button beside them | `toolbarActions={<Button>…</Button>}` |
| A sort, a filter or a page size at the start | `initialState`, see [below](#the-state-at-the-start) |
| Checkboxes and an action on several rows | `checkboxSelection`, `disableRowSelectionOnClick`, and `getSelectedRows` of `apiRef` |
| Buttons in each row | a column with `type: "actions"`, whose `renderCell` returns one `<ActionsCell {...params}>` with an `ActionsCellItem` per action. Each one has a `label` and an `onClick`. With an `icon`, it is an icon button. With `showInMenu`, it is in a menu |
| Open the details of a row | `onRowClick` for a page or a `Drawer`, with `rowSelection={false}`. Also put a link or a button in the row. In a table with `editable` cells or checkboxes, use only that link or button, because a click on the row has another meaning there |
| Details under the row | `getDetailPanelContent` |
| Edit in the cell | `editable` on the column and `processRowUpdate` on the table |
| Edit a whole row at once | `editMode="row"` |
| Rows from a server | `dataSource` |
| Rows from a server that load during the scroll | `dataSource` and `lazyLoading` |
| One long list without pages | `pagination={false}` and a `height` |
| Groups of rows | `initialState.rowGrouping.model`, for example `["category"]`. The table adds a column for the groups and keeps the grouped one, so hide that with `initialState.columns.columnVisibilityModel`, for example `{ category: false }`. A `date` column makes one group per day, and a `dateTime` column one per time. The search also finds the name of a group |
| A total | `initialState.aggregation.model`, for example `{ total: "sum" }` |
| A tree | `treeData` and `getTreeDataPath` |
| A pivot table | `initialState.pivoting` with a `model` and `active: true` |
| Columns that stay in view | `initialState.pinnedColumns`, for example `{ end: ["actions"] }`. The column of the groups has the exported name `GROUPING_FIELD` |
| Rows that stay in view | `pinnedRows`. Each one needs an `id` that no row in `rows` has |
| A person moves the rows | `rowReordering` and `onRowOrderChange`. A move to another group changes the grouped field. If that column has a `groupingValueGetter` or a `valueGetter`, or its value is an array, give it a `groupingValueSetter`, because the table refuses the move without one |
| Check a pasted value | `preProcessEditCellProps` of the column. A paste and a fill leave out each cell with an `error` |
| A value that must not be empty | `preProcessEditCellProps` of the column, with an `error` for an empty value. The editor of a `singleSelect` column always offers "None", so the check is the only way to refuse it |
| A download from your own button | `exportDataAsCsv`, `exportDataAsExcel` or `exportDataAsPrint` of `apiRef`. `{ fileName: "orders" }` names the file, without its ending. Each one returns a promise, because its code loads at the first use |
| Keep the settings of a person | `exportState` of `apiRef`, and `initialState` at the next visit |
| Loading | `loading`. A `dataSource` shows it itself. In a table without a `height`, set `loadingRowCount` to the number of rows that usually arrive, so the page does not move. The default is 10 |
| Another text for an empty table | `localeText={{ noRows: "No orders yet." }}` |
| A button below the text of an empty table | `slots={{ noRowsOverlay: NoOrders }}`, where `NoOrders` returns `<TableMessage text="No orders yet."><Button>Add order</Button></TableMessage>`. The slots `noResultsOverlay`, `noColumnsOverlay` and `emptyPivotOverlay` work the same |
| The same picture outside of a table | `TableMessage`, for example in place of a list that did not load. `hidePicture` leaves the picture out |
| Another language | `localeText` with a default import: `import filipino from "@romardoinog/harmos-ui-data-table/locales/filipino"`. The others are `arabic`, `french`, `german`, `japanese` and `spanish`. For every table, set it in the theme: `DataTable: { defaultProps: { localeText: filipino } }` |

[EXAMPLES.md](./EXAMPLES.md) has complete code for a list with actions, rows from a server, editing, an admin list on a server, groups with totals, and a cell with its own text. Read the one that is closest to your screen first.

## The state at the start

```tsx
import { type DataTableInitialState } from "@romardoinog/harmos-ui-data-table";

const START: DataTableInitialState = {
  sorting: { sortModel: [{ field: "total", sort: "desc" }] },
  filter: {
    filterModel: { items: [{ field: "total", operator: ">", value: 100 }] },
  },
  pagination: { paginationModel: { pageSize: 10 } },
  columns: { columnVisibilityModel: { orderedOn: false } },
  pinnedColumns: { end: ["actions"] },
};
```

The page size must be one of `pageSizeOptions`, which is 10, 25, 50 and 100 by default. A table starts with 25, or with the first option if 25 is not one of them. If there is more than one filter rule, give each one an `id`.

## Methods

Create the ref in the component, pass it to the table, and use it in an event handler or an effect. It is null during the first render.

```tsx
const apiRef = useDataTableApiRef<Order>();
const removeSelected = () => {
  const api = apiRef.current;
  if (api == null) return;
  const selected = [...api.getSelectedRows().values()];
  api.updateRows(selected.map((row) => ({ ...row, _action: "delete" })));
};
```

Inside of a part in `slots`, call `useDataTable()` for the methods and `useDataTableValue(selector)` for a value that must stay current. The selector must return the same object while nothing changes, so let it return a part of the state or a single value, such as a count. `updateRows` changes only the table. If the app keeps the rows in its own state, change them there.

An undo also changes a row that a filter or another page hides, and it waits for the edits that still save. Don't wait for `history.undo()` inside `processRowUpdate`, because each one then waits for the other.

## Rows from a server

- `getRows` gets `sortModel`, `filterModel`, `start` and `end`. The words of the search box are in `filterModel.quickFilterValues`.
- `end` is `Number.MAX_SAFE_INTEGER` for the rows of a group and with `pagination={false}`. Cap the range on the server, so one request cannot read a whole table.
- `getRows` gets `{ signal }` as its second argument. Pass it to `fetch`. The table aborts it when a new sort, a new filter, a new page or a new `dataSource` replaces the request. It does not abort when the table leaves the page.
- A rule without a `value` is not complete yet. Ignore it, except for `isEmpty` and `isNotEmpty`. With `isAnyOf`, the value is an array.
- The value of a `date` rule is `YYYY-MM-DD`, a day with no time zone. The value of a `dateTime` rule that a person typed is a UTC text, for example `2026-12-30T16:00:00.000Z`. A rule that the app sets itself keeps its value. If the server compares a day with moments, send `Intl.DateTimeFormat().resolvedOptions().timeZone` with the request.
- An export holds only the rows that the table has loaded, and the export actions then say "loaded rows". For a file with every row, export on the server.
- Save an edit with `updateRow` of the `dataSource`. If it throws, the cell stays open, and `onDataSourceError` gets `{ type: "updateRow", cause }`. `processRowUpdate` and `onProcessRowUpdateError` then do not run.
- After any other change on the server, call `apiRef.current?.dataSource.clearCache()` and then `apiRef.current?.dataSource.fetchRows()`. With groups or a tree, call `fetchRows(undefined, { keepChildrenExpanded: false })`. It closes the open groups and drops their old rows.
- `updateRows` of `apiRef` changes and deletes loaded rows. An added row shows only after `dataSource.fetchRows()`, because the server decides its place.
- Set `disableRowGrouping` and `disablePivoting`, unless the server handles `groupFields`, `groupKeys` and `pivotModel`.
- `getSelectedRows` knows only the loaded rows. The checkbox in the title gives the model `{ type: "exclude", ids }`, which means every row that matches the search and the filter, except these. For an action on them, send the model together with `getFilterModel()`. Otherwise the server also changes rows that the filter hides. To let the checkbox take only the page, set `checkboxSelectionVisibleOnly`.
- With `isRowSelectable` or `disableRowSelectionExcludeModel`, the model is `{ type: "include", ids }` and holds only loaded rows.
- To keep a selection while a person changes the page, set `keepNonExistentRowsSelected` and read `getRowSelectionModel()`.

## On a phone

- A table that is narrower than 672 pixels shows each row as a card, with the title of each column beside its value. You write nothing for it.
- `layout="table"` keeps the columns, and a person scrolls to the side. Use it only if people compare the values of a column.
- `listView` with a `listViewColumn` draws your own short row.
- Don't hide columns by width with classes, and don't build a second list for the phone.
- Cards draw no column titles. `renderHeader`, `onColumnHeaderClick` and `setColumnHeaderFocus` of `apiRef` do nothing there. The fields of `headerFilters` stay above the cards.
- With `showToolbar`, the toolbar of the cards is one row: select-all, Columns, Filters, Sort, Search and More. More holds the pivot, the computed columns, the density, the export, undo and redo. A `listView` table that is narrower than 672 pixels gets the same row, without select-all.
- On a table of cards or of the list view that is narrower than 480 pixels, `toolbarActions` move into More. If they are only plain buttons and links, a press on one closes More, and the closed More removes them from the page. Pass them directly or in a fragment, because a button inside another element keeps More open. More also stays open if `toolbarActions` hold a field, a checkbox, a switch, a file `input`, or a button with its own menu or popup, and after a press on a disabled or loading button. Keep a dialog with its own `open` state outside of `toolbarActions`, or it closes with More.
- Without `showToolbar`, a strip above the cards holds select-all, Sort and Columns, and Filters while a filter is active. With your own `slots.toolbar`, the strip holds select-all and Sort. A `listView` table has no strip.
- The menu of a column opens from the menu button of that column in the columns panel, or with `showColumnMenu` of `apiRef`.

## What the table decides itself

Don't build these parts again, and don't work against them:

- **Footer with a count only.** If the number of rows is known and fits the smallest option of `pageSizeOptions`, the footer shows only the count. The page controls return when the rows need a second page.
- **Unknown number of rows.** With `rowCount={-1}`, the Next button is disabled while a page loads.
- **Footer of a narrow table.** In cards, and on a table narrower than 480 pixels, the footer is one row: the range at the start, Previous and Next at the end. The selected count is a small line under the range. It shows only while rows are selected, and `hideFooterSelectedRowCount` hides it.
- **Page size on a narrow table.** On a table narrower than 480 pixels, the range is a button that opens the list of `pageSizeOptions`. With `hideFooterRowCount`, an icon button opens the list. With `autoPageSize`, `hideFooterPagination`, a single option, or a footer with a count only, there is no list.
- **Scroll after a page change.** After a press on Previous or Next, a table without a `height` scrolls the page to the top of the table, if that top is above the view. A table with a `height` scrolls its own rows to the top. `setPage` of `apiRef`, a sort and a filter scroll nothing. If a sticky bar covers the top of the page, give the table a `scroll-mt-*` class in `classes.root`.
- **Sort button.** The toolbar of `showToolbar` has a Sort button after Filters, above columns, cards and the list view. Its menu lists the sortable columns that show, then ascending, descending and unsort for each sorted column. Unsort shows only if the `sortingOrder` holds `null`. A number on the button counts the sorted columns. With `multipleColumnsSortingMode="always"`, each chosen column joins the sort, unless `disableMultipleColumnsSorting` is set. A click on a column title still sorts. If a person can sort no shown column, for example with `disableColumnSorting`, the button does not show. With your own `slots.toolbar`, only the strip above cards has the button.
- **Text of the filter.** While a filter or the search is active, the toolbar says how many rows are left, for example "2 filters · 14 of 240 rows". The one-row toolbar of cards and of a narrow list view has no room for the text. There, the Filters button shows the number of filters, and the footer shows the number of rows.
- **Filters during a pivot.** An active pivot of loaded rows ignores the filters on your columns, and the search and the filters on the columns of the pivot still count. The table says it, for example "The pivot ignores 2 filters": in the text of the toolbar, or in a line above the rows if that text does not show. With a `dataSource` or `filterMode="server"`, there is no such text, because your server gets the filters.
- **Picture of an empty table.** Without rows, results, columns or pivot fields, the table shows a grey picture with the text below it. A `dataSource` that fails before any row loaded shows the same picture, with a "Try again" button. In a table with a `height`, the picture shows only if at least 208 pixels are free below the column titles. A component in `slots` replaces the text and the picture. While rows load, the table shows grey rows or a line, and no picture.
- **Rules of the selection.** `setRowSelectionModel`, the `rowSelectionModel` prop, `initialState` and a restored state all follow `isRowSelectable` and `disableMultipleRowSelection`. The table drops the id of a loaded row that `isRowSelectable` rejects. With `disableMultipleRowSelection`, it keeps only the first id, and an `exclude` model becomes an empty selection.
- **Corner of a compact table.** `density="compact"` gives the frame a corner of 16 pixels. The other densities have 24 pixels. A class in `classes.frame` wins.

## Change the look

Take the first step that works:

1. The style settings of Harmos UI. The table follows its colours, corners, borders, `--cell-padding` and focus ring.
2. `density`, which is `compact`, `standard` or `comfortable`, `stripedRows` for a faint fill on every second row, and `showCellVerticalBorder` and `showColumnVerticalBorder`. `density` without `onDensityChange` is fixed, so add `disableDensitySelector`. To set only the start, use `initialState={{ density: "compact" }}`.
3. `DataTable` in the theme, with `defaultProps`, `classes` and `variants`. Every table follows. A variant can match each prop that is a text, a number or a boolean. `layout` matches `table` or `cards`, which is the layout that shows.
4. `getRowClassName={({ row }) => …}` on the table, and `cellClassName: ({ row, value }) => …` on a column, if the look depends on the data. To colour a row, set `--row-bg` to a solid colour, for example `[--row-bg:color-mix(in_srgb,var(--color-stop)_12%,var(--color-card))]`.
5. `classes` on one table. Its parts are `root`, `toolbar`, `frame`, `table`, `head`, `headRow`, `headCell`, `body`, `row`, `cell`, `cellLabel`, `detailPanel`, `empty` and `footer`.

For a state such as "Paid", return a `Chip` with a `color` from `renderCell`. Don't write colours into a cell.

## Names to use here

| Need | Write |
|---|---|
| The type of a column | `DataTableColumn<Row>` |
| The ref for the methods | `useDataTableApiRef<Row>` |
| The buttons of a row | `ActionsCellItem`, with all items of a row inside one `<ActionsCell {...params}>` |
| The name of the table | `label`, which is required, and not `aria-label` |
| The sides of `pinnedColumns` | `start` and `end`, and not `left` and `right` |
| Your own reaction in place of the one of the table | `event.defaultTablePrevented = true` |
| Another look | `classes`, the theme, and `slots`. There is no `sx` and no `slotProps` |
| A table that scrolls inside itself | the `height` prop, and not a box with a height around the table |
| Charts or an AI assistant | not available |

This guide does not name every prop. `./dist/types/props.d.ts` leads to all of them, and `./dist/types/column.d.ts` to the options of a column. Each one has a comment. Read them before you use a prop that is not here, and don't guess a name from another library.

## Check your work

1. Run the type-check. It finds an unknown prop and an unknown option of a column. It does not find a wrong `field` or a wrong filter operator.
2. Look for `columns`, `dataSource` or `slots` that a component creates on each render.
3. Sort, filter and search the table once in the browser, and open the last page.
4. Look at it at 375 pixels, where the rows are cards, and in dark mode.
