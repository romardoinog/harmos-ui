import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "alert",
  title: "Alert",
  group: "Feedback",
  summary:
    "An alert is a message in the page about the result of an action or the state of the page. For a short message that closes automatically, use a snackbar.",
  api: ["Alert", "AlertTitle"],
  examples: [
    {
      file: "Severities",
      title: "Severity",
      text: "`severity` sets the colour and the icon. A screen reader reads an `error` immediately. It reads the others when it is free.",
    },
    {
      file: "Variants",
      title: "Variants",
      text: "`standard` is the default. Use `filled` for the most important message of a page.",
    },
    {
      file: "TitleAndAction",
      title: "Title and action",
      text: "`AlertTitle` adds a title. `action` puts a button at the end, for example a button to try again.",
    },
    {
      file: "Closing",
      title: "Close button",
      text: "`onClose` adds a button that closes the message. The app removes the alert.",
    },
    {
      file: "OwnIcon",
      title: "Your own icon",
      text: "`icon` replaces the icon of the severity. With `icon={null}`, the alert has no icon.",
    },
  ],
} satisfies ComponentDoc;
