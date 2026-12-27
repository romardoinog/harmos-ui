import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "rating",
  title: "Rating",
  group: "Inputs",
  summary:
    "A rating is a score in stars. A person gives a score with it, or reads a score with `readOnly`. For a number from a wide range, use `Slider`.",
  api: ["Rating"],
  examples: [
    {
      file: "Controlled",
      title: "Give a score",
      text: "`value` is the number of stars, or null for no score. A person chooses whole stars only. Name the rating with an `aria-label`.",
    },
    {
      file: "ReadOnly",
      title: "Show a score",
      text: "With `readOnly`, nobody can change the score. It also shows a part of a star, for example for an average of 4.5.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are three sizes. `medium` is the default.",
    },
    {
      file: "OwnScale",
      title: "Your own scale",
      text: "`max` sets the number of stars, and `color` sets their colour. `getLabelText` gives the text that a screen reader says for each star.",
    },
  ],
} satisfies ComponentDoc;
