import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "scroll-area",
  title: "ScrollArea",
  aliases: ["Scroll area"],
  group: "Layout",
  summary:
    "A scroll area is a box that scrolls its content. Its thin scrollbar shows on hover and while the content moves. Use it for a long list in a small space. Give it a height. For the messages of a chat, use `MessageScroller`.",
  api: ["ScrollArea"],
  examples: [
    {
      file: "LongList",
      title: "Vertical",
      text: "If the content is higher than the box, the content scrolls. The box takes the keyboard focus, so the arrow keys scroll it.",
    },
    {
      file: "PictureRow",
      title: "Horizontal",
      text: 'With `orientation="horizontal"`, the content scrolls sideways. Give the content the class `w-max`, so that it keeps its own width.',
    },
    {
      file: "BothWays",
      title: "Both directions",
      text: '`orientation="both"` adds two scrollbars. Use it for content that is wider and higher than the box, for example a timetable.',
    },
    {
      file: "FixedActions",
      title: "Between a title and actions",
      text: "In a column with a fixed height, the class `flex-1` gives the area the space that is left. The title and the buttons stay in view.",
    },
  ],
} satisfies ComponentDoc;
