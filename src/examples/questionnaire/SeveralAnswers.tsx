import { useState } from "react";
import {
  type Answers,
  type Question,
  Questionnaire,
} from "@romardoinog/harmos-ui";

const QUESTIONS: ReadonlyArray<Question> = [
  {
    name: "food",
    title: "What do you not eat?",
    description: "Choose all that apply.",
    multiple: true,
    allowOther: true,
    options: [
      { value: "meat", label: "Meat" },
      { value: "fish", label: "Fish" },
      { value: "nuts", label: "Nuts" },
    ],
  },
];

export default function SeveralAnswers() {
  const [answers, setAnswers] = useState<Answers>({});
  const [isSent, setIsSent] = useState(false);
  const food = answers.food ?? [];
  return (
    <>
      <Questionnaire
        questions={QUESTIONS}
        onChange={(next) => {
          setAnswers(next);
          setIsSent(false);
        }}
        onSubmit={() => setIsSent(true)}
        className="max-w-md"
      />
      <p role="status" className="w-full text-sm text-muted">
        {isSent ? "Sent answers: " : "Answers: "}
        {food.length === 0 ? "none" : food.join(", ")}
      </p>
    </>
  );
}
