import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "transitions",
  title: "Transitions",
  group: "Utilities",
  summary:
    "Transitions are five components that show and hide their children with a short movement. `in` sets if the children show. If a person asks the system for less motion, the children change immediately.",
  api: ["Fade", "Grow", "Slide", "Zoom", "Collapse"],
  examples: [
    {
      file: "AllTransitions",
      title: "The five transitions",
      text: "Click the button to compare them. Because `Slide` always comes from below, put it in a box with `overflow-hidden`.",
    },
    {
      file: "MoreDetails",
      title: "More details",
      text: "`Collapse` opens to the height of its children and moves the content below it. For a list of such parts, use `Accordion`.",
    },
    {
      file: "Duration",
      title: "Duration and delay",
      text: "A transition takes 200ms. There is no `timeout` prop. Use the classes `duration-*` and `delay-*` in `className`.",
    },
    {
      file: "KeepState",
      title: "Keep the state",
      text: "A transition removes hidden children from the page. With `keepMounted`, they stay, so the field keeps its text.",
    },
  ],
} satisfies ComponentDoc;
