import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "click-away-listener",
  title: "ClickAwayListener",
  aliases: ["Click-away listener"],
  group: "Utilities",
  summary:
    "A click-away listener runs a function when a person clicks outside its children. Use it for your own panel. `Menu`, `Popover` and `Dialog` close after such a click without it.",
  api: ["ClickAwayListener"],
  examples: [
    {
      file: "OwnPanel",
      title: "Close a panel",
      text: "The listener is around the button and the panel. Thus a click on the button is not an outside click. A click on any other part of the page closes the panel.",
    },
    {
      file: "ClearSelection",
      title: "Clear a selection",
      text: "Select a book. Then click outside the list. The click clears the selection.",
    },
  ],
} satisfies ComponentDoc;
