import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "hover-card",
  title: "HoverCard",
  aliases: ["Hover card"],
  group: "Utilities",
  summary:
    "A hover card shows a preview of the page that a link opens, on hover and on keyboard focus. A touch screen has no hover, so show only content that the linked page also has. `Popover` is for content at a button, and `Tooltip` is for one short text.",
  api: ["HoverCard"],
  examples: [
    {
      file: "PersonInText",
      title: "In a text",
      text: "`trigger` is the link, and the children are the content of the card. The card stays open while the pointer is on it.",
    },
    {
      file: "WithPicture",
      title: "With a picture",
      text: "The card has a fixed width and some padding. Change both with `className`. This example does this for a picture that reaches the edges.",
    },
    {
      file: "Placements",
      title: "Placement",
      text: "`placement` sets the side of the link where the card opens. If that side has no space, the card opens on another side.",
    },
    {
      file: "Delays",
      title: "Delays",
      text: "`enterDelay` is the delay before the card opens, and `leaveDelay` is the delay before it closes after the pointer leaves. Both are in milliseconds. If the pointer only passes the link, the delay keeps the card closed.",
    },
  ],
} satisfies ComponentDoc;
