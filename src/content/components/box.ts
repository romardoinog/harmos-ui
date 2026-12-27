import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "box",
  title: "Box",
  group: "Layout",
  summary:
    "A plain element for your own Tailwind classes. If you used `sx` on a Material UI `Box`, use this component. For children with equal room between them, use `Stack`.",
  api: ["Box"],
  examples: [
    {
      file: "Classes",
      title: "Classes",
      text: "`Box` has no look of its own. `className` sets the colour, the room and the corners.",
    },
    {
      file: "OtherElement",
      title: "Another element",
      text: "`Box` is a `div`. To use another element, pass it to `render`, for example a `section`.",
    },
    {
      file: "Breakpoints",
      title: "Breakpoints",
      text: "A class with the prefix `sm:` applies from 40rem. On a phone, this box uses the full width.",
    },
  ],
} satisfies ComponentDoc;
