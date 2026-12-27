import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "label",
  title: "Label",
  group: "Inputs",
  summary:
    "A label is the name of a control, and `htmlFor` links them. A click on the label also goes to the control. Fields such as `TextField` and `Select` have their own `label`, and `FormControlLabel` puts a text next to a checkbox or a switch.",
  api: ["Label"],
  examples: [
    {
      file: "SettingRow",
      title: "Away from its control",
      text: "If the text and the control are in different places, for example at the two ends of a row, use `Label`. `useId` gives an id that is unique on the page.",
    },
    {
      file: "OwnControl",
      title: "Required",
      text: "`Label` also names a control that is not a part of Harmos UI, here a file input. `required` adds a star to the label. Also set `required` on the control, because a screen reader reads it there.",
    },
  ],
} satisfies ComponentDoc;
