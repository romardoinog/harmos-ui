import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Questionnaire, { type Question } from "../Questionnaire";

afterEach(cleanup);

const COLOR = {
  name: "color",
  title: "Which colour?",
  description: "Pick the one you like.",
  required: true,
  allowOther: true,
  options: [
    { value: "red", label: "Red", description: "Warm" },
    { value: "blue", label: "Blue" },
  ],
};
const TOPPINGS = {
  name: "toppings",
  title: "Which toppings?",
  multiple: true,
  allowOther: true,
  options: [
    { value: "egg", label: "Egg" },
    { value: "ham", label: "Ham" },
  ],
};
const SIZE = {
  name: "size",
  title: "Which size?",
  options: [
    { value: "s", label: "Small" },
    { value: "l", label: "Large" },
  ],
};
const ALL = [COLOR, TOPPINGS, SIZE];

const button = (name: string) => screen.getByRole("button", { name });
const noButton = (name: string) => screen.queryByRole("button", { name });
const radio = (name: RegExp) => screen.getByRole("radio", { name });
const checkbox = (name: RegExp) => screen.getByRole("checkbox", { name });
const other = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Other answer" });
const question = (name: string) => screen.getByRole("group", { name });
const alert = () => screen.queryByRole("alert");

function isChecked(element: HTMLElement) {
  if (element instanceof HTMLInputElement) return element.checked;
  return element.getAttribute("aria-checked") === "true";
}

/** The answers of the last call, with the values of each question in a fixed order. */
function answers(spy: ReturnType<typeof vi.fn>) {
  const given: Record<string, ReadonlyArray<string>> = spy.mock.lastCall?.[0] ??
  {};
  return Object.fromEntries(
    Object.entries(given)
      .filter(([, values]) => values.length > 0)
      .map(([name, values]) => [name, [...values].sort()]),
  );
}

