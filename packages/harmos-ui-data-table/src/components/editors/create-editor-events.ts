import { type FocusEvent, type KeyboardEvent } from "react";

import { type TableDomEvent } from "../../core/create-events";
import { type Table } from "../../core/table";
import { type CellParams } from "../../types/column";
import { FORMULA_BAR_ATTRIBUTE } from "../formulas/formula-session";
import endEdit, { isInEdit } from "./end-edit";

const isOpen = (element: Element) =>
  element.getAttribute("aria-expanded") === "true";

function isInFormulaBar({ elements }: Table, element: EventTarget | null) {
  if (!(element instanceof Element)) return false;
  const bar = element.closest(`[${FORMULA_BAR_ATTRIBUTE}]`);
  return bar != null && elements.root?.contains(bar) === true;
}

/** Toggles the option that the arrow keys marked, and keeps the list open. */
function toggleMarkedOption(field: Element) {
  const optionId = field.getAttribute("aria-activedescendant") ?? "";
  field.ownerDocument.getElementById(optionId)?.click();
}

/**
 * Returns the handlers around an editor. A list that the editor opened uses its own keys and takes
 * the focus, and the table must not end the edit then.
 */
export default function createEditorEvents(table: Table, params: CellParams) {
  /** Ends the edit if a list closed and the focus went on to another part of the page. */
  function checkFocusLater(event: FocusEvent, isFocusLost: boolean) {
    // React empties `currentTarget` after the event.
    const { currentTarget: editor } = event;
    setTimeout(() => {
      if (editor.querySelector('[aria-expanded="true"]') != null) return;
      const { activeElement, body } = editor.ownerDocument;
      // Without a new place for the focus, the list may still give it back to the editor.
      if (activeElement === body && !isFocusLost) return;
      if (isInEdit(table, params, activeElement)) return;
      if (isInFormulaBar(table, activeElement)) return;
      endEdit(table, params, event);
    }, 0);
  }

  return {
    /** With several choices, Enter saves the cell. The list would take it to toggle an option. */
    onKeyDownCapture(event: KeyboardEvent & TableDomEvent) {
      const { target, key } = event;
      if (params.colDef.type !== "multiSelect" || key !== "Enter") return;
      if (params.colDef.renderEditCell != null) return;
      if (!(target instanceof Element) || !isOpen(target)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.ctrlKey || event.metaKey) toggleMarkedOption(target);
      else table.events.publish("cellKeyDown", { params, event }, event);
    },
    onKeyDown(event: KeyboardEvent & TableDomEvent) {
      const { target, key } = event;
      if (!(target instanceof Element) || !isOpen(target)) return;
      const isPick =
        key === "Enter" && target.hasAttribute("aria-activedescendant");
      if (isPick || key === "Escape") event.defaultTablePrevented = true;
    },
    onBlur(event: FocusEvent & TableDomEvent) {
      const { target, currentTarget, relatedTarget } = event;
      // React also sends the blur of a list, which stands elsewhere in the page.
      const isOwn = currentTarget.contains(target);
      if (isOwn && isInFormulaBar(table, relatedTarget)) {
        event.defaultTablePrevented = true;
      } else if (!isOwn || isOpen(target)) {
        event.defaultTablePrevented = true;
        checkFocusLater(event, isOwn);
      }
    },
  };
}
