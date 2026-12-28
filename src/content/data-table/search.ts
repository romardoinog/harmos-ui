import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "search",
  title: "Search",
  group: "Sort, filter and page",
  order: 4,
  summary:
    "The search box finds words in several columns at once. If people know a word but not the column, use the search box. For a rule about one column, use a filter.",
  api: ["DataTable", "QuickFilter"],
  props: [
    "showToolbar",
    "filterModel",
    "onFilterModelChange",
    "initialState",
    "ignoreDiacritics",
    "filterDebounceMs",
  ],
  columnOptions: ["getApplyQuickFilterFn", "valueFormatter"],
  methods: ["setQuickFilterValues", "getFilterModel", "getFilterState"],
  types: ["FilterModel", "CellFilter"],
  examples: [
    {
      file: "Box",
      title: "The search box",
      text: "`showToolbar` adds the search as an icon button. A click opens the search box in the toolbar. A row must contain each word, but the words can be in different columns. To find one contact, search for `bright cebu`. A number must match in full. The search ignores dates and booleans.",
    },
    {
      file: "OwnToolbar",
      title: "Search box in your own toolbar",
      text: "`QuickFilter` is the search box as a component. Put it in a `Toolbar` that you pass in `slots`. There, it is an icon button too. A click outside closes the box, but the search stays active, and a dot on the icon shows this. Escape first empties the box, then closes it. `placeholder` sets the text of the empty box.",
    },
    {
      file: "Names",
      title: "Letters with accents",
      text: "With `ignoreDiacritics`, the search treats é as e and ü as u. The word `jose` finds José too. The filters follow the same rule.",
    },
    {
      file: "HiddenColumns",
      title: "Search in hidden columns",
      text: "The search ignores the hidden columns. To search them too, set `quickFilterExcludeHiddenColumns` to `false`. In a table with groups, the search also finds the name of a group whose column is hidden, but not if the name is a date or a boolean. Here, the hidden keywords contain the word `account`.",
    },
    {
      file: "ColumnCheck",
      title: "How a column matches",
      text: "`getApplyQuickFilterFn` returns the check of one word for a column. Here, `5550142` finds a phone number with spaces. The search never reads the notes, because their function returns `null`.",
    },
    {
      file: "OwnField",
      title: "Your own search field",
      text: 'Pass the words in `quickFilterValues` of the `filterModel`. With `quickFilterLogicOperator: "or"`, one of the words is enough. To require every word, set the switch to off.',
    },
  ],
} satisfies DataTableDoc;
