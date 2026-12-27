import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "command",
  title: "Command",
  group: "Navigation",
  summary:
    "`Command` shows a search field above a list of actions or pages. Use it to go to any part of an app with a few letters. To select a value in a form, use `Autocomplete`.",
  api: ["Command", "CommandDialog"],
  examples: [
    {
      file: "Groups",
      title: "Groups",
      text: "`groups` holds the options. Type text to filter the options. Press the arrow keys to move between the options. Press Enter to select an option. `onSelect` receives the selected option.",
    },
    {
      file: "KeywordsAndKeys",
      title: "Keywords and keys",
      text: "`keywords` are other words that find an option. Type “bin” to find Delete. `shortcut` only shows the keys. Thus the app must listen to them. An option can have its own `onSelect`.",
    },
    {
      file: "InWindow",
      title: "In a dialog",
      text: "`CommandDialog` shows the same list in a dialog. `trigger` is the button that opens the dialog. The dialog closes when a person selects an option.",
    },
    {
      file: "OpenWithKeys",
      title: "Open with the keyboard",
      text: "To open the dialog with Ctrl+J or Cmd+J, set `open` yourself. Also keep a button, because a phone has no such keys.",
    },
    {
      file: "FindPerson",
      title: "Your own texts",
      text: "`placeholder` and `emptyText` change the texts. `aria-label` names the field and the list. A group needs no `label`. `icon` takes any small element, for example an `Avatar`.",
    },
  ],
} satisfies ComponentDoc;
