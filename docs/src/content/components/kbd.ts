import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "kbd",
  title: "Kbd",
  group: "Data display",
  summary:
    "`Kbd` shows a key of the keyboard, for example in a list of shortcuts. It shows the key only, so the app must listen to the keyboard. For code, use `CodeBlock`.",
  api: ["Kbd", "KbdGroup"],
  examples: [
    {
      file: "Keys",
      title: "Keys",
      text: "The children are the name of the key. An icon can be beside the name.",
    },
    {
      file: "Shortcuts",
      title: "Shortcuts",
      text: "`KbdGroup` puts keys side by side. Use it for keys that a person presses together.",
    },
    {
      file: "InControls",
      title: "In a field and a button",
      text: "Put a key at the end of a field or beside the text of a button. Then a person learns the shortcut where they need it.",
    },
  ],
} satisfies ComponentDoc;
