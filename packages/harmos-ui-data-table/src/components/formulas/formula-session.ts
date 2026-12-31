import { useSyncExternalStore } from "react";

import { type Table } from "../../core/table";
import { useTable } from "../../core/table-context";
import { type TextSpan } from "../../features/formulas/nodes";
import { type CellCoordinates } from "../../features/selection/types";

/** Marks the formula bar. The focus can go there without an end of the edit. */
export const FORMULA_BAR_ATTRIBUTE = "data-formula-bar";

/** The formula field with the focus: the one of a cell, or the formula bar. */
export interface FormulaSession {
  cell: CellCoordinates;
  text: string;
  /** The text before the edit. A click replaces only a reference that the person has typed. */
  initialText: string;
  element: HTMLTextAreaElement;
  replaceText: (text: string, caret: number) => void;
}

/** The reference that the last click wrote. It counts only while the text stays the same. */
export interface PickedReference extends TextSpan {
  text: string;
}

interface SessionState {
  session: FormulaSession | null;
  picked: PickedReference | null;
}

interface SessionStore {
  getState: () => SessionState;
  setState: (changes: Partial<SessionState>) => void;
  subscribe: (listener: () => void) => () => void;
}

function createSessionStore(): SessionStore {
  const listeners = new Set<() => void>();
  let state: SessionState = { session: null, picked: null };
  return {
    getState: () => state,
    setState(changes) {
      state = { ...state, ...changes };
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const stores = new WeakMap<Table, SessionStore>();

/** Returns where the formula fields of one table share the text that a person types now. */
export function getSessionStore(table: Table): SessionStore {
  const known = stores.get(table);
  if (known != null) return known;
  const store = createSessionStore();
  stores.set(table, store);
  return store;
}

/** Returns whether a formula field has the focus. It does not render again while a person types. */
export function useHasFormulaSession(): boolean {
  const { getState, subscribe } = getSessionStore(useTable());
  const getSnapshot = () => getState().session != null;
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Returns the formula field with the focus, and renders again with each change of its text. */
export function useFormulaSession(): SessionState {
  const { getState, subscribe } = getSessionStore(useTable());
  return useSyncExternalStore(subscribe, getState, getState);
}
