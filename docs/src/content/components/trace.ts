import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "trace",
  title: "Trace",
  group: "Data display",
  summary:
    "A trace shows the steps that an agent or a job does automatically, with the status of each step. For steps that a person completes, use `Stepper`. For events with a time, use `Timeline`.",
  api: ["Trace", "TraceItem"],
  examples: [
    {
      file: "Statuses",
      title: "Status",
      text: "`status` sets the icon of a step. `done` is the default. A screen reader reads the status as a word, and `statusLabels` changes these words.",
    },
    {
      file: "Details",
      title: "Details",
      text: "With children, the title of a step is a button that shows them. Use it for the input or the log of a step. `defaultOpen` shows the details at the start.",
    },
    {
      file: "Icons",
      title: "Your own icons",
      text: "`icon` replaces the icon of the status. If the kind of a step tells more than its status, set `icon`.",
    },
    {
      file: "RunningJob",
      title: "A running job",
      text: "The app keeps the current step and gives each step its `status`. Click the button to start the job.",
    },
    {
      file: "OneOpen",
      title: "Controlled details",
      text: "`open` sets the state of the details, and `onChange` receives the event and the new state. Here, only one step is open at a time.",
    },
  ],
} satisfies ComponentDoc;
