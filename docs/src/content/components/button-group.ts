import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "button-group",
  title: "ButtonGroup",
  aliases: ["Button group"],
  group: "Inputs",
  summary:
    "A button group joins related buttons in one block. Each button starts its own action. If a button must stay selected, use `ToggleButtonGroup`.",
  api: ["ButtonGroup"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "Set `variant` on the group, and each `Button` in it uses the same variant. `outlined` is the default. Give each group an `aria-label`.",
    },
    {
      file: "ColoursAndSizes",
      title: "Colours and sizes",
      text: "`color` and `size` also apply to each button. The group passes each of the four sizes `xs`, `sm`, `md` and `lg` to its buttons. A button with its own `color` or `size` keeps it.",
    },
    {
      file: "Vertical",
      title: "Vertical",
      text: 'With `orientation="vertical"`, the group shows the buttons in a column.',
    },
    {
      file: "FullWidth",
      title: "Full width",
      text: "With `fullWidth`, the group is as wide as its parent. All buttons get the same width.",
    },
    {
      file: "EditorToolbar",
      title: "In a toolbar",
      text: "Two groups in a `Toolbar` separate different types of actions. A button with only an icon needs an `aria-label`.",
    },
  ],
} satisfies ComponentDoc;
