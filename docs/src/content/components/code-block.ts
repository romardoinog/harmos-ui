import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "code-block",
  title: "CodeBlock",
  aliases: ["Code block"],
  group: "Data display",
  summary:
    "A code block shows code with a copy button, and can also show a title and line numbers. It keeps the line breaks and spaces of the code. For one key of the keyboard, use `Kbd`.",
  api: ["CodeBlock"],
  examples: [
    {
      file: "WithTitle",
      title: "Title and line numbers",
      text: "`title` adds a header, for example with the name of the file. `lineNumbers` shows a number for each line. The copy button copies the code without the numbers.",
    },
    {
      file: "Command",
      title: "Without a title",
      text: "If there is no header, the copy button is beside the code. Then `codeLabel` names the code for a screen reader.",
    },
    {
      file: "Changes",
      title: "Changed lines",
      text: "`addedLines` and `removedLines` mark a change with a colour and a sign. `highlightedLines` marks a line that your text refers to.",
    },
    {
      file: "LongCode",
      title: "Long code",
      text: "`maxHeight` is in pixels, and longer code scrolls. `wrap` breaks a long line. Then the code does not scroll sideways.",
    },
    {
      file: "Languages",
      title: "Actions in the header",
      text: "`actions` is before the copy button. In this example, it holds two buttons that select the language.",
    },
    {
      file: "CustomLines",
      title: "Your own lines",
      text: "`CodeBlock` does not colour the code. `renderLine` draws the text of each line. Thus you can connect a highlighter. This example shows the comments in a quiet colour.",
    },
  ],
} satisfies ComponentDoc;
