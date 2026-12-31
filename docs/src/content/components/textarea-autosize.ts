import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "textarea-autosize",
  title: "TextareaAutosize",
  aliases: ["Textarea autosize"],
  group: "Inputs",
  summary:
    "`TextareaAutosize` is a text area that grows with its text. It has no look of its own. Use it to build your own field. For a field with a label and an error state, use `TextField` with `multiline`.",
  api: ["TextareaAutosize"],
  examples: [
    {
      file: "Basic",
      title: "Grows with its text",
      text: "`minRows` sets the height of the empty field. The default is 3. Give the field its border and padding with `className`.",
    },
    {
      file: "CommentBox",
      title: "Highest number of lines",
      text: "With `maxRows`, the field grows only to that number of lines, and then it scrolls. This box puts the field and a button in one frame.",
    },
  ],
} satisfies ComponentDoc;
