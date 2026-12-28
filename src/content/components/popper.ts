import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "popper",
  title: "Popper",
  group: "Utilities",
  summary:
    "A popper keeps its children at an element, with no look and no focus of its own. Use it to build a floating part. For a complete floating part, use `Popover`, `Menu` or `Tooltip`.",
  api: ["Popper"],
  examples: [
    {
      file: "OwnHint",
      title: "At an element",
      text: "Pass the element to `anchorEl`. Set `open`. The children give the look, here a `Paper`. `offset` is the space between the element and the children, in pixels.",
    },
    {
      file: "Placements",
      title: "Placement",
      text: "`placement` sets the side of the element. If this side has no space, the popper uses another side.",
    },
    {
      file: "PressOutside",
      title: "Close on an outside click",
      text: "A popper does not close automatically, and it has no `onClose`. To close it on a click outside, put one element that holds the button and the popper in a `ClickAwayListener`. A second press on the button also closes it.",
    },
  ],
} satisfies ComponentDoc;