describe("Questionnaire", () => {
  it("shows the first question as a named group with its texts", () => {
    const onChange = vi.fn();
    render(<Questionnaire questions={ALL} onChange={onChange} />);

    expect(question("Which colour?")).toBeDefined();
    expect(screen.getByText("1 of 3")).toBeDefined();
    expect(screen.getByText("Pick the one you like.")).toBeDefined();
    expect(screen.getByText("Warm")).toBeDefined();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByText("Which toppings?")).toBeNull();
    expect(other().value).toBe("");
    expect(noButton("Back")).toBeNull();
    expect(noButton("Skip")).toBeNull();
    expect(button("Next")).toBeDefined();
    expect(noButton("Submit")).toBeNull();
    expect(alert()).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("has a text field only with allowOther", () => {
    render(<Questionnaire questions={[SIZE]} />);

    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("stays on a required question without an answer and says why", async () => {
    const onSubmit = vi.fn();
    render(<Questionnaire questions={ALL} onSubmit={onSubmit} />);

    await userEvent.setup().click(button("Next"));

    expect(alert()?.textContent).toBe("Choose an answer.");
    expect(question("Which colour?")).toBeDefined();
    expect(screen.getByText("1 of 3")).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("does not submit a required last question without an answer", async () => {
    const onSubmit = vi.fn();
    render(<Questionnaire questions={[COLOR]} onSubmit={onSubmit} />);

    await userEvent.setup().click(button("Submit"));

    expect(alert()?.textContent).toBe("Choose an answer.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("goes on after an answer, without the error", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Questionnaire questions={ALL} onChange={onChange} />);
    await user.click(button("Next"));

    await user.click(radio(/^Red/));

    expect(answers(onChange)).toEqual({ color: ["red"] });

    await user.click(button("Next"));

    expect(question("Which toppings?")).toBeDefined();
    expect(screen.getByText("2 of 3")).toBeDefined();
    expect(alert()).toBeNull();
  });

  it("keeps one choice for a question with one answer", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Questionnaire questions={ALL} onChange={onChange} />);

    await user.click(radio(/^Red/));
    await user.click(radio(/^Blue/));

    expect(isChecked(radio(/^Red/))).toBe(false);
    expect(isChecked(radio(/^Blue/))).toBe(true);
    expect(answers(onChange)).toEqual({ color: ["blue"] });
  });

  it("keeps several choices with multiple and takes one away again", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Questionnaire questions={[TOPPINGS]} onChange={onChange} />);
    expect(screen.queryByRole("radio")).toBeNull();

    await user.click(checkbox(/^Egg/));
    await user.click(checkbox(/^Ham/));

    expect(answers(onChange)).toEqual({ toppings: ["egg", "ham"] });

    await user.click(checkbox(/^Egg/));

    expect(isChecked(checkbox(/^Egg/))).toBe(false);
    expect(answers(onChange)).toEqual({ toppings: ["ham"] });
  });

  it("offers Skip only until the question has an answer", async () => {
    const user = userEvent.setup();
    render(<Questionnaire questions={[TOPPINGS, SIZE]} />);
    expect(button("Skip")).toBeDefined();

    await user.click(checkbox(/^Egg/));
    expect(noButton("Skip")).toBeNull();

    await user.click(checkbox(/^Egg/));
    expect(button("Skip")).toBeDefined();
  });

  it("goes past optional questions with Skip and submits on the last one", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Questionnaire questions={[TOPPINGS, SIZE]} onSubmit={onSubmit} />);

    await user.click(button("Skip"));

    expect(question("Which size?")).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(button("Skip"));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(answers(onSubmit)).toEqual({});
  });

  it("lets Next pass an optional question without an answer", async () => {
    render(<Questionnaire questions={[TOPPINGS, SIZE]} />);

    await userEvent.setup().click(button("Next"));

    expect(question("Which size?")).toBeDefined();
    expect(alert()).toBeNull();
  });

  it("submits all answers from the last question", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Questionnaire questions={ALL} onSubmit={onSubmit} />);
    await user.click(radio(/^Blue/));
    await user.click(button("Next"));
    await user.click(checkbox(/^Ham/));
    await user.click(button("Next"));
    expect(screen.getByText("3 of 3")).toBeDefined();
    expect(noButton("Next")).toBeNull();
    await user.click(radio(/^Large/));
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(button("Submit"));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(answers(onSubmit)).toEqual({
      color: ["blue"],
      toppings: ["ham"],
      size: ["l"],
    });
  });

  it("keeps the answers when the person goes back", async () => {
    const user = userEvent.setup();
    render(<Questionnaire questions={ALL} />);
    await user.click(radio(/^Blue/));
    await user.click(button("Next"));
    await user.click(checkbox(/^Egg/));
    await user.type(other(), "Basil");
    await user.click(button("Next"));

    await user.click(button("Back"));

    expect(question("Which toppings?")).toBeDefined();
    expect(isChecked(checkbox(/^Egg/))).toBe(true);
    expect(isChecked(checkbox(/^Ham/))).toBe(false);
    expect(other().value).toBe("Basil");

    await user.click(button("Back"));

    expect(isChecked(radio(/^Blue/))).toBe(true);
    expect(other().value).toBe("");
    expect(noButton("Back")).toBeNull();
  });

  it("goes back from a required question without an error there or before", async () => {
    const user = userEvent.setup();
    render(
      <Questionnaire questions={[SIZE, { ...COLOR, allowOther: false }]} />,
    );
    await user.click(button("Skip"));
    await user.click(button("Submit"));
    expect(alert()).not.toBeNull();

    await user.click(button("Back"));

    expect(question("Which size?")).toBeDefined();
    expect(alert()).toBeNull();
  });

  it("puts the focus on the title of each new question", async () => {
    const user = userEvent.setup();
    render(<Questionnaire questions={ALL} />);
    await user.click(radio(/^Red/));

    await user.click(button("Next"));

    await waitFor(() =>
      expect(document.activeElement?.textContent).toBe("Which toppings?"),
    );

    await user.click(button("Skip"));

    await waitFor(() =>
      expect(document.activeElement?.textContent).toBe("Which size?"),
    );

    await user.click(button("Back"));

    await waitFor(() =>
      expect(document.activeElement?.textContent).toBe("Which toppings?"),
    );
  });

  it("takes an own answer without the spaces around it", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Questionnaire questions={[COLOR]} onSubmit={onSubmit} />);
    await user.type(other(), "  Sea green  ");

    await user.click(button("Submit"));

    expect(onSubmit).toHaveBeenCalledWith({ color: ["Sea green"] });
  });

  it("does not count an own text of spaces as an answer", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Questionnaire questions={[COLOR]} onSubmit={onSubmit} />);
    await user.type(other(), "   ");

    await user.click(button("Submit"));

    expect(alert()?.textContent).toBe("Choose an answer.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("keeps Skip while the own text is only spaces", async () => {
    const user = userEvent.setup();
    render(<Questionnaire questions={[TOPPINGS]} />);

    await user.type(other(), "  ");
    expect(button("Skip")).toBeDefined();

    await user.type(other(), "Basil");
    expect(noButton("Skip")).toBeNull();
  });

  it("takes the answer away when the own text is deleted", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Questionnaire questions={[COLOR]} onChange={onChange} />);
    await user.type(other(), "Teal");

    await user.clear(other());

    expect(answers(onChange)).toEqual({});
  });

  it("replaces the chosen option with an own text, and back", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Questionnaire questions={[COLOR]} onChange={onChange} />);
    await user.click(radio(/^Red/));

    await user.type(other(), "Teal");

    expect(isChecked(radio(/^Red/))).toBe(false);
    expect(answers(onChange)).toEqual({ color: ["Teal"] });

    await user.click(radio(/^Blue/));

    expect(isChecked(radio(/^Blue/))).toBe(true);
    expect(other().value).toBe("");
    expect(answers(onChange)).toEqual({ color: ["blue"] });
  });

  it("adds an own text to the chosen options with multiple", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Questionnaire questions={[TOPPINGS]} onChange={onChange} />);
    await user.click(checkbox(/^Egg/));

    await user.type(other(), "Basil");

    expect(isChecked(checkbox(/^Egg/))).toBe(true);
    expect(answers(onChange)).toEqual({ toppings: ["Basil", "egg"] });

    await user.click(checkbox(/^Ham/));

    expect(other().value).toBe("Basil");
    expect(answers(onChange)).toEqual({ toppings: ["Basil", "egg", "ham"] });
  });

  it("starts with the default answers and submits them", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Questionnaire
        questions={[COLOR, TOPPINGS]}
        defaultAnswers={{ color: ["blue"], toppings: ["egg", "ham"] }}
        onSubmit={onSubmit}
      />,
    );
    expect(isChecked(radio(/^Blue/))).toBe(true);
    await user.click(button("Next"));
    expect(isChecked(checkbox(/^Egg/))).toBe(true);
    expect(isChecked(checkbox(/^Ham/))).toBe(true);
    expect(noButton("Skip")).toBeNull();

    await user.click(button("Submit"));

    expect(answers(onSubmit)).toEqual({
      color: ["blue"],
      toppings: ["egg", "ham"],
    });
  });

  it("shows a default own answer in the text field", () => {
    render(
      <Questionnaire
        questions={[COLOR]}
        defaultAnswers={{ color: ["Teal"] }}
      />,
    );

    expect(other().value).toBe("Teal");
    expect(isChecked(radio(/^Red/))).toBe(false);
    expect(isChecked(radio(/^Blue/))).toBe(false);
  });

  it("takes the labels of the app and keeps the other defaults", async () => {
    const user = userEvent.setup();
    render(
      <Questionnaire
        questions={[TOPPINGS, COLOR]}
        labels={{
          progress: (step: number, count: number) => `Step ${step}/${count}`,
          skip: "Later",
          submit: "Send",
          other: "Something else",
          required: "Please answer.",
        }}
      />,
    );
    expect(screen.getByText("Step 1/2")).toBeDefined();
    expect(
      screen.getByRole("textbox", { name: "Something else" }),
    ).toBeDefined();
    expect(button("Next")).toBeDefined();

    await user.click(button("Later"));
    expect(button("Back")).toBeDefined();
    await user.click(button("Send"));

    expect(alert()?.textContent).toBe("Please answer.");
  });
});

