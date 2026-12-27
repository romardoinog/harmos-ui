import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "empty",
  title: "Empty",
  group: "Data display",
  summary:
    "`Empty` tells a person why a place has no content yet, for example an empty list, and what they can do. For an error or a warning, use `Alert`. While the content loads, use `Skeleton`.",
  api: ["Empty"],
  examples: [
    {
      file: "WithActions",
      title: "Text and actions",
      text: "`title` tells the person what is missing, and `description` tells them what to do. The children are the actions. `icon` takes any icon. The title is an `h2`, and `headingLevel` changes its level.",
    },
    {
      file: "Outlined",
      title: "Outlined",
      text: "`outlined` draws a dashed line around the place. Use it for a place that a person can fill.",
    },
    {
      file: "NoResults",
      title: "No search results",
      text: "Type a word that is not in the list. The text repeats the word, and the button clears the search.",
    },
  ],
} satisfies ComponentDoc;
