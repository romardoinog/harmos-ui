import {
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import { type Table } from "../../core/table";
import { useTable } from "../../core/table-context";
import isForwardArrow from "../../core/utils/is-forward-arrow";
import joinClasses from "../shell/join-classes";
import { TOOLBAR_ITEM_ATTRIBUTE, ToolbarContext } from "./toolbar-context";
import useResultAnnouncement from "./use-result-announcement";

/** The props of `Toolbar`: the props of its `div`. */
export type ToolbarProps = ComponentProps<"div">;

const ITEM_SELECTOR = `[${TOOLBAR_ITEM_ATTRIBUTE}]`;

/** Returns the button of the toolbar behind an event. A menu of a button is outside of it. */
function getItem(event: FocusEvent<HTMLElement> | KeyboardEvent<HTMLElement>) {
  const { target, currentTarget } = event;
  if (!(target instanceof HTMLElement)) return null;
  if (!currentTarget.contains(target)) return null;
  return target.closest<HTMLElement>(ITEM_SELECTOR);
}

/** Returns the button that a key goes to. Null for another key and at an end of the row. */
function getNextItem(
  table: Table,
  toolbar: HTMLElement,
  item: HTMLElement,
  key: string,
): HTMLElement | null {
  const items = [...toolbar.querySelectorAll<HTMLElement>(ITEM_SELECTOR)];
  const index = items.indexOf(item);
  switch (key) {
    case "ArrowRight":
    case "ArrowLeft":
      return items[index + (isForwardArrow(table, key) ? 1 : -1)] ?? null;
    case "Home":
      return items.at(0) ?? null;
    case "End":
      return items.at(-1) ?? null;
    default:
      return null;
  }
}

/**
 * On a narrow table, an open `QuickFilter` takes the whole row, so the other parts hide and the
 * toolbar stays in one line. A part around the search itself stays, and a print shows all parts.
 */
const HIDDEN_BY_SEARCH =
  "not-print:@max-2xl:[&:has([data-toolbar-search=open])>:not([data-toolbar-search=open],:has([data-toolbar-search=open]))]:hidden";

/**
 * The icon buttons reach into the edge padding by `--edge-shift`, but an open field does not. While
 * a field is open, a narrow toolbar takes both sides out by 4px, and a wide one takes out its end
 * only. The field has no margin of its own, because its `ms-auto` keeps it at the end of the row.
 */
const OPEN_SEARCH_EDGE =
  "not-print:@max-2xl:[&:has(>[data-toolbar-search=open])]:-mx-1 not-print:@2xl:[&:has(>[data-toolbar-search=open]:last-child)]:-me-1";

const CLASSES = `flex min-w-0 flex-auto flex-wrap items-center gap-2 ${HIDDEN_BY_SEARCH} ${OPEN_SEARCH_EDGE}`;

/**
 * The row of buttons above the grid, for an own `toolbar` slot. Its `ToolbarButton`s and triggers
 * are one stop of the Tab key, and the arrow keys move between them.
 */
export default function Toolbar({
  className = "",
  onKeyDown,
  onFocus,
  ref: outerRef = null,
  ...props
}: ToolbarProps) {
  useResultAnnouncement();
  const table = useTable();
  const elementRef = useRef<HTMLDivElement | null>(null);
  const setElement = useCallback(
    (element: HTMLDivElement | null) => {
      elementRef.current = element;
      if (typeof outerRef === "function") outerRef(element);
      else if (outerRef != null) outerRef.current = element;
    },
    [outerRef],
  );
  const [tabStopId, setTabStopId] = useState<string | null>(null);

  const updateTabStop = useCallback(() => {
    const ids: Array<string> = [];
    const items = elementRef.current?.querySelectorAll(ITEM_SELECTOR) ?? [];
    for (const item of items) {
      ids.push(item.getAttribute(TOOLBAR_ITEM_ATTRIBUTE) ?? "");
    }
    setTabStopId((current) => {
      const isThere = current != null && ids.includes(current);
      return isThere ? current : (ids[0] ?? null);
    });
  }, []);
  const items = useMemo(
    () => ({ tabStopId, updateTabStop }),
    [tabStopId, updateTabStop],
  );

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.metaKey) return;
    const item = getItem(event);
    if (item == null) return;
    const next = getNextItem(table, event.currentTarget, item, event.key);
    if (next == null) return;
    event.preventDefault();
    next.focus();
  }

  return (
    <ToolbarContext value={items}>
      <div
        role="toolbar"
        aria-orientation="horizontal"
        {...props}
        ref={setElement}
        onKeyDown={moveFocus}
        onFocus={(event) => {
          onFocus?.(event);
          const item = getItem(event);
          if (item == null) return;
          setTabStopId(item.getAttribute(TOOLBAR_ITEM_ATTRIBUTE));
        }}
        className={joinClasses(CLASSES, className)}
      />
    </ToolbarContext>
  );
}
