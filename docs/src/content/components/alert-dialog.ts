import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "alert-dialog",
  title: "AlertDialog",
  aliases: ["Alert dialog"],
  group: "Feedback",
  summary:
    "An alert dialog asks for a decision before the app continues, for example before a delete. A click outside it does not close it, but the Escape key does. For a form or a text to read, use `Dialog`.",
  api: ["AlertDialog"],
  examples: [
    {
      file: "WithTrigger",
      title: "With a trigger",
      text: "Pass the button that opens the dialog to `trigger`. The parts inside are the parts of `Dialog`. Each `DialogClose` closes the dialog, and its `onClick` runs the action.",
    },
    {
      file: "WaitForWork",
      title: "Controlled",
      text: "With `open` and `onClose`, the app keeps the state. In this example, the dialog stays open with a `loading` button until the work is complete.",
    },
    {
      file: "ThreeAnswers",
      title: "Three answers",
      text: "Give each button the name of its action, not Yes or No. Put the safe answer first, because the first button gets the focus.",
    },
    {
      file: "WithIcon",
      title: "Icon",
      text: "An icon above the title shows the type of the question. The title also gives this information in words.",
    },
    {
      file: "Widths",
      title: "Width",
      text: "`maxWidth` sets the maximum width: `xs`, `sm` or `md`. `xs` is the default, because a question is short. On a phone, the dialog fills the width.",
    },
  ],
} satisfies ComponentDoc;
