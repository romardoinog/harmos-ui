import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "masonry",
  title: "Masonry",
  group: "Layout",
  summary:
    "Masonry puts blocks of different heights in columns, without gaps between them. Use it for notes or pictures. If the blocks must align in rows, use `Grid`.",
  api: ["Masonry"],
  examples: [
    {
      file: "Notes",
      title: "Blocks",
      text: "The blocks fill the first column from top to bottom, and then the next column. If people must read the blocks from left to right, do not use `Masonry`.",
    },
    {
      file: "Columns",
      title: "Columns and spacing",
      text: "`columns` accepts one number, or one per breakpoint. `spacing` is in steps of 4px, so `spacing={2}` is 8px.",
    },
    {
      file: "Pictures",
      title: "Pictures",
      text: "Each picture keeps its own height. If the pictures must have one height, use `ImageList`.",
    },
  ],
} satisfies ComponentDoc;
