import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "form-control",
  title: "FormControl",
  aliases: ["Form control"],
  group: "Inputs",
  summary:
    "A form control gives a group of checkboxes, radio buttons or switches one label, one help text and one error state. `TextField`, `Select`, `Autocomplete` and `NumberField` already have these parts.",
  api: ["FormControl", "FormControlLabel", "FormGroup"],
  examples: [
    {
      file: "Checkboxes",
      title: "A group of checkboxes",
      text: "`FormControl` holds the `label` of the group and the `helperText`. `FormGroup` stacks the options. Each `FormControlLabel` gives one option its text.",
    },
    {
      file: "RadioButtons",
      title: "A group of radio buttons",
      text: "A `RadioGroup` takes its name from the `label` of the `FormControl`. It needs no `FormGroup`.",
    },
    {
      file: "ErrorState",
      title: "Error",
      text: "If you set `error`, the boxes and the `helperText` become red. The text tells the person what to do.",
    },
    {
      file: "Disabled",
      title: "Disabled",
      text: "`disabled` on the `FormControl` disables each control in it. If the whole group depends on another selection, disable the whole group.",
    },
  ],
} satisfies ComponentDoc;
