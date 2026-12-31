import { useEffect, useEffectEvent, useState } from "react";

import { useTable } from "../../core/table-context";
import { type FilterModel } from "../../features/filtering/types";

const DEFAULT_DEBOUNCE_MS = 150;

const keepText = (text: string) => text;

/** What a person typed, and what the table used at that moment. */
interface Draft {
  text: string;
  isPending: boolean;
  /** Whether the field lost the focus after the last key. */
  hasLeft: boolean;
  /** The value that the table uses under the typed text. */
  value: string;
  /** The applied values that the app has not passed back yet, the oldest first. */
  sentValues: ReadonlyArray<string>;
  model: FilterModel;
}

/**
 * Returns the draft over a new value of the table. Null if the value comes from outside, because
 * the timer must not change it back.
 */
function followValue(
  draft: Draft,
  value: string,
  model: FilterModel,
): Draft | null {
  const index = draft.sentValues.indexOf(value);
  if (index === -1) return null;
  const sentValues = draft.sentValues.slice(index + 1);
  return { ...draft, value, sentValues, model };
}

/** The text of a field, and the ways to change and to apply it. */
export interface DebouncedText {
  text: string;
  /** Applies the text a moment after the last key. */
  changeText: (text: string) => void;
  /** Applies the text at once, for example after a click on the clear button. */
  applyText: (text: string) => void;
  /** Ends the typing when the field loses the focus. A waiting text still waits for its timer. */
  leave: () => void;
  /** Like `leave`, but applies a waiting text at once. */
  applyPending: () => void;
}

/**
 * Holds what a person types until `filterDebounceMs` passed since the last key. The typed text stays
 * until the field loses the focus, because an app can pass a value back late or never. After that,
 * it stays while it means the value of the table: "alice " means "alice". A value from outside
 * replaces the text. If the field goes away, for example with its panel, a waiting text applies at
 * once.
 */
export default function useDebouncedText({
  value,
  onApply,
  normalize = keepText,
}: {
  /** The text of the value that the table uses now. */
  value: string;
  onApply: (text: string) => void;
  /** Turns a typed text into the text of its value. */
  normalize?: (text: string) => string;
}): DebouncedText {
  const { api, elements, store } = useTable();
  const [draft, setDraft] = useState<Draft | null>(null);
  const pendingText = draft?.isPending === true ? draft.text : null;
  const { sentValues = [], hasLeft = false } = draft ?? {};
  if (draft != null && value !== draft.value) {
    setDraft(followValue(draft, value, api.getFilterModel()));
  }

  function changeText(text: string) {
    const model = api.getFilterModel();
    const typed = { text, isPending: true, hasLeft: false };
    setDraft({ ...typed, value, sentValues, model });
  }

  function apply(text: string, isLeft: boolean) {
    const next = normalize(text);
    // The app does not pass back a value that it already has.
    const isNew = next !== (sentValues.at(-1) ?? value);
    setDraft({
      text,
      isPending: false,
      hasLeft: isLeft,
      value,
      sentValues: isNew ? [...sentValues, next] : sentValues,
      model: api.getFilterModel(),
    });
    onApply(text);
  }

  function leave() {
    if (draft != null) setDraft({ ...draft, hasLeft: true });
  }

  const applyLater = useEffectEvent((text: string) => apply(text, hasLeft));
  useEffect(() => {
    if (pendingText == null) return;
    const { filterDebounceMs = DEFAULT_DEBOUNCE_MS } = store.getProps();
    const timer = setTimeout(() => applyLater(pendingText), filterDebounceMs);
    return () => clearTimeout(timer);
  }, [pendingText, store]);

  const applyAtEnd = useEffectEvent(() => {
    // Without a root, the whole table went away, and the app needs no filter any more.
    if (elements.root == null || pendingText == null) return;
    // After another change of the filter, the rule of this field can be gone, and must stay gone.
    if (draft?.model === api.getFilterModel()) apply(pendingText, true);
  });
  useEffect(() => () => applyAtEnd(), []);

  const isDraftShown =
    draft != null &&
    (!hasLeft || draft.isPending || normalize(draft.text) === value);
  return {
    text: isDraftShown ? draft.text : value,
    changeText,
    applyText: (text) => apply(text, false),
    leave,
    applyPending: () =>
      pendingText == null ? leave() : apply(pendingText, true),
  };
}
