import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "select",
  title: "Select",
  group: "Inputs",
  summary:
    "A select is a field where a person chooses from a short list. For a long list, use `Autocomplete`. If there are only a few options and space to show them, use `RadioGroup`.",
  api: ["Select"],
  examples: [
    {
      file: "Controlled",
      title: "Choose one option",
      text: "Pass a list as `options`. Each option has a `value` and a `label`. `onChange` receives the event and the new value.",
    },
    {
      file: "Multiple",
      title: "Choose several options",
      text: "With `multiple`, the value is a list. The list of options stays open, so that a person can choose more.",
    },
    {
      file: "Variants",
      title: "Variants",
      text: "`outlined` is the default. Use one variant for all fields of a form.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are three sizes. In a toolbar or above a table, use `small`.",
    },
    {
      file: "States",
      title: "States",
      text: "With `error`, the `helperText` says what is wrong. The field or one option can be `disabled`.",
    },
    {
      file: "TaskFilter",
      title: "Filter a list",
      text: "An option with the value null means no filter. A `Select` without a `label` needs an `aria-label`.",
    },
  ],
} satisfies ComponentDoc;
