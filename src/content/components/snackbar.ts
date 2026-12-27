import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "snackbar",
  title: "Snackbar",
  group: "Feedback",
  summary:
    "A snackbar is a short message at the edge of the screen that closes automatically. Put one `SnackbarProvider` around the app. Then call `useSnackbar` in any component inside it. For a message that must stay in the page, use `Alert`.",
  api: ["SnackbarProvider", "useSnackbar"],
  examples: [
    {
      file: "Message",
      title: "Message",
      text: "`enqueueSnackbar` shows a message. The message closes after 5 seconds. This site already has the `SnackbarProvider`, so the example only calls the hook.",
    },
    {
      file: "Severities",
      title: "Severity",
      text: "`severity` sets the colour and the icon. The default is `info`. If there are more than 3 messages, only the newest 3 show. `maxSnack` on the provider changes that number.",
    },
    {
      file: "Undo",
      title: "Undo",
      text: "`action` adds a button to the message. A click on it runs `onClick` and closes the message.",
    },
    {
      file: "UntilClosed",
      title: "Until the work is done",
      text: "`autoHideDuration: 0` keeps the message. `enqueueSnackbar` returns an id, and `closeSnackbar` closes the message with that id.",
    },
  ],
} satisfies ComponentDoc;