const DRINK = {
  name: "drink",
  title: "Which drink?",
  options: [
    { value: "tea", label: "Tea" },
    { value: "milk", label: "Milk" },
  ],
};

describe("Questionnaire with a list that changes", () => {
  it("applies the default answers to a list that comes later", async () => {
    const onSubmit = vi.fn();
    const view = (questions: ReadonlyArray<Question>) => (
      <Questionnaire
        questions={questions}
        defaultAnswers={{ size: ["s"] }}
        onSubmit={onSubmit}
      />
    );
    const { rerender } = render(view([]));

    rerender(view([SIZE]));

    expect(isChecked(radio(/^Small/))).toBe(true);
    await userEvent.setup().click(button("Submit"));
    expect(onSubmit).toHaveBeenCalledWith({ size: ["s"] });
  });

  it("goes back to the question that stays if the app takes the current one away", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const view = (questions: ReadonlyArray<Question>) => (
      <Questionnaire questions={questions} onSubmit={onSubmit} />
    );
    const { rerender } = render(view([SIZE, TOPPINGS]));
    await user.click(radio(/^Large/));
    await user.click(button("Next"));
    expect(question("Which toppings?")).toBeDefined();

    rerender(view([SIZE]));

    expect(screen.queryByRole("group", { name: "Which size?" })).not.toBeNull();
    expect(screen.getByText("1 of 1")).toBeDefined();
    expect(isChecked(radio(/^Large/))).toBe(true);
    expect(noButton("Back")).toBeNull();
    expect(noButton("Next")).toBeNull();

    await user.click(button("Submit"));

    expect(onSubmit).toHaveBeenCalledWith({ size: ["l"] });
  });

  it("stays on the question that shows if a later one comes back after an answer", async () => {
    const user = userEvent.setup();
    const first = {
      name: "a",
      title: "First question",
      options: [
        { value: "yes", label: "Yes" },
        { value: "no", label: "No" },
      ],
    };
    const second = { ...SIZE, name: "b" };
    const view = (questions: ReadonlyArray<Question>) => (
      <Questionnaire questions={questions} defaultAnswers={{ a: ["yes"] }} />
    );
    const shown = (name: string) => screen.queryByRole("group", { name });
    const { rerender } = render(view([first, second]));
    await user.click(button("Next"));
    expect(shown("Which size?")).not.toBeNull();
    // The app takes "b" away for its own reason.
    rerender(view([first]));
    expect(shown("First question")).not.toBeNull();

    await user.click(radio(/^No/));
    rerender(view([first, second]));

    expect(shown("First question")).not.toBeNull();
    expect(shown("Which size?")).toBeNull();
    expect(screen.getByText("1 of 2")).toBeDefined();
    expect(isChecked(radio(/^No/))).toBe(true);

    await user.click(button("Next"));

    expect(shown("Which size?")).not.toBeNull();
  });

  it("drops the answer of a replaced question and keeps the others", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const view = (questions: ReadonlyArray<Question>) => (
      <Questionnaire
        questions={questions}
        defaultAnswers={{ toppings: ["ham"] }}
        onChange={onChange}
        onSubmit={onSubmit}
      />
    );
    const { rerender } = render(view([SIZE, TOPPINGS]));
    await user.click(radio(/^Large/));
    await user.click(button("Next"));
    await user.click(checkbox(/^Ham/));
    await user.click(checkbox(/^Egg/));
    await user.click(button("Back"));

    rerender(view([DRINK, { ...TOPPINGS }]));

    await user.click(radio(/^Tea/));
    expect(onChange.mock.lastCall?.[0]).toEqual({
      drink: ["tea"],
      toppings: ["egg"],
    });
    await user.click(button("Next"));
    expect(isChecked(checkbox(/^Egg/))).toBe(true);
    expect(isChecked(checkbox(/^Ham/))).toBe(false);
    await user.click(button("Submit"));
    expect(onSubmit.mock.lastCall?.[0]).toEqual({
      drink: ["tea"],
      toppings: ["egg"],
    });
  });
});

