import {
  type KeyboardEvent,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { useTable, useTableValue } from "../../core/table-context";
import { type CellCoordinates } from "../../features/selection/types";
import { getSessionStore } from "./formula-session";
import getFormulaHelp, {
  type FormulaHelp,
  type Suggestion,
} from "./get-formula-help";
import subscribeReferencePicking from "./subscribe-reference-picking";

type AreaRef = RefObject<HTMLTextAreaElement | null>;

interface FormulaFieldOptions {
  text: string;
  initialText: string;
  /** Null for the formula of a computed column. */
  cell: CellCoordinates | null;
  isReadOnly: boolean;
  onChange: (text: string) => void;
}

const NO_SUGGESTIONS: ReadonlyArray<Suggestion> = [];

/** Follows the caret, and puts it behind a text that does not come from a key. */
function useCaret(ref: AreaRef, onChange: (text: string) => void) {
  const [caret, setCaret] = useState(0);
  const nextCaret = useRef<number | null>(null);
  // The browser moves the caret to the end after React has written the new text.
  useLayoutEffect(() => {
    if (nextCaret.current == null) return;
    ref.current?.setSelectionRange(nextCaret.current, nextCaret.current);
    nextCaret.current = null;
  });
  function replaceText(next: string, position: number) {
    nextCaret.current = position;
    setCaret(position);
    onChange(next);
  }
  return { caret, setCaret, replaceText };
}

/**
 * Shares the text with the grid while the field has the focus, and lets a click on a cell write its
 * reference into it.
 */
function useSharedSession(
  ref: AreaRef,
  { text, initialText, cell, isReadOnly }: FormulaFieldOptions,
  hasFocus: boolean,
  replaceText: (text: string, caret: number) => void,
) {
  const table = useTable();
  const isShared = hasFocus && !isReadOnly && cell != null;
  const latest = useRef(replaceText);

  useLayoutEffect(() => {
    latest.current = replaceText;
  });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!isShared || element == null) return;
    getSessionStore(table).setState({
      session: {
        cell,
        text,
        initialText,
        element,
        replaceText: (next, caret) => latest.current(next, caret),
      },
    });
  }, [table, ref, isShared, cell, text, initialText]);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!isShared) return undefined;
    return () => {
      const { getState, setState } = getSessionStore(table);
      // The next field can have the focus already.
      if (getState().session?.element !== element) return;
      setState({ session: null, picked: null });
    };
  }, [table, ref, isShared]);
  // With the field and not with the frames: their code loads later, and a click must not wait for it.
  useLayoutEffect(
    () => (isShared ? subscribeReferencePicking(table) : undefined),
    [table, isShared],
  );
}

/** The open list: which option is marked, and the keys that mark, pick and close. */
function useSuggestionList(
  text: string,
  help: FormulaHelp | null,
  replaceText: (text: string, caret: number) => void,
) {
  // The list shows only for the text that a person has just typed, and not for a stored formula.
  const [typedText, setTypedText] = useState<string | null>(null);
  const [marked, setMarked] = useState(0);
  let suggestions = NO_SUGGESTIONS;
  if (help != null && typedText === text) ({ suggestions } = help);
  // The list gets shorter while a person types.
  const markedIndex = Math.min(marked, Math.max(suggestions.length - 1, 0));

  function openFor(typed: string | null) {
    setTypedText(typed);
    setMarked(0);
  }

  function pick({ insert }: Suggestion) {
    if (help == null) return;
    const next = text.slice(0, help.start) + insert + text.slice(help.end);
    openFor(null);
    replaceText(next, help.start + insert.length);
  }

  /** Runs a key of the open list. Returns false if the key belongs to the field. */
  function runKey(key: string): boolean {
    const count = suggestions.length;
    const suggestion = suggestions[markedIndex];
    if (suggestion === undefined) return false;
    if (key === "ArrowDown") setMarked((markedIndex + 1) % count);
    else if (key === "ArrowUp") setMarked((markedIndex + count - 1) % count);
    else if (key === "Enter" || key === "Tab") pick(suggestion);
    else if (key === "Escape") openFor(null);
    else return false;
    return true;
  }

  /** Returns whether the open list has used the key. */
  function handleKey(event: KeyboardEvent): boolean {
    const { key, ctrlKey, metaKey, altKey, shiftKey } = event;
    if (ctrlKey || metaKey || altKey || shiftKey) return false;
    if (event.nativeEvent.isComposing || !runKey(key)) return false;
    event.preventDefault();
    // The cell and the dialog around the field must not take the key too.
    event.stopPropagation();
    return true;
  }
  return { suggestions, markedIndex, openFor, pick, handleKey };
}

/** The caret, the suggestions and the keys of a formula field. */
export default function useFormulaField(
  ref: AreaRef,
  options: FormulaFieldOptions,
) {
  const { text, cell, isReadOnly, onChange } = options;
  const table = useTable();
  const [hasFocus, setHasFocus] = useState(false);
  const { caret, setCaret, replaceText } = useCaret(ref, onChange);
  useSharedSession(ref, options, hasFocus, replaceText);
  const isOn = useTableValue(
    ({ store }) => store.getProps().disableFormulaAutocomplete !== true,
  );
  let help: FormulaHelp | null = null;
  if (isOn && hasFocus && !isReadOnly) {
    help = getFormulaHelp(table, text, caret, cell?.field ?? null);
  }
  const list = useSuggestionList(text, help, replaceText);

  return {
    list,
    signature: help?.signature ?? null,
    isOn,
    hasFocus,
    setHasFocus,
    insert(part: string) {
      const element = ref.current;
      if (element == null) return;
      const { selectionStart, selectionEnd } = element;
      // The first part of an empty formula also needs the sign in front of it.
      const formula = text.startsWith("=") ? text : `=${text}`;
      const shift = formula.length - text.length;
      const start = Math.max(selectionStart + shift, 1);
      const end = Math.max(selectionEnd + shift, 1);
      const next = formula.slice(0, start) + part + formula.slice(end);
      list.openFor(null);
      element.focus();
      replaceText(next, start + part.length);
    },
    changeText(next: string, position: number) {
      setCaret(position);
      list.openFor(next);
      onChange(next);
    },
    /** After a move of the caret, the list would belong to another word. */
    moveCaret(position: number) {
      if (position === caret) return;
      setCaret(position);
      list.openFor(null);
    },
  };
}
