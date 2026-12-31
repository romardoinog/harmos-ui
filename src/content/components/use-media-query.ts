import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "use-media-query",
  title: "useMediaQuery",
  group: "Utilities",
  summary:
    "`useMediaQuery` tells if a media query matches, and it updates the answer when the screen changes. Use it to render another component on a phone. To change only the look, use classes such as `sm:hidden`.",
  api: ["useMediaQuery"],
  examples: [
    {
      file: "ScreenWidth",
      title: "Width of the screen",
      text: "Pass the query as text, with its brackets. To see another answer, change the width of the window.",
    },
    {
      file: "PhoneButton",
      title: "Another component on a phone",
      text: "A phone gets an `IconButton`, and a larger screen gets a `Button` with text. The limit here is 40rem. To see the other one, change the width of the window. On the server, the second argument is the answer, and it is `false` by default.",
    },
    {
      file: "SystemSettings",
      title: "Settings of the system",
      text: "A query can also read what a person chose in the system, for example dark mode or less motion.",
    },
  ],
} satisfies ComponentDoc;
