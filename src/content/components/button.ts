import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "button",
  title: "Button",
  group: "Inputs",
  summary:
    "A button starts an action, for example Save or Delete. For a button with only an icon, use `IconButton`.",
  api: ["Button"],
  examples: [
    {
      file: "Variants",
      title: "Variants",
      text: "Use `contained` for the main action of a block, `outlined` for the second action, and `text` for the others.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: "`color` works with every variant. Use `error` for an action that deletes something.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are three sizes. `medium` is the default. A button and a text field of the same size have the same height, so they align in a row.",
    },
    {
      file: "Icons",
      title: "Icons",
      text: "`startIcon` and `endIcon` accept any icon. The button sets the size of the icon.",
    },
    {
      file: "Loading",
      title: "Loading",
      text: "With `loading`, the button shows a spinner, blocks a second click and keeps its width. It also keeps the keyboard focus. A button with `disabled` loses the focus, unless you set `focusableWhenDisabled`.",
    },
    {
      file: "AsLink",
      title: "Links",
      text: "With `href`, the button is a link. To use the link of a router, pass it to `render`.",
    },
    {
      file: "CustomVariant",
      title: "Your own variant",
      text: "`dashed` is not a part of Harmos UI. The theme of this site adds it. The guide New variants and colours shows the procedure.",
    },
  ],
} satisfies ComponentDoc;
