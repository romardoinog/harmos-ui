Harmos UI keeps the component names and most props of Material UI. The look moves from JavaScript to Tailwind classes.

## Steps

1. [Install the packages](/guides/installation) beside Material UI. Both can run in one app.
2. On one page, replace the import `@mui/material` with `@romardoinog/harmos-ui`.
3. Change the props in the table below.
4. Move the theme. `styleOverrides` becomes `classes`, and `variants` keeps its shape with `classes` in place of `style`.
5. Move `palette`, `shape` and `typography` to [CSS variables](/guides/colours).
6. Repeat these steps for the next page. After the last page, remove Material UI.

## Props that change

| Material UI                                       | Harmos UI                                                   |
| ------------------------------------------------- | ----------------------------------------------------------- |
| `sx={{ mt: 2 }}`                                  | `className="mt-4"`                                          |
| `component={Link}`                                | `render={<Link to="…" />}`                                  |
| `slotProps`, `styleOverrides`                     | `classes`                                                   |
| `spacing={2}` is 16px                             | `spacing={4}` is 16px                                       |
| `<Grid offset={2}>` counts from the previous item | `<Grid offset={2}>` counts from the first column of the row |
| `<Select><MenuItem /></Select>`                   | `<Select options={[{ value, label }]} />`                   |
| `<Tabs><Tab /></Tabs>`                            | `<Tabs tabs={<Tab />}>` with one `TabPanel` for each tab    |
| `<AccordionSummary>`                              | `<AccordionItem summary="…">`                               |
| `<Dialog open onClose>`                           | The same, or `trigger={<Button />}` without your own state  |
| `<Snackbar open message>`                         | `useSnackbar().enqueueSnackbar({ message })`                |
| `CssBaseline`                                     | `baseline.css`                                              |

## Events that change

The new value is the second argument of most `onChange` callbacks.

| Material UI                                   | Harmos UI                     |
| --------------------------------------------- | ----------------------------- |
| `Select`: `(event) => event.target.value`     | `(event, value) => value`     |
| `Checkbox`: `(event) => event.target.checked` | `(event, checked) => checked` |

These callbacks receive only the new value, without an event:

- `onChange` of `Accordion`, `BottomNavigation`, `Calendar`, `Carousel`, `DatePicker`, `Pagination` and `TransferList`
- `onPageChange` and `onRowsPerPageChange` of `TablePagination`
- The callbacks of the [data table](/data-table) that end in `Change`, for example `onSortModelChange`

## The theme, side by side

Material UI:

```tsx
createTheme({
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 8 } },
      variants: [
        { props: { variant: "dashed" }, style: { border: "1px dashed" } },
      ],
    },
  },
});
```

Harmos UI:

```tsx
createTheme({
  components: {
    Button: {
      defaultProps: { size: "small" },
      classes: { root: "rounded-lg" },
      variants: [
        {
          props: { variant: "dashed" },
          classes: { root: "border border-dashed" },
        },
      ],
    },
  },
});
```

## The parts of MUI X

| MUI X                                           | Harmos UI                                           |
| ----------------------------------------------- | --------------------------------------------------- |
| `DataGrid`, `DataGridPro` and `DataGridPremium` | [Data table](/data-table), in its own package       |
| `DateCalendar`                                  | [Calendar](/components/calendar)                    |
| `DatePicker`                                    | [Date picker](/components/date-picker)              |
| `DateRangePicker`                               | [Date picker](/components/date-picker) with `range` |

## The data table

The data table has the released features of the three data grids. Most props and methods keep their names. These names differ:

| MUI X Data Grid                      | Harmos UI                                               |
| ------------------------------------ | ------------------------------------------------------- |
| `GridColDef`                         | `DataTableColumn`                                       |
| `useGridApiRef`                      | `useDataTableApiRef`                                    |
| `useGridApiContext`                  | `useDataTable`, which returns the methods without a ref |
| `useGridSelector`                    | `useDataTableValue`                                     |
| `pinnedColumns={{ left, right }}`    | `pinnedColumns={{ start, end }}`                        |
| `align: "left"` and `align: "right"` | `align: "start"` and `align: "end"`                     |
| `event.defaultMuiPrevented`          | `event.defaultTablePrevented`                           |
| `localeText={{ noRowsLabel }}`       | `localeText={{ noRows }}`                               |
| `sx`, `slotProps`                    | `classes`, or your own component in `slots`             |

`label` is a required prop. On a narrow screen, each row is a card. To keep the table, set `layout="table"`. The page [All props, options and methods](/data-table/reference) lists every name.

## Not included

- `freeSolo` on `Autocomplete`
- The Material icons. Use any icon library.
- The charts, the tree view and the time pickers of MUI X
- The charts and the AI assistant of the MUI X Data Grid
