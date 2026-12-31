import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "stepper",
  title: "Stepper",
  group: "Navigation",
  summary:
    "A stepper shows where a person is in a task of several steps, for example an order. It does not change the step itself. For views in any order, use `Tabs`.",
  api: ["Stepper", "Step"],
  examples: [
    {
      file: "NextAndBack",
      title: "Next and Back",
      text: "`activeStep` counts from 0, and each step before it is done. The titles need much space, so this example uses the `vertical` stepper in a window narrower than 40rem.",
    },
    {
      file: "Vertical",
      title: "Content in the steps",
      text: "A vertical stepper shows the children of the current `Step` below its title. A horizontal stepper does not show them.",
    },
    {
      file: "States",
      title: "Optional and error",
      text: "`optional` adds a second line below the title. `error` marks a step that a person must correct. A screen reader says “Error” before the title of such a step, and “Done” before the title of a finished one. For another language, set `doneLabel` and `errorLabel`.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: "`color` sets the colour of the steps that are done and of the current one.",
    },
  ],
} satisfies ComponentDoc;
