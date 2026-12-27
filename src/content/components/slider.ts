import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "slider",
  title: "Slider",
  group: "Inputs",
  summary:
    "A person moves the thumb of a slider to choose a number from a range. If the place in the range is more important than the exact number, use a slider. For an exact number, use `NumberField`.",
  api: ["Slider"],
  examples: [
    {
      file: "Basic",
      title: "One value",
      text: "`label` names the slider, and `showValue` shows the number beside it. Without a visible `label`, use `aria-label`. If you set no `min` and `max`, the range is 0 to 100.",
    },
    {
      file: "Range",
      title: "A range",
      text: "A list of two numbers gives two thumbs. Name each thumb with `getAriaLabel`. `format` accepts the options of `Intl.NumberFormat`.",
    },
    {
      file: "Marks",
      title: "Steps and marks",
      text: "`marks` puts a name below a point of the track. `step` sets the distance of one move.",
    },
    {
      file: "ColoursAndSizes",
      title: "Colours and sizes",
      text: "There are two sizes. `medium` is the default, and its thumb is easier to drag.",
    },
    {
      file: "SearchArea",
      title: "Controlled value",
      text: "`onChange` runs while the thumb moves. `onChangeCommitted` runs after the person releases the thumb. For slow work, for example a search, use `onChangeCommitted`.",
    },
  ],
} satisfies ComponentDoc;
