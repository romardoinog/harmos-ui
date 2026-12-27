import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "direction",
  title: "Direction",
  group: "Utilities",
  summary:
    "`DirectionProvider` tells the components the direction of the text. Use it for a language that people read from right to left, for example Arabic or Hebrew. It changes the arrow keys and the placements, but not the page, so also set `dir` on `<html>`.",
  api: ["DirectionProvider", "useDirection"],
  examples: [
    {
      file: "RightToLeft",
      title: "Right to left",
      text: "The slider starts on the right, and the left arrow key increases its value. This example sets `dir` on its own box. In an app, set it on `<html>`, because a menu or a dialog opens outside such a box.",
    },
    {
      file: "ReadDirection",
      title: "Read the direction",
      text: "`useDirection` returns the direction of the nearest provider. Use it for a part that must follow the direction of the text, for example an arrow.",
    },
  ],
} satisfies ComponentDoc;
