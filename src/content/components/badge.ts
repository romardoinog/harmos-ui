import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "badge",
  title: "Badge",
  group: "Data display",
  summary:
    "A badge puts a count or a dot on the corner of its child, for example the number of new messages on an icon. For a separate word, use `Chip`.",
  api: ["Badge"],
  examples: [
    {
      file: "Counts",
      title: "Counts",
      text: "`badgeContent` is the count. Also put the count in the `aria-label` of the button, so that a screen reader says it.",
    },
    {
      file: "Dot",
      title: "Dot",
      text: "The variant `dot` shows that something is new, without a number.",
    },
    {
      file: "Limits",
      title: "Highest count and zero",
      text: "A count above `max` shows as `99+`. If you do not set `showZero`, a count of 0 hides the badge.",
    },
    {
      file: "Corners",
      title: "Corners",
      text: "`anchorOrigin` sets the corner. The default is the top right corner.",
    },
    {
      file: "ChangingCount",
      title: "A count that changes",
      text: "The badge changes with the state of the app. If the cart is empty, the badge disappears.",
    },
  ],
} satisfies ComponentDoc;
