import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "transfer-list",
  title: "TransferList",
  aliases: ["Transfer list"],
  group: "Inputs",
  summary:
    "A transfer list shows two lists. A person chooses items and moves them from one list to the other. If the person must see the chosen items and the other items, use it. If the space is small, use `Autocomplete` with `multiple`.",
  api: ["TransferList"],
  examples: [
    {
      file: "Basic",
      title: "Two lists",
      text: "`options` holds the items of both lists. `value` holds the values in the second list. `onChange` receives only the new values, without an event.",
    },
    {
      file: "TeamMembers",
      title: "Your own texts",
      text: "Give the lists and the buttons names that fit your items. A person cannot choose an option with `disabled`, so it stays in its list.",
    },
    {
      file: "Limit",
      title: "A limit",
      text: "Your app decides what to keep. This example ignores a move that gives more than three items.",
    },
  ],
} satisfies ComponentDoc;
