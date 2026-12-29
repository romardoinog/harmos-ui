import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "number-field",
  title: "NumberField",
  aliases: ["Number field"],
  group: "Inputs",
  summary:
    "A number field is a field for a number, with one button to decrease it and one to increase it. If the exact number is less important, use `Slider`. For a phone number or a code, use `TextField`.",
  api: ["NumberField"],
  examples: [
    {
      file: "Limits",
      title: "Limits and steps",
      text: "`min` and `max` set the limits of the number. `step` sets how much one click adds or subtracts.",
    },
    {
      file: "Variants",
      title: "Variants",
      text: "The field has the same variants as `TextField`. `outlined` is the default.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are three sizes. `medium` is the default. A field fills its parent, so here `className` sets its maximum width.",
    },
    {
      file: "Formats",
      title: "Formats",
      text: "`format` accepts the options of `Intl.NumberFormat`, for example a currency, a percentage or a unit. The value stays a plain number.",
    },
    {
      file: "States",
      title: "States",
      text: "With `error`, the `helperText` says what is wrong. With `readOnly`, a person can select the number but not change it.",
    },
    {
      file: "TicketOrder",
      title: "Controlled value",
      text: "`onChange` receives the event and the number. If the field is empty, the number is null. Make sure that your code handles that case.",
    },
  ],
} satisfies ComponentDoc;
