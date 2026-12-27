import { useState } from "react";

import {
  type Answers,
  type Question,
  type QuestionnaireProps,
} from "../components/Questionnaire";

/** What a person did in one question. */
interface Draft {
  /** The values of the chosen options. */
  chosen: ReadonlyArray<string>;
  /** The own answer as typed, with the spaces around it. */
  other: string;
}

const EMPTY_DRAFT: Draft = { chosen: [], other: "" };

function getAnswer({ chosen, other }: Draft): ReadonlyArray<string> {
  const text = other.trim();
  return text === "" || chosen.includes(text) ? chosen : [...chosen, text];
}

/** The answers per question. A question without an answer has no entry. */
function getAnswers(drafts: Readonly<Record<string, Draft>>): Answers {
  const answers: Record<string, ReadonlyArray<string>> = {};
  for (const name in drafts) {
    const answer = getAnswer(drafts[name] ?? EMPTY_DRAFT);
    if (answer.length > 0) answers[name] = answer;
  }
  return answers;
}

/**
 * The draft of each question: what the person changed, else the default answer of the app.
 * In a default answer, a value that is no option is an own answer.
 */
function getDrafts(
  questions: ReadonlyArray<Question>,
  changed: Readonly<Record<string, Draft>>,
  defaultAnswers: Answers,
): Readonly<Record<string, Draft>> {
  const drafts: Record<string, Draft> = {};
  for (const { name, options, multiple, allowOther } of questions) {
    const values = new Set(options.map((option) => option.value));
    const given = defaultAnswers[name] ?? [];
    // Without `multiple`, the page shows one answer, so only one can count.
    const answer = multiple === true ? given : given.slice(0, 1);
    const { chosen, other } = changed[name] ?? {
      chosen: answer,
      other: answer.find((value) => !values.has(value)) ?? "",
    };
    drafts[name] = {
      // The app can take an option away after the person chose it.
      chosen: chosen.filter((value) => values.has(value)),
      other: allowOther === true ? other : "",
    };
  }
  return drafts;
}

/** The steps and the answers of a `Questionnaire`. */
export default function useQuestionnaire({
  questions,
  defaultAnswers = {},
  onChange,
  onSubmit,
}: Pick<
  QuestionnaireProps,
  "questions" | "defaultAnswers" | "onChange" | "onSubmit"
>) {
  // Only what the person changed. The rest comes from the props, so a new list of questions works.
  const [changed, setChanged] = useState<Readonly<Record<string, Draft>>>({});
  const [savedStep, setSavedStep] = useState(0);
  const [hasMoved, setHasMoved] = useState(false);
  // The name and not a boolean: a question that replaces this one starts without an error.
  const [checkedName, setCheckedName] = useState<string | null>(null);

  // The list can get shorter than the step that the person was on.
  const step = Math.max(0, Math.min(savedStep, questions.length - 1));
  const question = questions[step] ?? null;
  const drafts = getDrafts(questions, changed, defaultAnswers);
  const draft = drafts[question?.name ?? ""] ?? EMPTY_DRAFT;
  const hasAnswer = getAnswer(draft).length > 0;
  const isMissing = question?.required === true && !hasAnswer;
  const isLast = step === questions.length - 1;

  const change = (next: Draft) => {
    if (question == null) return;
    setChanged({ ...changed, [question.name]: next });
    // An answer fixes the step that the person sees, so a list that grows again does not jump on.
    setSavedStep(step);
    onChange?.(getAnswers({ ...drafts, [question.name]: next }));
  };
  const goTo = (nextStep: number) => {
    setSavedStep(nextStep);
    setHasMoved(true);
    setCheckedName(null);
  };

  return {
    step,
    question,
    draft,
    hasAnswer,
    hasError: isMissing && checkedName === question.name,
    /** Whether the person has changed the question at least once. */
    hasMoved,
    isLast,
    choose: (chosen: ReadonlyArray<string>) =>
      change({ chosen, other: question?.multiple === true ? draft.other : "" }),
    write: (other: string) => {
      const keepsOptions = question?.multiple === true || other.trim() === "";
      change({ chosen: keepsOptions ? draft.chosen : [], other });
    },
    goBack: () => goTo(step - 1),
    goOn: () => {
      if (isMissing) setCheckedName(question.name);
      else if (isLast) onSubmit?.(getAnswers(drafts));
      else goTo(step + 1);
    },
  };
}
