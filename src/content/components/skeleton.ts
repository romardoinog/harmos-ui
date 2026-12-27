import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "skeleton",
  title: "Skeleton",
  group: "Feedback",
  summary:
    "A skeleton is a grey shape in the place of content that is not loaded yet. It keeps the space free, so the page moves less when the content arrives. For an action in progress, use `CircularProgress`.",
  api: ["Skeleton"],
  examples: [
    {
      file: "Shapes",
      title: "Shapes",
      text: "`variant` sets the shape: `text`, `circular`, `rounded` or `rectangular`. Set `width` and `height` in pixels or as a CSS length.",
    },
    {
      file: "TextSize",
      title: "Size of the text",
      text: "The variant `text` gets its height from the text size around it. Put it in a `Typography` with the variant of the real text.",
    },
    {
      file: "Animation",
      title: "Animation",
      text: "The shape pulses. `none` keeps it still. If a person asks the system for less motion, it also stays still.",
    },
    {
      file: "LoadingCard",
      title: "Card that loads",
      text: "Give the skeleton the size of the real content. A screen reader does not read the skeleton, so set `aria-busy` on the block.",
    },
  ],
} satisfies ComponentDoc;
