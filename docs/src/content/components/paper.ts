import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "paper",
  title: "Paper",
  group: "Surfaces",
  summary:
    "Paper is a plain raised block for any content. It has no padding of its own. For a block with a title, content and actions, use `Card`.",
  api: ["Paper"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "`outlined` has a thin border and is the default. `elevation` has a shadow. `square` removes the round corners.",
    },
    {
      file: "Elevations",
      title: "Elevation",
      text: "`elevation` goes from 0 to 5. A higher number gives a stronger shadow. It works only with the variant `elevation`.",
    },
    {
      file: "AsSection",
      title: "Another element",
      text: "A paper is a `div`. If the block has a meaning, pass another element to `render`, for example a section with a title.",
    },
  ],
} satisfies ComponentDoc;