describe("Questionnaire error text", () => {
  it.each([
    {
      case: "with a description",
      asked: COLOR,
      name: "Which colour?",
      parts: [/Choose an answer\./, /Pick the one you like\./],
    },
    {
      case: "without a description",
      asked: { ...SIZE, required: true },
      name: "Which size?",
      parts: [/Choose an answer\./],
    },
  ])(
    "is part of the description of the group, $case",
    async ({ asked, name, parts }) => {
      render(<Questionnaire questions={[asked, TOPPINGS]} />);
      const described = (description: RegExp) =>
        screen.queryByRole("group", { name, description });
      expect(described(/Choose an answer\./)).toBeNull();

      await userEvent.setup().click(button("Next"));

      for (const part of parts) expect(described(part)).not.toBeNull();
    },
  );

  it("shows no error on a required question that replaces one with an error", async () => {
    const user = userEvent.setup();
    const view = (asked: Question) => (
      <Questionnaire questions={[asked, TOPPINGS]} />
    );
    const { rerender } = render(view({ ...SIZE, required: true }));
    await user.click(button("Next"));
    expect(alert()?.textContent).toBe("Choose an answer.");

    rerender(view({ ...DRINK, required: true }));

    expect(question("Which drink?")).toBeDefined();
    expect(alert()).toBeNull();
    expect(
      screen.queryByRole("group", { description: /Choose an answer\./ }),
    ).toBeNull();

    await user.click(button("Next"));

    expect(alert()?.textContent).toBe("Choose an answer.");
    expect(question("Which drink?")).toBeDefined();
  });
});

describe("Questionnaire with two default options", () => {
  it("counts only the first one of a question with one answer", async () => {
    const onSubmit = vi.fn();
    render(
      <Questionnaire
        questions={[SIZE]}
        defaultAnswers={{ size: ["l", "s"] }}
        onSubmit={onSubmit}
      />,
    );
    expect(isChecked(radio(/^Large/))).toBe(true);
    expect(isChecked(radio(/^Small/))).toBe(false);

    await userEvent.setup().click(button("Submit"));

    expect(onSubmit.mock.lastCall?.[0]).toEqual({ size: ["l"] });
  });

  it("keeps both of a question with multiple", async () => {
    const onSubmit = vi.fn();
    render(
      <Questionnaire
        questions={[{ ...SIZE, multiple: true }]}
        defaultAnswers={{ size: ["l", "s"] }}
        onSubmit={onSubmit}
      />,
    );
    expect(isChecked(checkbox(/^Large/))).toBe(true);
    expect(isChecked(checkbox(/^Small/))).toBe(true);

    await userEvent.setup().click(button("Submit"));

    expect(answers(onSubmit)).toEqual({ size: ["l", "s"] });
  });
});
