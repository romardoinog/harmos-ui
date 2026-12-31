# Features of the data table

`DataTable` of `@romardoinog/harmos-ui-data-table` has every feature below. For a few rows to read, use `Table` of `@romardoinog/harmos-ui`.

## Start

- **First table**: The HARMOS UI data table sorts, searches, filters, pages and selects without extra code. It is a separate package. On a narrow screen, each row is a card. For a plain table, use `Table`.

## Columns

- **Columns**: A column sets which value of a row the table shows, under which column title and in which form. Pass one object per column to the table. The order of the array is the order on the screen.
- **Column types**: The type of a column controls how its cells look, sort and filter, and which editor they open. If the values are not short texts, set the type.
- **Column width**: A column has a fixed width, or a share of the free space. A person can drag the edge of a column title to change the width. The cards on a narrow screen use no widths, so the examples set `layout="table"`.
- **Column visibility**: A person can hide a column and show it again. Hide the less important columns at the start, so that the table stays easy to read.
- **Column order**: A person can move a column to another position. The app can set the order at the start, change it later and store it.
- **Pinned columns**: A pinned column stays in view at one edge while the other columns scroll to the side. If a table is wider than the screen, pin the column that names the row. The cards on a narrow screen show every column, so they pin nothing.
- **Column groups**: A column group puts one group title above several columns. If columns belong together, for example the parts of an address, use a column group. The cards on a narrow screen show no group titles.
- **Column titles and menu**: Each column has a column title and a menu with its actions, for example to sort, pin or hide it. You can explain a column title, draw it yourself, and add your own actions to the menu.
- **Your own cells**: Draw a cell with your own components, or change its look with classes. The sort, the filter and the export still use the value of the column.

## Rows

- **Rows**: Pass the data in `rows`, with a unique id for each row. To change a few rows of a large or a live table, call `updateRows`. Do not pass a new array.
- **Row height and density**: Each row is 44 pixels high. You can change the height for all rows or for one row, or let the content decide it. On a narrow screen each row is a card, and its content always decides the height.
- **Pinned rows**: Pinned rows stay in view above or below the other rows, for example a total. A sort, a search or a page change does not move them.
- **Row order**: A person can put the rows in their own order, for example the steps of a plan. A sort controls the order, so a person cannot drag a row while a column is sorted.
- **Detail panel**: A detail panel opens under a row and shows more about it, for example the items of an order. Use it for content that does not fit in a column.
- **List view and cards**: The list view shows each row in one wide cell that you draw, without column titles. Cards show every column under each other. A table that is narrower than 672 pixels automatically shows cards.
- **Spanning cells**: One cell can cover several columns or several rows. Use it for a total, or to show a repeated value once. The cards on a narrow screen show each value separately.
- **Large tables**: The table puts only the rows and columns near the view into the page, so 100,000 rows stay fast. You do not have to enable this. Decide only what scrolls: the table itself, or the page around it.

## Sort, filter and page

- **Sorting**: A click on a column title sorts the rows. With `showToolbar`, the Sort button does the same from a menu, unless the table has a toolbar of your own. Cards have no column titles, so they also show the Sort button without a toolbar. If no visible column can be sorted, the button does not show. Use this page to set the first order, sort by several columns, or compare values in your own way.
- **Filtering**: A filter hides the rows that do not match its rules. A person sets the rules in the filter dropdown, and your code can set them too. To find a word in any column, use the search box.
- **Header filters**: Header filters are a row of filter fields under the column titles. If people filter often, use header filters, because the fields are always in view. The fields change the same rules as the filter dropdown.
- **Search**: The search box finds words in several columns at once. If people know a word but not the column, use the search box. For a rule about one column, use a filter.
- **Pagination**: The table shows its rows in pages of 25. You can change the size of a page, fit it to the height, or load each page from a server. After a press on Previous or Next, a table without a `height` scrolls the page to its top, if that top is above the view.

## Selection

- **Row selection**: A person selects rows to do something with them, for example to delete or export them. By default, a click on a row selects it. For a table without a selection, set `rowSelection={false}`.
- **Cell selection**: A person selects a block of cells, as in a spreadsheet, to copy it, fill it or calculate its sum. A click selects the cell and not its row. If a person also selects rows, add `checkboxSelection`.
- **Copy and paste**: With Ctrl or Cmd and C, a person copies cells or rows. With Ctrl or Cmd and V, the person pastes them into `editable` columns. The text has the format of a spreadsheet, so a person can copy between HARMOS UI and Excel or Google Sheets.

