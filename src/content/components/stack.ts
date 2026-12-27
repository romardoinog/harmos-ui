import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "stack",
  title: "Stack",
  group: "Layout",
  summary:
    "A stack puts its children in one column or one row, with the same space between them. For rows and columns together, use `Grid`.",
  api: ["Stack"],
  examples: [
    {
      file: "Basic",
      title: "Spacing",
      text: "The default direction is a column. `spacing` uses the scale of Tailwind, in steps of 4px. `spacing={4}` is 16px here, and not 32px as in Material UI.",
    },
    {
      file: "Responsive",
      title: "Direction per breakpoint",
      text: "`direction` and `spacing` accept one value, or one value per breakpoint. This stack is a column on a phone and a row from `sm`.",
    },
    {
      file: "Alignment",
      title: "Alignment",
      text: '`alignItems` places the children across the direction, and `justifyContent` places them along it. With `flexWrap="wrap"`, children that do not fit move to a new line.',
    },
    {
      file: "Dividers",
      title: "Lines between items",
      text: 'Put a `Divider` between two children. In a row, the line needs `orientation="vertical"`.',
    },
    {
      file: "AsList",
      title: "A list",
      text: "Pass another element to `render`. With `<ul />`, a screen reader says how many items the list has.",
    },
  ],
} satisfies ComponentDoc;
