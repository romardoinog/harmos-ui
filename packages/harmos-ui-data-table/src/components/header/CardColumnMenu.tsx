import { useEffect, useState } from "react";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import { findInTable } from "../../features/focus/utils/find-element";
import { getFieldTitle } from "../grid/get-column-title";
import { findTrigger } from "../panels/Dropdown";
import { PANEL_PLACE_ATTRIBUTE } from "../panels/PanelPlace";
import useLabels from "../shell/use-labels";
import { ColumnMenuPopup } from "./ColumnMenu";

/** Returns the column whose menu is open. Null if none is, or if the table has no such column. */
function getOpenField({ api, store }: Table): string | null {
  const { openColumnMenu } = store.getState();
  if (openColumnMenu == null || api.getColumn(openColumnMenu) == null) {
    return null;
  }
  return openColumnMenu;
}

/** Whether an element can hold the menu. An item of another menu goes away with that menu. */
function isLasting(element: Element | null): element is HTMLElement {
  if (!(element instanceof HTMLElement) || element === document.body) {
    return false;
  }
  return element.closest('[role="menu"]') == null;
}

/**
 * Returns the element that the menu stands at: the focused one, else the button of the columns panel,
 * else the place above the cards. The menu gives the focus back to the element that has it now, so
 * the button takes it first.
 */
function takeAnchor(table: Table): HTMLElement | null {
  const { activeElement } = document;
  if (isLasting(activeElement)) return activeElement;
  const trigger = findTrigger(table, "columns");
  trigger?.focus();
  return trigger ?? findInTable(table, `[${PANEL_PLACE_ATTRIBUTE}]`);
}

/** The title of the column above the items, because in cards no title stands beside the menu. */
function MenuHeading({ title }: { title: string }) {
  const { columnMenu } = useLabels();
  return (
    <p
      // Before version 0.3.2 of `@romardoinog/harmos-ui`, `Menu` ignores its `aria-label`. The
      // heading then sets the same name on the element of the menu.
      ref={(heading) => {
        const menu = heading?.closest('[role="menu"]') ?? null;
        menu?.setAttribute("aria-label", columnMenu(title));
      }}
      aria-hidden="true"
      className="px-3 py-1.5 text-xs wrap-anywhere text-muted"
    >
      {title}
    </p>
  );
}

/** The menu of a column in cards. They have no titles, so one menu serves every column. */
export default function CardColumnMenu() {
  const table = useTable();
  const openField = useTableValue(getOpenField);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [isPlaced, setIsPlaced] = useState(false);
  // The menu keeps its items while it fades out.
  const [lastField, setLastField] = useState(openField);
  if (openField != null && openField !== lastField) setLastField(openField);
  const title = useTableValue((source) =>
    lastField == null ? null : getFieldTitle(source, lastField),
  );

  const isRequested = openField != null;
  // A panel that closes in the same step gives its focus back in the cleanup of an effect. React runs
  // the cleanups first, so this effect finds the focus at its final place.
  useEffect(() => {
    if (!isRequested) return undefined;
    setAnchor(takeAnchor(table));
    setIsPlaced(true);
    return () => setIsPlaced(false);
  }, [table, isRequested]);

  if (lastField == null) return null;
  return (
    <ColumnMenuPopup
      field={lastField}
      title={title}
      isOpen={isRequested && isPlaced}
      anchorEl={anchor}
      heading={title == null ? null : <MenuHeading title={title} />}
    />
  );
}
