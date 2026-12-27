import { useEffect, useEffectEvent, useState } from "react";

import { useTable } from "../../core/table-context";
import { type FilterModel } from "../../features/filtering/types";

const DEFAULT_DEBOUNCE_MS = 150;

const keepText = (text: string) => text;

/** What a person typed, and what the table used at that moment. */
interface Draft {
  text: string;
  isPending: boolean;
  /** The value under the typed text. */
  value: string;
  /** The value of the last applied text. An app can take a moment to pass it back. */
  sentValue: string | null;
  model: FilterModel;
}

/** The text of a field, and the ways to change and to apply it. */
export interface DebouncedText {
  text: string;
  /** Applies the text a moment after the last key. */
  changeText: (text: string) => void;
  /** Applies the text at once, for example after a click on the clear button. */
  applyText: (text: string) => void;
  /** Applies a text that still waits, for example when the field loses the focus. */
  applyPending: () => void;
}

/**
 * Holds what a person types until `filterDebounceMs` passed since the last key. The typed text
 * stays as it is while it means the applied value: "alice " applies "alice", and the next word
 * still needs the space. A value from outside replaces the text. If the field goes away, for
 * example with its panel, a waiting text applies at once.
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

  const isReplaced =
    draft?.isPending === true &&
    value !== draft.value &&
    value !== draft.sentValue;
  // The app changed the filter in the meantime, and the timer must not change it back.
  if (isReplaced) setDraft(null);

  function changeText(text: string) {
    setDraft({
      text,
      isPending: true,
      value,
      sentValue: draft?.sentValue ?? null,
      model: api.getFilterModel(),
    });
  }

  function applyText(text: string) {
    setDraft({
      text,
      isPending: false,
      value,
      sentValue: normalize(text),
      model: api.getFilterModel(),
    });
    onApply(text);
  }

  function applyPending() {
    if (pendingText != null) applyText(pendingText);
  }

  const applyLater = useEffectEvent(applyPending);
  useEffect(() => {
    if (draft == null || !draft.isPending) return;
    const { filterDebounceMs = DEFAULT_DEBOUNCE_MS } = store.getProps();
    const timer = setTimeout(() => applyLater(), filterDebounceMs);
    return () => clearTimeout(timer);
  }, [draft, store]);

  const applyAtEnd = useEffectEvent(() => {
    // Without a root, the whole table went away, and the app needs no filter any more.
    if (elements.root == null) return;
    // After another change of the filter, the rule of this field can be gone, and must stay gone.
    if (draft?.model === api.getFilterModel()) applyPending();
  });
  useEffect(() => () => applyAtEnd(), []);

  const isDraftShown =
    draft != null && (draft.isPending || normalize(draft.text) === value);
  return {
    text: isDraftShown ? draft.text : value,
    changeText,
    applyText,
    applyPending,
  };
}
