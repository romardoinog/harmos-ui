import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "accordion",
  title: "Accordion",
  group: "Surfaces",
  summary:
    "An accordion contains sections that open and close. Use it for long content that a person reads in parts, for example a list of questions. For views of equal importance, use `Tabs`.",
  api: ["Accordion", "AccordionItem", "AccordionActions"],
  examples: [
    {
      file: "Questions",
      title: "One open item",
      text: "Each `AccordionItem` needs a `value` and a `summary`. One item is open at a time. `defaultValue` opens an item at the start.",
    },
    {
      file: "Several",
      title: "Several open items",
      text: "With `multiple`, an item stays open when a person opens another one. `disabled` disables one item.",
    },
    {
      file: "Controlled",
      title: "Controlled value",
      text: "`value` contains the names of the open items, and `onChange` receives the new names. Use them to open all items with a button.",
    },
    {
      file: "Settings",
      title: "Actions",
      text: "`AccordionActions` puts buttons at the end of a section. The `summary` accepts any content, for example a title and the current value.",
    },
  ],
} satisfies ComponentDoc;
