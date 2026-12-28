import { useId } from "react";

import useQuestionnaire from "../hooks/useQuestionnaire";
import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { HEADING } from "../utils/classes";
import QuestionnaireOptions from "../utils/QuestionnaireOptions";
import Button from "./Button";
import TextField from "./TextField";

const styles = createStyles({
  slots: {
    root: "flex w-full min-w-0 flex-col gap-5 text-ink",
    progress: "text-xs text-muted tabular-nums",
    // The script moves the focus here, and a title is no control, so it shows no ring.
    title: `text-lg ${HEADING} outline-none`,
    description: "text-sm text-muted",
    options: "flex flex-col gap-2",
    option:
      "flex w-full items-start gap-3 rounded-2xl border border-line bg-card px-4 py-3 transition-colors hover:bg-ink/4 has-data-checked:border-(--tone-text) motion-reduce:transition-none",
    other: "",
    error: "text-sm text-stop",
    actions: "flex flex-wrap items-center justify-end gap-2",
  },
});

type Slot =
  | "root"
  | "progress"
  | "title"
  | "description"
  | "options"
  | "option"
  | "other"
  | "error"
  | "actions";

/** One question of a `Questionnaire`. */
export interface Question {
  /** The key of the question in the answers. */
  name: string;
  title: string;
  description?: string;
  options: ReadonlyArray<{
    value: string;
    label: string;
    description?: string;
  }>;
  /** Lets a person choose several options. */
  multiple?: boolean;
  required?: boolean;
  /** Adds a text field for an own answer. */
  allowOther?: boolean;
}

/** The answers by the name of the question. A question without an answer has no entry. */
export type Answers = Readonly<Record<string, ReadonlyArray<string>>>;

/** The texts that the questionnaire itself brings. */
export interface QuestionnaireLabels {
  /** The place of the question. The first step is 1. */
  progress: (step: number, count: number) => string;
  back: string;
  skip: string;
  next: string;
  submit: string;
  /** The label of the field for an own answer. */
  other: string;
  /** The error text of a required question without an answer. */
  required: string;
}

const DEFAULT_LABELS: QuestionnaireLabels = {
  progress: (step, count) => `${step} of ${count}`,
  back: "Back",
  skip: "Skip",
  next: "Next",
  submit: "Submit",
  other: "Other answer",
  required: "Choose an answer.",
};

/** The props of `Questionnaire`. */
export interface QuestionnaireProps {
  /** The questions in their order. The person sees one at a time. */
  questions: ReadonlyArray<Question>;
  /**
   * The answers that are filled in at the start. With `allowOther`, a value that is no option is
   * the own answer.
   */
  defaultAnswers?: Answers;
  /** Receives all answers after each change. */
  onChange?: (answers: Answers) => void;
  /** Receives all answers after the last question. That question stays, so show something else then. */
  onSubmit?: (answers: Answers) => void;
  labels?: Partial<QuestionnaireLabels>;
  className?: string;
  classes?: SlotClasses<Slot>;
}

const focusElement = (element: HTMLElement | null) => element?.focus();

/** The ids of the texts that describe the question, only for the texts on the page. */
function getDescribedBy(
  id: string,
  { description }: Question,
  hasError: boolean,
) {
  const ids: Array<string> = [];
  if (description != null) ids.push(`${id}-description`);
  if (hasError) ids.push(`${id}-error`);
  return ids.length === 0 ? undefined : ids.join(" ");
}

/** A few questions, one at a time. */
export default function Questionnaire(inProps: QuestionnaireProps) {
  const { labels, className, classes, ...props } = useThemeProps(
    "Questionnaire",
    inProps,
  );
  const slot = useSlotClasses(
    "Questionnaire",
    styles,
    { className, classes },
    { color: "primary" },
  );
  const id = useId();
  const form = useQuestionnaire(props);
  const { question, step } = form;
  if (question == null) return null;
  const text = { ...DEFAULT_LABELS, ...labels };
  return (
    <div className={slot.root}>
      <p className={slot.progress}>
        {text.progress(step + 1, props.questions.length)}
      </p>
      <fieldset
        // A new key gives each question its own elements, so the title gets the focus again.
        key={question.name}
        aria-labelledby={`${id}-title`}
        aria-describedby={getDescribedBy(id, question, form.hasError)}
        className="flex min-w-0 flex-col gap-4"
      >
        <Heading
          id={id}
          question={question}
          takesFocus={form.hasMoved}
          slot={slot}
        />
        <QuestionnaireOptions
          id={id}
          question={question}
          chosen={form.draft.chosen}
          onChange={form.choose}
          slot={slot}
        />
        {question.allowOther === true ? (
          <TextField
            label={text.other}
            value={form.draft.other}
            onChange={(event) => form.write(event.currentTarget.value)}
            className={slot.other}
          />
        ) : null}
      </fieldset>
      {form.hasError ? (
        <p id={`${id}-error`} role="alert" className={slot.error}>
          {text.required}
        </p>
      ) : null}
      <Actions form={form} text={text} className={slot.actions} />
    </div>
  );
}

/** The title and the description of a question. */
function Heading({
  id,
  question: { title, description },
  takesFocus,
  slot,
}: {
  id: string;
  question: Question;
  /** Moves the focus to the title when it appears. */
  takesFocus: boolean;
  slot: Readonly<Record<"title" | "description", string>>;
}) {
  return (
    <div className="flex flex-col gap-1">
      <h3
        id={`${id}-title`}
        ref={takesFocus ? focusElement : undefined}
        tabIndex={-1}
        className={slot.title}
      >
        {title}
      </h3>
      {description == null ? null : (
        <p id={`${id}-description`} className={slot.description}>
          {description}
        </p>
      )}
    </div>
  );
}

/** The buttons below a question. */
function Actions({
  form,
  text,
  className,
}: {
  form: ReturnType<typeof useQuestionnaire>;
  text: QuestionnaireLabels;
  className: string;
}) {
  const canSkip = form.question?.required !== true && !form.hasAnswer;
  return (
    <div className={className}>
      {form.step === 0 ? null : (
        <Button color="secondary" onClick={form.goBack} className="me-auto">
          {text.back}
        </Button>
      )}
      {canSkip ? (
        <Button color="secondary" onClick={form.goOn}>
          {text.skip}
        </Button>
      ) : null}
      <Button variant="contained" onClick={form.goOn}>
        {form.isLast ? text.submit : text.next}
      </Button>
    </div>
  );
}
