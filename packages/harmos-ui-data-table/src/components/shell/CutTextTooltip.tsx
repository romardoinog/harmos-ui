import { useEffect, useState } from "react";
import Tooltip from "@romardoinog/harmos-ui/Tooltip";

import { useTable } from "../../core/table-context";
import {
  ROOT_ATTRIBUTE,
  TEXT_ATTRIBUTE,
} from "../../features/focus/utils/find-element";

/** The wait before the tooltip opens, in milliseconds. It is the one of `Tooltip`. */
const OPEN_DELAY = 400;

const CELLS = '[role="gridcell"], [role="columnheader"]';

/** A text that its cell cuts off, with its place in the root element, in pixels. */
interface CutText {
  text: string;
  place: Readonly<Record<"top" | "left" | "width" | "height", number>>;
}

/** Returns the cell or the title around an element. Null for a cell of a table inside this one. */
function findCell(root: HTMLElement, target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  const cell = target.closest(CELLS);
  return cell?.closest(`[${ROOT_ATTRIBUTE}]`) === root ? cell : null;
}

/** Returns the text of a cell if it is cut off. Null for a content that is more than a text. */
function getCutText(root: HTMLElement, cell: Element): CutText | null {
  const element = cell.querySelector(`[${TEXT_ATTRIBUTE}]`);
  if (element == null || element.childElementCount > 0) return null;
  if (element.scrollWidth <= element.clientWidth) return null;
  const { top, left, width, height } = element.getBoundingClientRect();
  const origin = root.getBoundingClientRect();
  return {
    text: element.textContent,
    place: { top: top - origin.top, left: left - origin.left, width, height },
  };
}

/** Calls `onChange` with the cut-off text that a person rests on, and with null after it. */
function watchCells(
  root: HTMLElement,
  onChange: (cutText: CutText | null) => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  let current: Element | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function close() {
    clearTimeout(timer);
    onChange(null);
  }
  function enter(target: EventTarget | null) {
    const cell = findCell(root, target);
    if (cell === current) return;
    close();
    current = cell;
    if (cell == null) return;
    timer = setTimeout(() => onChange(getCutText(root, cell)), OPEN_DELAY);
  }
  const leave = () => enter(null);

  root.addEventListener(
    "pointerover",
    ({ pointerType, buttons, target }) => {
      // A finger has no hover, and a pressed button is a drag.
      if (pointerType !== "touch" && buttons === 0) enter(target);
    },
    { signal },
  );
  root.addEventListener(
    "pointerout",
    ({ relatedTarget }) => {
      if (findCell(root, relatedTarget) !== current) leave();
    },
    { signal },
  );
  root.addEventListener(
    "focusin",
    ({ target }) => {
      const isByKeys =
        target instanceof Element && target.matches(":focus-visible");
      if (isByKeys) enter(target);
    },
    { signal },
  );
  root.addEventListener("focusout", leave, { signal });
  // These keep `current`, so the tooltip stays away until the pointer reaches another cell.
  root.addEventListener("pointerdown", close, { signal });
  root.addEventListener("keydown", close, { signal });
  root.addEventListener("scroll", close, { signal, capture: true });
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}

/**
 * Shows the whole text of a cell or a title that is too narrow for it. One tooltip serves the whole
 * table, because one per cell would slow the scroll down.
 */
export default function CutTextTooltip() {
  const { elements } = useTable();
  const [cutText, setCutText] = useState<CutText | null>(null);
  useEffect(() => {
    const { root } = elements;
    return root == null ? undefined : watchCells(root, setCutText);
  }, [elements]);

  if (cutText == null) return null;
  return (
    <Tooltip
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) setCutText(null);
      }}
      title={
        <span className="line-clamp-10 wrap-anywhere">{cutText.text}</span>
      }
    >
      {/* The tooltip points at this empty place over the text. A screen reader reads the cell. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={cutText.place}
      />
    </Tooltip>
  );
}
