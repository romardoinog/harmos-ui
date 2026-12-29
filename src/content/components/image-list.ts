import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "image-list",
  title: "ImageList",
  aliases: ["Image list"],
  group: "Layout",
  summary:
    "An image list is a grid of pictures with rows of the same height. Use it for a gallery. For pictures that keep their own height, use `Masonry`.",
  api: ["ImageList", "ImageListItem"],
  examples: [
    {
      file: "Basic",
      title: "Pictures",
      text: "Put one `img` with an `alt` text in each `ImageListItem`. The picture fills its place, and the list cuts the parts that do not fit.",
    },
    {
      file: "TitleBar",
      title: "Title and action",
      text: "`title` shows a bar over the picture. `subtitle` adds a second line, and `action` adds a button at the end.",
    },
    {
      file: "Quilted",
      title: "Larger pictures",
      text: "`cols` and `rows` of an item set the number of columns and rows that it uses. Use them to show one picture larger than the other pictures.",
    },
    {
      file: "Columns",
      title: "Columns and rows",
      text: "`cols` of the list takes one number, or one number per breakpoint. `rowHeight` is in pixels. `gap` is in steps of 4px, so `gap={4}` is 16px.",
    },
  ],
} satisfies ComponentDoc;
