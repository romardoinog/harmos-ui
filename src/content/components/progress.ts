import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "progress",
  title: "Progress",
  group: "Feedback",
  summary:
    "A circle or a bar shows that work is in progress. For content that is not loaded yet, use `Skeleton`. For an action, use `loading` on a `Button`.",
  api: ["CircularProgress", "LinearProgress"],
  examples: [
    {
      file: "Circle",
      title: "Circle",
      text: "Without a value, the circle rotates. If the length of the work is unknown, use this circle. Give it an `aria-label`.",
    },
    {
      file: "CircleSizes",
      title: "Size and line",
      text: "`size` is the width in pixels. `thickness` is the width of the line for a circle of 44 pixels. The line grows and shrinks with `size`.",
    },
    {
      file: "CircleValue",
      title: "Circle with a value",
      text: 'With `variant="determinate"`, the circle shows `value`, from 0 to 100. Put the number in the middle with your own text.',
    },
    {
      file: "Bar",
      title: "Bar",
      text: "`LinearProgress` needs no variant. With a `value`, it shows the part that is done. Without a `value`, it moves from side to side.",
    },
    {
      file: "Steps",
      title: "Progress of a task",
      text: "Write the progress as text next to the bar. The bar moves to the new value.",
    },
  ],
} satisfies ComponentDoc;
