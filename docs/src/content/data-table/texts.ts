import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "texts",
  title: "Texts and languages",
  group: "Customization",
  order: 3,
  summary:
    "The prop `localeText` replaces the English texts of the table, and also the texts for a screen reader. The package has the texts in six languages. You can also change single texts, or write the texts of a different language.",
  api: ["DataTable"],
  props: ["localeText", "label"],
  types: ["DataTableLabels"],
  examples: [
    {
      file: "ReadyLanguage",
      title: "A ready language",
      text: "Import a language from `@romardoinog/harmos-ui-data-table/locales/…`. Pass it as `localeText`. The files are `arabic`, `filipino`, `french`, `german`, `japanese` and `spanish`. An app loads only the languages that it imports. `label` and each `headerName` are not part of `localeText`, so translate them yourself. The built-in messages about a formula error follow the language too, through the text `formulaErrorText`. A message of your app, from a function of `formulaFunctions`, shows as you wrote it. The descriptions of the built-in functions stay in English.",
    },
    {
      file: "ChangeLanguage",
      title: "Change a few texts of a language",
      text: "Spread the language into a new object. After the spread, write your own texts. Create the object outside the component. A text with a number is a function, so it can return different texts for one and for many.",
    },
    {
      file: "RightToLeft",
      title: "From right to left",
      text: 'The Arabic texts do not change the direction of the table. Set `dir="rtl"` on the `html` element. Put `DirectionProvider` around the app. This page is in English, so the example sets `dir` on a `div`. The menus open outside that `div`, so here they still start on the left.',
    },
    {
      file: "ChangeTexts",
      title: "Change a few English texts",
      text: "Pass only the texts that you want to change. The other texts stay in English. To see the text of a book below the table, select the book.",
    },
    {
      file: "Language",
      title: "A language that is not there",
      text: "Keep the texts of the language in one object of your own. This object covers the toolbar, the column menu, the pages and the empty states. The type `DataTableLabels` lists every text that you can change. If you do not give a text, it stays in English.",
    },
    {
      file: "EveryTable",
      title: "The same texts in every table",
      text: "Set `localeText` once in the theme, in the `defaultProps` of `DataTable`. The value can also be a ready language. A table with its own `localeText` changes only the texts in it. Here, the search box of the second table has a different text.",
    },
    {
      file: "Numbers",
      title: "Numbers of a language",
      text: "`formatNumber` writes the numbers of the table itself, for example a page size. `displayedRows` writes the text next to the page buttons. A ready language has both. The `valueFormatter` of each column writes the numbers in its cells.",
    },
  ],
} satisfies DataTableDoc;
