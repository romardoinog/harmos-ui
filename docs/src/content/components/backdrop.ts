import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "backdrop",
  title: "Backdrop",
  group: "Feedback",
  summary:
    "A backdrop dims the page while a person must wait. `Dialog` and `Drawer` have their own backdrop. For content that still loads, use `Skeleton`.",
  api: ["Backdrop"],
  examples: [
    {
      file: "WholePage",
      title: "Whole page",
      text: "`open` shows the backdrop over the whole page. In this example, it closes after two seconds. Use it only for a short wait, because it blocks the whole page.",
    },
    {
      file: "OneBlock",
      title: "One block",
      text: "With the class `absolute`, the backdrop covers only the `relative` box around it. The rest of the page still works.",
    },
  ],
} satisfies ComponentDoc;
