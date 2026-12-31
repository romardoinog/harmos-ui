import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "radio-group",
  title: "RadioGroup",
  aliases: ["Radio group"],
  group: "Inputs",
  summary:
    "A radio group shows all its options, and a person chooses one of them. For more than about five options, use `Select`. To choose several options, use `Checkbox`.",
  api: ["RadioGroup", "Radio"],
  examples: [
    {
      file: "Basic",
      title: "Choose one option",
      text: "Give each `Radio` a `value`. Put it in a `FormControlLabel`. The `label` of the `FormControl` names the group.",
    },
    {
      file: "Row",
      title: "In a row",
      text: "`row` puts short options beside each other. A single `Radio` can be `disabled`.",
    },
    {
      file: "ColoursAndSizes",
      title: "Colours and sizes",
      text: "Set `color` and `size` on each `Radio`. The group does not give these props to its radios.",
    },
    {
      file: "Delivery",
      title: "Controlled value",
      text: "`onChange` receives the event and the `value` of the chosen `Radio`. Here, the price depends on it.",
    },
    {
      file: "Quiz",
      title: "Error",
      text: "`error` on the `FormControl` marks every option. This example checks the answer after a click on the button.",
    },
  ],
} satisfies ComponentDoc;
