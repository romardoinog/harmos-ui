import { createRef } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "../../../index";
import { EDITING_LABELS } from "../../../labels/editing";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";

type Person = { id: number; name: string; age: number };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ana", age: 30 },
  { id: 2, name: "Ben", age: 40 },
  { id: 3, name: "Cai", age: 50 },
];

afterEach(cleanup);

/** Opens the filter panel with one "is any of" rule. */
async function renderRule(
  field: "name" | "age",
  value?: unknown,
  { filterable = true, onSubmit = () => {} } = {},
) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  render(
    <form onSubmit={onSubmit}>
      <DataTable<Person>
        label="People"
        apiRef={apiRef}
        rows={PEOPLE}
        columns={[
          { field: "name", filterable },
          { field: "age", type: "number", filterable },
        ]}
        initialState={{
          filter: {
            filterModel: {
              items: [{ id: 1, field, operator: "isAnyOf", value }],
            },
          },
          openPanel: "filters",
        }}
      />
      <button type="submit">Save</button>
    </form>,
  );
  await screen.findByRole("dialog", { name: PANELS_LABELS.filters });
  const readValue = () => apiRef.current?.getFilterModel().items[0]?.value;
  return { user, readValue };
}

const input = () =>
  screen.getByRole<HTMLInputElement>("textbox", {
    name: PANELS_LABELS.filterValue,
  });

/** Lists the names of the buttons that remove one value. */
function chips() {
  const labels: Array<string> = [];
  for (const button of screen.queryAllByRole("button")) {
    const label = button.getAttribute("aria-label") ?? "";
    if (label === PANELS_LABELS.removeFilter) continue;
    if (label.startsWith(PANELS_LABELS.removeValue(""))) labels.push(label);
  }
  return labels;
}

const removeName = (value: string) => PANELS_LABELS.removeValue(value);

describe("the `is any of` filter", () => {
  it("adds each typed text with Enter and empties the field", async () => {
    const { user, readValue } = await renderRule("name");

    await user.type(input(), "Ana{Enter}");
    expect(input().value).toBe("");
    // The spaces around a text do not count.
    await user.type(input(), "  Cai {Enter}");

    expect(readValue()).toEqual(["Ana", "Cai"]);
    expect(chips()).toEqual([removeName("Ana"), removeName("Cai")]);
  });

  it("adds the typed text when the focus leaves the field", async () => {
    const { user, readValue } = await renderRule("name", ["Ana"]);

    await user.type(input(), "Ben");
    expect(readValue()).toEqual(["Ana"]);
    await user.tab();

    expect(readValue()).toEqual(["Ana", "Ben"]);
  });

  it.each([
    { what: "a value that is there already", typed: "Ana" },
    { what: "spaces", typed: "   " },
  ])("does not add $what", async ({ typed }) => {
    const { user, readValue } = await renderRule("name", ["Ana"]);

    await user.type(input(), `${typed}{Enter}`);

    expect(readValue()).toEqual(["Ana"]);
    expect(chips()).toEqual([removeName("Ana")]);
  });

  it("does not submit a form around the table with Enter", async () => {
    const onSubmit = vi.fn();
    const { user, readValue } = await renderRule("name", undefined, {
      onSubmit,
    });

    await user.type(input(), "Ana{Enter}");

    expect(readValue()).toEqual(["Ana"]);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("does not add a word that an input method still composes", async () => {
    const { user, readValue } = await renderRule("name");
    await user.type(input(), "Ana");

    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });

    expect(input().value).toBe("Ana");
    expect(readValue()).toBeUndefined();
  });

  it("stores numbers for a number column", async () => {
    const { user, readValue } = await renderRule("age");

    await user.type(input(), "30{Enter}");
    await user.type(input(), "-1.5{Enter}");

    expect(readValue()).toEqual([30, -1.5]);
  });

  it("keeps a text that is no number in the field and says so", async () => {
    const { user, readValue } = await renderRule("age", [30]);
    expect(screen.getByText(PANELS_LABELS.typeToAddValue)).toBeDefined();

    await user.type(input(), "old{Enter}");

    expect(input().value).toBe("old");
    expect(screen.getByText(EDITING_LABELS.unfitValue)).toBeDefined();
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(readValue()).toEqual([30]);

    await user.clear(input());
    expect(screen.getByText(PANELS_LABELS.typeToAddValue)).toBeDefined();
  });

  it("removes the last value with Backspace in the empty field", async () => {
    const { user, readValue } = await renderRule("name", ["Ana", "Ben"]);

    await user.click(input());
    await user.keyboard("{Backspace}");
    expect(readValue()).toEqual(["Ana"]);

    // Null and not an empty list, so the rule filters nothing.
    await user.keyboard("{Backspace}");
    expect(readValue()).toBeNull();
    expect(chips()).toEqual([]);
    await user.keyboard("{Backspace}");
    expect(readValue()).toBeNull();
  });

  it("takes only a letter with Backspace in a field with text", async () => {
    const { user, readValue } = await renderRule("name", ["Ana"]);

    await user.type(input(), "Be{Backspace}");

    expect(input().value).toBe("B");
    expect(readValue()).toEqual(["Ana"]);
  });

  it("removes one value with its button and moves the focus to the field", async () => {
    const { user, readValue } = await renderRule("name", ["Ana", "Ben", "Cai"]);

    await user.click(screen.getByRole("button", { name: removeName("Ben") }));

    expect(readValue()).toEqual(["Ana", "Cai"]);
    expect(document.activeElement).toBe(input());
  });

  it("filters the rows by the values that are left", async () => {
    const { user } = await renderRule("name", ["Ana", "Ben"]);
    const shownNames = () =>
      within(screen.getByRole("grid", { hidden: true }))
        .getAllByRole("gridcell", { hidden: true })
        .map((cell) => cell.textContent)
        .filter((text) => PEOPLE.some(({ name }) => name === text));
    expect(shownNames()).toEqual(["Ana", "Ben"]);

    await user.click(screen.getByRole("button", { name: removeName("Ana") }));

    await vi.waitFor(() => expect(shownNames()).toEqual(["Ben"]));
  });

  it.each([
    { what: "one value that is no list", value: "Ana", shown: ["Ana"] },
    { what: "empty values", value: [null, "", "Ben"], shown: ["Ben"] },
    { what: "no value", value: null, shown: [] },
  ])("shows $what of the app as chips", async ({ value, shown }) => {
    await renderRule("name", value);

    expect(chips()).toEqual(shown.map(removeName));
  });

  it("lets nobody change the values of a column with `filterable: false`", async () => {
    await renderRule("name", ["Ana"], { filterable: false });

    const remove = screen.getByRole<HTMLButtonElement>("button", {
      name: removeName("Ana"),
    });

    expect(input().disabled).toBe(true);
    expect(remove.disabled).toBe(true);
  });
});
