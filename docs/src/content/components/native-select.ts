import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "native-select",
  title: "NativeSelect",
  aliases: ["Native select"],
  group: "Inputs",
  summary:
    "A native select is a field with the select list of the browser. Use it for a form that a person completes on a phone, because the phone shows its own picker. To choose several options, or for a list with the look of the app, use `Select`.",
  api: ["NativeSelect"],
  examples: [
    {
      file: "Controlled",
      title: "Controlled value",
      text: "`onChange` receives the event and the new value. `placeholder` adds a first option, and its value is an empty text.",
    },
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
      text: "`error` makes the field red, and the `helperText` says what is wrong. `disabled` works for the field and for one option.",
    },
    {
      file: "DeliveryForm",
      title: "In a form",
      text: "With a `name`, the form sends the value. With `required` and a `placeholder`, the browser does not send the form until the person chooses an option.",
    },
  ],
} satisfies ComponentDoc;
