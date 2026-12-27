import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "checkbox",
  title: "Checkbox",
  group: "Inputs",
  summary:
    "Use a checkbox to let a person select several items or accept a rule. For a setting that has an immediate effect, use `Switch`. For one selection from a few options, use `RadioGroup`.",
  api: ["Checkbox", "FormControlLabel", "FormGroup"],
  examples: [
    {
      file: "Basic",
      title: "With a label",
      text: "`FormControlLabel` gives the checkbox its text. A person can also click the text. `FormGroup` stacks several checkboxes.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: "`color` sets the colour of a selected box. If a checkbox has no visible text, set an `aria-label`.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are three sizes. `medium` is the default. The size of the text does not change.",
    },
    {
      file: "LabelPlacement",
      title: "Place of the label",
      text: "`labelPlacement` puts the text on another side of the box. `end` is the default.",
    },
    {
      file: "SelectAll",
      title: "Select all",
      text: "`indeterminate` shows a line in the box. If only some of the items below are selected, set `indeterminate`.",
    },
  ],
} satisfies ComponentDoc;
