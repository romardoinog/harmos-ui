import { type DataTableDoc } from "../../types/docs.types";

export default {
  slug: "row-pinning",
  title: "Pinned rows",
  group: "Rows",
  order: 3,
  summary:
    "Pinned rows stay in view above or below the other rows, for example a total. A sort, a search or a page change does not move them.",
  api: ["DataTable"],
  props: ["pinnedRows"],
  methods: ["updateRows", "getRow", "getRowNode"],
  types: ["PinnedRows", "RowUpdate"],
  examples: [
    {
      file: "TotalRow",
      title: "A total below the rows",
      text: "Pass the row in the list `bottom` of `pinnedRows`. Give it the same fields as the other rows and an id of its own. Do not add it to `rows`.",
    },
    {
      file: "TopAndBottom",
      title: "Rows at both edges",
      text: "`top` and `bottom` can hold several rows. With a `height`, they stay in view while the other rows scroll. On a narrow screen, they are cards, and they scroll with the other cards.",
    },
    {
      file: "PinButton",
      title: "Let a person pin a row",
      text: "Keep the pinned ids in the state of the app. Put each row in `rows` or in `pinnedRows`, but never in both.",
    },
    {
      file: "UpdatePinned",
      title: "Change a pinned row",
      text: "`updateRows` also finds a pinned row by its id. The new values stay until `pinnedRows` gets a new object. Only the prop `pinnedRows` can remove a pinned row.",
    },
  ],
} satisfies DataTableDoc;
