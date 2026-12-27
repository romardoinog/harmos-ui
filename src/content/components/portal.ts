import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "portal",
  title: "Portal",
  group: "Utilities",
  summary:
    "A portal renders its children in another element of the page. Use it for a part that must be outside its parent. `Dialog`, `Menu` and `Popover` already do this.",
  api: ["Portal"],
  examples: [
    {
      file: "PageNotice",
      title: "In the page",
      text: "Without a `container`, the children go to the end of `document.body`. A parent with `overflow-hidden` then cannot cut them.",
    },
    {
      file: "OwnContainer",
      title: "In your own element",
      text: "Pass an element to `container`. The code puts the text in the first box, and the page shows it in the second box.",
    },
  ],
} satisfies ComponentDoc;
