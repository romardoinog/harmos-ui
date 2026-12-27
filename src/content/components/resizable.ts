import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "resizable",
  title: "Resizable",
  group: "Layout",
  summary:
    "Resizable panels have a line between them, and a person moves the line to resize them. Use it for a work screen with a list next to its content. For columns with a fixed size, use `Grid`.",
  api: ["ResizableGroup", "ResizablePanel", "ResizableHandle"],
  examples: [
    {
      file: "Columns",
      title: "Two columns",
      text: "Put a `ResizableHandle` between two panels. Give the group a height. The sizes are in percent of the group. A person drags the line, or moves it with the arrow keys.",
    },
    {
      file: "Rows",
      title: "Rows",
      text: 'With `orientation="vertical"`, the panels are one above the other. `withGrip` shows a small bar on the line, so that a person sees where to drag.',
    },
    {
      file: "Nested",
      title: "Groups in a panel",
      text: "A panel can hold another group. Give each `ResizableHandle` its own `aria-label`, because a screen reader reads them one by one.",
    },
    {
      file: "Closing",
      title: "A panel that closes",
      text: "If a person makes a `collapsible` panel much smaller than `minSize`, the panel closes. Put the padding on the content, not on the panel, so that the closed panel uses no space.",
    },
    {
      file: "ReadSizes",
      title: "Read the sizes",
      text: "`onChange` runs after each resize. It receives the size of each panel by its `id`, so the app can save the sizes.",
    },
    {
      file: "Locked",
      title: "Disabled",
      text: "`disabled` on the handle locks the sizes of the panels.",
    },
  ],
} satisfies ComponentDoc;
