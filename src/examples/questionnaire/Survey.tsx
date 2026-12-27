import { useState } from "react";
import { Alert, type Question, Questionnaire } from "@romardoinog/harmos-ui";

const QUESTIONS: ReadonlyArray<Question> = [
  {
    name: "goal",
    title: "What do you want to learn first?",
    required: true,
    options: [
      { value: "cook", label: "Cooking", description: "Meals for each day" },
      { value: "draw", label: "Drawing", description: "Pencil and paper" },
      { value: "garden", label: "Gardening", description: "Herbs in a pot" },
    ],
  },
  {
    name: "time",
    title: "How much time do you have?",
    description: "You can change this later.",
    options: [
      { value: "short", label: "10 minutes a day" },
      { value: "long", label: "One hour a week" },
    ],
  },
];

export default function Survey() {
  const [isDone, setIsDone] = useState(false);
  if (isDone) {
    return <Alert severity="success">Thank you. Your plan is ready.</Alert>;
  }
  return (
    <Questionnaire
      questions={QUESTIONS}
      onSubmit={() => setIsDone(true)}
      className="max-w-md"
    />
  );
}
