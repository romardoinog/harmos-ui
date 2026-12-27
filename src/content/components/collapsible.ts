import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "collapsible",
  title: "Collapsible",
  group: "Surfaces",
  summary:
    "A collapsible shows and hides one block of content below a button. Use it for details that few people need. For several blocks below each other, use `Accordion`.",
  api: ["Collapsible"],
  examples: [
    {
      file: "Details",
      title: "One block",
      text: "`trigger` is the button, and the children are the block. The button tells a screen reader if the block is open. `defaultOpen` opens the block at the start.",
    },
    {
      file: "TurningIcon",
      title: "Turning icon",
      text: "While the block is open, the trigger has the attribute `data-panel-open`. A class such as `group-data-panel-open:rotate-180` uses the attribute to rotate an icon.",
    },
    {
      file: "ShowMore",
      title: "Controlled state",
      text: "`open` sets the state, and `onChange` receives the event and the new state. In this example, the text of the button changes with the state.",
    },
    {
      file: "KeepState",
      title: "Keep the content",
      text: "The collapsible removes a closed block from the page, and a field in it loses its text. If you set `keepMounted`, the block stays in the page. Write a note. Close the block. Then open it again.",
    },
    {
      file: "Disabled",
      title: "Disabled",
      text: "`disabled` disables the button. Thus the block stays as it is.",
    },
  ],
} satisfies ComponentDoc;