## Editing

- **Editing**: A person changes a value directly in its cell, or changes a whole row at once. Use it for short changes, because a separate form takes more time.
- **Checks and errors**: Your app can check a value before the table saves it, and show the person the error. A column can also control how it reads a typed text and where it stores the value.
- **Your own editor**: Show your own component in a cell while a person edits it, for example stars or buttons. If no column type has a suitable editor, use your own.
- **Undo and redo**: A person can undo an edit, a paste or a fill, and redo it. The history works in every table with cells that a person can edit.
- **Formulas**: A cell can hold a formula, like in a spreadsheet. The table shows its result and calculates again after each change. If people need their own calculations in some cells, use formulas.
- **Cells in formulas**: A formula can read a cell in another row, a range of cells or a whole column. A person can write names such as `B2`, or click the cells.
- **Computed columns**: One formula fills a whole column, and it reads the other cells of the same row. A person can add such a column. You do not need to change your code for it.

## Grouping and analysis

- **Row grouping**: Row grouping puts the rows with the same value under one row that a person opens and closes. For a list that has natural groups, such as orders by status, use row grouping.
- **Tree data**: Tree data shows rows that belong under other rows, to any depth. Use it for folders, for a team with its managers, or for places inside other places.
- **Aggregation**: Aggregation calculates one value from the values of a column, for example a sum or an average. Use it to show a total for the table, or for each group of rows.
- **Pivoting**: Pivoting makes new columns from the values of a field, and fills them with sums or other results. Use it to compare two things at once, for example the sales of each shop per size.

## Server data

- **Data source**: A data source is one object that loads the rows from your server. The table calls it for each new sort, filter and page. The table also shows the loading and error states.
- **Lazy loading**: The table loads more rows while a person scrolls, without pages. For a long list on a server, for example messages or measurements, use lazy loading.
- **Groups from a server**: A data source can load a tree, groups, sums and a pivot table. If a person opens a group, the table asks for its rows. If there are too many rows to group in the browser, use a data source.
- **Editing on a server**: A data source can also save. Add `updateRow` to it, and the table sends each edit to your server. If the table has no data source, use `processRowUpdate`.

## Export

- **Export**: A person can download the rows as a CSV or an Excel file, or print them. The export has the rows of every page, after the filter and the sort. With a `dataSource`, the export has only the loaded rows.

## Components

- **Parts of the table**: The table consists of parts, such as the toolbar, the column titles, the rows and the footer. This page shows the name of each part. Change the look of a part with `classes`, or replace the part with your own component in `slots`.
- **Toolbar**: The toolbar is above the table and has the search, the dropdown buttons, the Sort button and the export. Its default buttons show only icons, and a tooltip gives the name of each button. Above cards, the toolbar is one row, and the More button holds the density, the export and the other buttons that do not fit. Add your own buttons to it, or build another toolbar from the same parts.
- **Replace parts**: The prop `slots` replaces whole parts of the table with your own components. If the props and the texts of a part are not sufficient, use `slots`.

## Customization

- **Look**: Change the look of the table with Tailwind classes: for one part, for some rows or cells, or for every table in the theme. Your classes have priority over the HARMOS UI classes.
- **Texts and languages**: The prop `localeText` replaces the English texts of the table, and also the texts for a screen reader. The package has the texts in six languages. You can also change single texts, or write the texts of a different language.
- **Overlays**: An overlay stands in place of the rows. The table shows one if the rows load, if there are no rows, or if the rows did not load. Change its text with `localeText`, or replace it with your own component.
- **Control from outside**: Your buttons can call the methods of the table, and your app can listen to its events. For one action, use a method. To control a part of the state, use a prop such as `sortModel`.
- **Save and restore**: The table can start with a sort, a filter or hidden columns, and your app can save the changes of a person. The state is plain data, so you can store it as JSON in the browser or on your server.
- **Keyboard and accessibility**: A person can use every part of the table without a mouse. The table is one stop of the Tab key, and the arrow keys move inside it. A screen reader announces each change.
