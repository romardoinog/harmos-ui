import { useState } from "react";
import { type Question, Questionnaire } from "@romardoinog/harmos-ui";

const QUESTIONS: ReadonlyArray<Question> = [
  {
    name: "news",
    title: "How often do you want news?",
    options: [
      { value: "day", label: "Each day" },
      { value: "week", label: "Each week" },
    ],
  },
  {
    name: "topics",
    title: "Which topics do you like?",
    multiple: true,
    options: [
      { value: "books", label: "Books" },
      { value: "music", label: "Music" },
      { value: "sport", label: "Sport" },
    ],
  },
];

const SAVED = { news: ["week"], topics: ["books", "music"] };

export default function SavedAnswers() {
  const [isSaved, setIsSaved] = useState(false);
  return (
    <>
      <Questionnaire
        questions={QUESTIONS}
        defaultAnswers={SAVED}
        labels={{ submit: "Save" }}
        onChange={() => setIsSaved(false)}
        onSubmit={() => setIsSaved(true)}
        className="max-w-md"
      />
      <p role="status" className="w-full text-sm text-muted">
        {isSaved ? "Your answers are saved." : null}
      </p>
    </>
  );
}
