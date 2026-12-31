import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "popover",
  title: "Popover",
  group: "Utilities",
  summary:
    "A popover is a dropdown for a few details or a short form, and it takes the focus. For a list of actions, use `Menu`. For a short hint, use `Tooltip`.",
  api: ["Popover"],
  examples: [
    {
      file: "WithTrigger",
      title: "Trigger",
      text: "Pass the button to `trigger`. The popover then needs no state in your app. If a person presses Escape or clicks outside, it closes. Give the popover a name with `aria-label`, because a screen reader says it when the popover opens.",
    },
    {
      file: "Placements",
      title: "Placement",
      text: "`placement` sets the side of the button, and `-start` or `-end` sets the edge that aligns. If a side has no space, the popover uses another side.",
    },
    {
      file: "ShortForm",
      title: "Controlled",
      text: "With `open`, `onOpen` and `onClose`, the app keeps the state. This form uses the state to close the popover after a click on `Save`.",
    },
    {
      file: "SharedPopover",
      title: "One popover for many buttons",
      text: "If many buttons open the same popover, do not set `trigger`. Pass the element to `anchorEl`.",
    },
  ],
} satisfies ComponentDoc;
