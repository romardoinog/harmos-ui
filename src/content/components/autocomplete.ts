import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "autocomplete",
  title: "Autocomplete",
  group: "Inputs",
  summary:
    "A field that filters a long list while a person types. The person must select one of the options. For a short list, use `Select`.",
  api: ["Autocomplete"],
  examples: [
    {
      file: "Basic",
      title: "Choose one option",
      text: "Give each option a `value` and a `label`. The field filters by the label. An option with `disabled` stays in the list, but a person cannot select it.",
    },
    {
      file: "Multiple",
      title: "Choose several options",
      text: "With `multiple`, each selected option is a chip before the text. The value is then a list of options.",
    },
    {
      file: "Controlled",
      title: "Controlled value",
      text: "`value` is the whole option, not only its `value` field. `onChange` receives the new option, or null if the person clears the field.",
    },
    {
      file: "ServerOptions",
      title: "Options from a server",
      text: "`onInputChange` receives the text while the person types. The server picks the options, so `disableFilter` shows each one that it returns. Until the options arrive, set `loading`. This example searches only after the person pauses.",
    },
    {
      file: "States",
      title: "States",
      text: "With `error`, the `helperText` says what is wrong. `required` adds a star to the label.",
    },
  ],
} satisfies ComponentDoc;
