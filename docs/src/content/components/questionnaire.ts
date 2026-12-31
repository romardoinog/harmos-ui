import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "questionnaire",
  title: "Questionnaire",
  group: "Inputs",
  summary:
    "A questionnaire shows a few questions, one at a time, with the buttons to go back, skip and submit. Use it for a short survey or the first steps of an app. For steps with your own content, use `Stepper`.",
  api: ["Questionnaire"],
  examples: [
    {
      file: "Survey",
      title: "Questions and submit",
      text: "`onSubmit` receives all answers after the last question. Because the last question stays on the page, replace the questionnaire with your own text. A `required` question has no `Skip` button.",
    },
    {
      file: "SeveralAnswers",
      title: "Several answers",
      text: "With `multiple`, a person can choose several options. `allowOther` adds a text field for an answer that is not in the list. `onChange` receives the answers after each change.",
    },
    {
      file: "SavedAnswers",
      title: "Saved answers",
      text: "`defaultAnswers` sets earlier answers. The key is the `name` of the question, and the value is always a list.",
    },
    {
      file: "Translated",
      title: "Your own texts",
      text: "`labels` changes the texts of the buttons, the progress and the error. Give only the texts that you want to change.",
    },
  ],
} satisfies ComponentDoc;
