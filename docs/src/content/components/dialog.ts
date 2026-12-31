import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "dialog",
  title: "Dialog",
  group: "Feedback",
  summary:
    "A dialog is a window over the page. Use it for a question or a short form that a person must finish first. For a message that needs no answer, use a snackbar.",
  api: [
    "Dialog",
    "DialogTitle",
    "DialogContent",
    "DialogContentText",
    "DialogActions",
    "DialogClose",
  ],
  examples: [
    {
      file: "WithTrigger",
      title: "With a trigger",
      text: "Pass the button that opens the dialog to `trigger`. The dialog keeps its own state, and each `DialogClose` closes it.",
    },
    {
      file: "Controlled",
      title: "Controlled",
      text: "With `open` and `onClose`, the app keeps the state. Here the click on Delete does not close the dialog. The app closes it when the work is done.",
    },
    {
      file: "WithForm",
      title: "Form",
      text: "Put the form into `DialogContent`, and connect the button to it with `form`. A dialog with a form needs `open` and `onClose`, because the app closes it after the submit. With only a `trigger`, the dialog stays open. A click outside and Escape close the dialog. To keep a long text safe from a wrong click, set `disableBackdropClose`.",
    },
    {
      file: "FullScreen",
      title: "Full screen on a phone",
      text: "`useMediaQuery` tells whether the screen is narrow. `fullScreen` then gives a long form the whole screen. The limit here is 40rem. In a wider window, the dialog keeps its normal size.",
    },
    {
      file: "LongContent",
      title: "Width and long content",
      text: "`maxWidth` sets the largest width, from `xs` to `xl`. Long content scrolls, and the title and the buttons stay in view.",
    },
  ],
} satisfies ComponentDoc;
