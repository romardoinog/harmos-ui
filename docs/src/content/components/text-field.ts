import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "text-field",
  title: "TextField",
  aliases: ["Text field"],
  group: "Inputs",
  summary:
    "A text field is a field for text, with its label, help text and error state. For a number with steps, use `NumberField`. To choose from a list, use `Select` or `Autocomplete`.",
  api: ["TextField"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "`outlined` is the default. Use one variant for all fields of a form.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are three sizes. `medium` is the default.",
    },
    {
      file: "States",
      title: "States",
      text: "`required` adds a star to the label. The other props go to the `input`, for example `type`, `placeholder` and `readOnly`.",
    },
    {
      file: "Validation",
      title: "Error",
      text: "`error` makes the field red, and the `helperText` says what is wrong. This example checks the value after the person leaves the field.",
    },
    {
      file: "Adornments",
      title: "Icons and units",
      text: "`startAdornment` and `endAdornment` accept a text, an icon or an `IconButton`.",
    },
    {
      file: "Multiline",
      title: "Several lines",
      text: "With `multiline`, the field grows with its text. After `maxRows` lines, it does not grow more, and it scrolls.",
    },
  ],
} satisfies ComponentDoc;
