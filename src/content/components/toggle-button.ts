import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "toggle-button",
  title: "ToggleButton",
  aliases: ["Toggle button"],
  group: "Inputs",
  summary:
    "A toggle button stays on or off after a click. Use it alone or in a group, for example for the views of a list. For buttons that each start an action, use `ButtonGroup`. For the parts of a page, use `Tabs`.",
  api: ["ToggleButtonGroup", "ToggleButton"],
  examples: [
    {
      file: "Exclusive",
      title: "One at a time",
      text: "With `exclusive`, the value is the `value` of one button. If a person clicks that button again, the button changes to off, and the value is null.",
    },
    {
      file: "Multiple",
      title: "Several at once",
      text: "Without `exclusive`, the value is a list. Each button changes between on and off independently of the other buttons. A button with only an icon needs an `aria-label`.",
    },
    {
      file: "ViewSwitch",
      title: "One button is always on",
      text: "If the page always needs a value, ignore null in `onChange`. Then one button always stays on.",
    },
    {
      file: "ColoursAndSizes",
      title: "Colours and sizes",
      text: "Set `color` and `size` on each `ToggleButton`. The group does not give these props to its buttons.",
    },
    {
      file: "Vertical",
      title: "Vertical",
      text: 'With `orientation="vertical"`, the buttons are in one column.',
    },
    {
      file: "Standalone",
      title: "Without a group",
      text: "A single button accepts `pressed` and `onPressedChange`. It needs no `value`.",
    },
  ],
} satisfies ComponentDoc;
