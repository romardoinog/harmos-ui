import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "bubble",
  title: "Bubble",
  group: "Chat",
  summary:
    "The box around the text of one chat message. It is as wide as its text, to a maximum of 80% of the row. To add the avatar, the name and the time, put it into a `Message`.",
  api: ["Bubble", "BubbleGroup"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "`soft` is the default. `filled` is the most visible, and `text` has no box.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: "`color` sets the background or the border. The variant `text` has neither, so it ignores the colour.",
    },
    {
      file: "Sides",
      title: "Sides",
      text: '`align="end"` puts the bubble on the other side. In a `Message`, set `align` on the message only.',
    },
    {
      file: "OnePerson",
      title: "Bubbles of one person",
      text: "A `BubbleGroup` puts bubbles close together. The larger gap shows where another person starts.",
    },
    {
      file: "Reactions",
      title: "Reactions",
      text: "`reactions` overlaps the lower edge. Give each icon an `aria-label`, so that a screen reader knows what the count means.",
    },
    {
      file: "ShowMore",
      title: "Long text",
      text: "A bubble accepts any content, for example a button that shows the rest of a long message.",
    },
  ],
} satisfies ComponentDoc;
