import {
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import ClickAwayListener from "@romardoinog/harmos-ui/ClickAwayListener";
import Popper from "@romardoinog/harmos-ui/Popper";

import { type Table } from "../../core/table";
import { useTable } from "../../core/table-context";
import getScrollArea from "../../core/utils/get-scroll-area";
import {
  FOOTER_ATTRIBUTE,
  TOOLBAR_ATTRIBUTE,
} from "../../features/exporting/utils/print-attributes";
import { findInTable } from "../../features/focus/utils/find-element";
import { PANEL_PLACE_ATTRIBUTE } from "./PanelPlace";
import useCloseOutside from "./use-close-outside";
import usePanelFocus from "./use-panel-focus";

/** The buttons of the toolbar that open a dropdown. */
export type DropdownName = "columns" | "filters" | "pivot" | "computedColumn";

/**
 * Marks the button that opens a dropdown. Its value is the name of the dropdown. The "More" button
 * of the cards has several names with a space between them, because the buttons in its popover go
 * away when a dropdown opens.
 */
export const DROPDOWN_TRIGGER_ATTRIBUTE = "data-panel-trigger";

/** Returns the button of a dropdown in the toolbar. Null if the toolbar has none. */
export function findTrigger(
  table: Table,
  name: DropdownName,
): HTMLElement | null {
  // `~=` finds one name in a list with spaces.
  return findInTable(table, `[${DROPDOWN_TRIGGER_ATTRIBUTE}~="${name}"]`);
}

/** Whether an element is a button of the app that stays in the page while the dropdown is open. */
function isLastingButton(root: Element | null, button: HTMLButtonElement) {
  if (!button.isConnected) return false;
  // An item of a menu goes away with its menu.
  if (button.matches('[role^="menuitem"]')) return false;
  if (root?.contains(button) !== true) return true;
  // The titles, the rows and the text of an empty table change with the choices in the dropdown.
  const strips = `[${TOOLBAR_ATTRIBUTE}], [${FOOTER_ATTRIBUTE}]`;
  return button.closest(strips) != null;
}

/** Whether a part of an element is between the top and the bottom of what the page shows. */
function isInView(element: HTMLElement) {
  const area = getScrollArea(element);
  const { top, bottom } = element.getBoundingClientRect();
  return bottom >= area.top && top <= area.bottom;
}

/**
 * Returns the element that a dropdown stands at: its button in the toolbar, else the button of the
 * app that has opened it, else the place below the titles. The button of the app also counts if a
 * person has scrolled the toolbar out of view.
 */
function findAnchor(
  table: Table,
  name: DropdownName,
  button: HTMLButtonElement | null,
): HTMLElement | null {
  const trigger = findTrigger(table, name);
  if (trigger != null && isInView(trigger)) return trigger;
  const { root } = table.elements;
  if (button != null && isLastingButton(root, button)) return button;
  if (trigger != null) return trigger;
  return findInTable(table, `[${PANEL_PLACE_ATTRIBUTE}]`) ?? root;
}

/** Whether a key press closes the dropdown. An open list in it takes the key first. */
function isClosingKey(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Escape" || event.defaultPrevented) return false;
  // The key ends the composition of an input method, for example of Japanese.
  if (event.nativeEvent.isComposing) return false;
  const { target, currentTarget } = event;
  if (!(target instanceof Element)) return false;
  // The event of a list also comes through React, from outside of the dropdown.
  if (!currentTarget.contains(target)) return false;
  return target.closest('[aria-expanded="true"]') == null;
}

/** A field applies its typed text on blur, and a removed field sends no blur. */
function applyTypedText(dropdown: HTMLElement | null) {
  if (dropdown?.contains(document.activeElement)) {
    dropdown.focus({ preventScroll: true });
  }
}

interface DropdownProps {
  name: DropdownName;
  /** The name of the window for a screen reader. */
  label: string;
  onClose: () => void;
  /** False while the table itself appears. The dropdown then takes no focus. */
  isReadyRef: RefObject<boolean>;
  /** Whether it is open from the start and appears later. It then takes no focus. Default false. */
  hasWaited?: boolean;
  /** The button that was clicked last, from `useLastButton`. */
  lastButtonRef: RefObject<HTMLButtonElement | null>;
  /** The class for the width. A narrow screen makes it smaller. */
  className: string;
  children: ReactNode;
}

interface Place {
  anchor: Element;
  takesFocus: boolean;
}

function DropdownContent({
  name,
  label,
  onClose,
  className,
  children,
  takesFocus,
}: Omit<DropdownProps, "isReadyRef" | "hasWaited" | "lastButtonRef"> &
  Pick<Place, "takesFocus">) {
  const ref = useRef<HTMLDivElement | null>(null);
  usePanelFocus(ref, name, takesFocus);
  const closeOutside = useCloseOutside(ref, onClose);
  return (
    <ClickAwayListener onClickAway={closeOutside}>
      <div
        ref={ref}
        role="dialog"
        tabIndex={-1}
        aria-label={label}
        // It scrolls here, inside of the listener, so a press on the scrollbar is no press outside.
        className={`max-h-(--available-height) max-w-(--available-width) overflow-y-auto overscroll-contain rounded-2xl border border-edge bg-overlay p-4 text-sm text-ink shadow-(--popup-shadow) overlay-filter outline-none ${className}`}
        onKeyDown={(event) => {
          if (!isClosingKey(event)) return;
          event.stopPropagation();
          applyTypedText(event.currentTarget);
          onClose();
        }}
      >
        <div className="@container">{children}</div>
      </div>
    </ClickAwayListener>
  );
}

/**
 * The open window at a button of the toolbar, in the look of its menus. A press outside, Escape and a
 * second click on the button close it.
 */
export default function Dropdown({
  isReadyRef,
  hasWaited = false,
  lastButtonRef,
  ...props
}: DropdownProps) {
  const table = useTable();
  const { name } = props;
  const [place, setPlace] = useState<Place | null>(null);
  // A layout effect is too early: with `initialState.openPanel`, the table has no root element then.
  useEffect(() => {
    // The content appears a moment later, when the table is always ready.
    const takesFocus = isReadyRef.current && !hasWaited;
    let anchor: HTMLElement | null = null;
    function standAt(next: HTMLElement | null, canScroll: boolean) {
      anchor = next;
      if (next == null) return;
      if (canScroll && !isInView(next)) {
        next.scrollIntoView({ block: "nearest" });
      }
      setPlace({ anchor: next, takesFocus });
    }
    // Nobody has opened a dropdown without the focus, so the page must not move for it.
    standAt(findAnchor(table, name, lastButtonRef.current), takesFocus);
    // A button of the app can leave the page later, for example with its dialog. The last button is
    // then often one inside of the dropdown, so it does not count.
    const observer = new MutationObserver(() => {
      if (anchor?.isConnected !== false) return;
      // An app can draw its toolbar anew at any time, also after a person has scrolled past it.
      const isRedrawn = anchor.hasAttribute(DROPDOWN_TRIGGER_ATTRIBUTE);
      standAt(findAnchor(table, name, null), takesFocus && !isRedrawn);
    });
    observer.observe(document, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [table, name, isReadyRef, hasWaited, lastButtonRef]);
  if (place == null) return null;
  return (
    <Popper open anchorEl={place.anchor} placement="bottom-start" offset={6}>
      <DropdownContent {...props} takesFocus={place.takesFocus} />
    </Popper>
  );
}
