import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "divider",
  title: "Divider",
  group: "Data display",
  summary:
    "A divider is a thin line between two parts of a page. If empty space already separates the parts, do not use the line.",
  api: ["Divider"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "`fullWidth` goes from one side to the other side. `middle` keeps space on both sides.",
    },
    {
      file: "WithText",
      title: "Text in the line",
      text: "The divider shows its children in the middle of the line. Use it between two options for the same task.",
    },
    {
      file: "Vertical",
      title: "Vertical",
      text: 'If you set `orientation="vertical"`, the line separates parts of a row. The parent must be a `flex` box.',
    },
    {
      file: "InList",
      title: "In a list",
      text: "`inset` starts at the text of a list with avatars. Pass `render={<li />}`, because a list takes only `li` elements.",
    },
  ],
} satisfies ComponentDoc;
