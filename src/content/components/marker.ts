import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "marker",
  title: "Marker",
  group: "Chat",
  summary:
    "A marker is a short text between the messages of a chat, for example a date, a note or a status. For a line without text outside a chat, use `Divider`.",
  api: ["Marker"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "`text` is the default. `outlined` puts a border around the text, and `divider` draws a line on both sides.",
    },
    {
      file: "Icons",
      title: "Icons",
      text: "`icon` shows before the text. The marker sets the size of the icon.",
    },
    {
      file: "Loading",
      title: "Loading",
      text: "`loading` shows a spinner in place of the icon. From then on, a screen reader reads each new text aloud, so it also reads the result.",
    },
    {
      file: "LinksAndButtons",
      title: "Links and buttons",
      text: "`render` makes the marker another element, for example a button that shows older messages.",
    },
    {
      file: "InChat",
      title: "In a chat",
      text: "Markers between messages show the day, who joined, and who types a message.",
    },
  ],
} satisfies ComponentDoc;
