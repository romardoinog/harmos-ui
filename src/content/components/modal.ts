import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "modal",
  title: "Modal",
  group: "Utilities",
  summary:
    "A modal is a window above the page with no look of its own. It keeps the focus inside, and the page does not scroll. For a window with a title and buttons, use `Dialog`.",
  api: ["Modal"],
  examples: [
    {
      file: "OwnWindow",
      title: "Your own window",
      text: "The app keeps `open`. If a person presses Escape or clicks outside, the modal calls `onClose`. `aria-label` is required, because a modal has no title of its own.",
    },
    {
      file: "PictureViewer",
      title: "A picture viewer",
      text: "If a `Dialog` does not fit, use a modal, for example for a large picture. `className` sets the width of the window.",
    },
    {
      file: "WithoutBackdrop",
      title: "Without a backdrop",
      text: "With `hideBackdrop`, the page behind the modal stays as bright as before. The page still does not react until the modal closes.",
    },
  ],
} satisfies ComponentDoc;
