import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "header-filters",
  title: "Header filters",
  group: "Sort, filter and page",
  order: 3,
  summary:
    "Header filters are a row of filter fields under the column titles. If people filter often, use header filters, because the fields are always in view. The fields change the same rules as the filter dropdown.",
  api: ["DataTable"],
  props: [
    "headerFilters",
    "headerFilterHeight",
    "disableColumnFilter",
    "filterModel",
    "onFilterModelChange",
    "initialState",
    "filterDebounceMs",
  ],
  columnOptions: ["renderHeaderFilter", "filterable", "filterOperators"],
  methods: ["upsertFilterItem", "deleteFilterItem", "getFilterModel"],
  types: ["FilterItem"],
  examples: [
    {
      file: "Basic",
      title: "Fields under the titles",
      text: "`headerFilters` adds a field for each column. The `type` of the column decides if a person types a value or selects one. The small button in front of the field changes the operator. A column with only one operator, such as Screen, has no such button.",
    },
    {
      file: "StartRule",
      title: "Start with a filter",
      text: "The fields show the rules of the table. Here, `initialState` sets a rule for Rooms and one for Rent. The button of each field shows its operator.",
    },
    {
      file: "HeaderOnly",
      title: "Without the filter dropdown",
      text: "`disableColumnFilter` removes the filter dropdown and its buttons. The fields under the column titles stay. A column with `filterable: false` has an empty space there.",
    },
    {
      file: "OwnField",
      title: "Your own field",
      text: "`renderHeaderFilter` draws your own field and gets the `api` of the table. To add a rule, use `upsertFilterItem`. To remove it, use `deleteFilterItem`. To keep the space empty, return `null`.",
    },
    {
      file: "Height",
      title: "Height and scrolling",
      text: "`headerFilterHeight` sets the height of the row in pixels. The fields stay in view while the rows scroll.",
    },
  ],
} satisfies DataTableDoc;
