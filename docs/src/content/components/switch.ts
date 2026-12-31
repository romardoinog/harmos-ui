import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "switch",
  title: "Switch",
  group: "Inputs",
  summary:
    "A switch enables or disables one setting immediately. If the choice applies only after a person sends the form, use `Checkbox`.",
  api: ["Switch"],
  examples: [
    {
      file: "Basic",
      title: "With a label",
      text: "`FormControlLabel` gives the switch its text. A click on the text works too.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: "`color` sets the colour of a switch that is on. A switch without a visible text needs an `aria-label`.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are two sizes. `medium` is the default.",
    },
    {
      file: "Settings",
      title: "Controlled value",
      text: '`onChange` receives the event and the new state. Here, the first switch can disable the other two. `labelPlacement="start"` puts the text before the switch.',
    },
  ],
} satisfies ComponentDoc;
