import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "timeline",
  title: "Timeline",
  group: "Layout",
  summary:
    "A timeline shows events in time sequence, for example the history of an order. For the steps of a form, use `Stepper`.",
  api: ["Timeline", "TimelineItem"],
  examples: [
    {
      file: "Basic",
      title: "Events",
      text: "For each event, put one `TimelineItem` in the `Timeline`. The item draws its own dot and line, so you add no other parts.",
    },
    {
      file: "Times",
      title: "Times",
      text: "`oppositeContent` shows before the line. Use it for the time or the date of the event.",
    },
    {
      file: "Colours",
      title: "Colours and variants",
      text: "`color` sets the colour of the dot. `outlined` shows an empty dot, for example for a future event.",
    },
    {
      file: "Icons",
      title: "Icons",
      text: "`icon` shows in a larger dot. A screen reader does not read the icon, so the text must say what happened.",
    },
    {
      file: "OrderHistory",
      title: "The history of an order",
      text: "An item accepts any content, for example a title with a second line. Build the items from your data.",
    },
  ],
} satisfies ComponentDoc;
