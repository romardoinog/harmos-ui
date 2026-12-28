import { Suspense, useCallback, useEffect, useId, useState } from "react";
import Badge from "@romardoinog/harmos-ui/Badge";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { type SortItem } from "../../features/sorting/types";
import canPersonSort from "../../features/sorting/utils/can-person-sort";
import { getFieldTitle } from "../grid/get-column-title";
import { type CardSortMenuProps } from "../header/CardSortMenu";
import { UnsortIcon } from "../header/menu-icons";
import lazyPart from "../shell/lazy-part";
import useLabels from "../shell/use-labels";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton from "./ToolbarButton";

/** Stands in for the menu if its code did not load. It turns the button back to closed. */
function ClosedMenu({ isOpen, onClose }: CardSortMenuProps) {
  useEffect(() => {
    if (isOpen) onClose();
  }, [isOpen, onClose]);
  return null;
}

// The code of the menu loads at the first press, because most visits do not open it.
const CardSortMenu = lazyPart(
  () => import("../header/CardSortMenu"),
  ClosedMenu,
);

function hasSortableColumn(table: Table): boolean {
  const { visibleFields } = table.selectors.columns();
  return visibleFields.some((field) => canPersonSort(table, field));
}

/** Says by which column the rows are sorted, for example "Sorted by Name, ascending". */
function SortText({ field, sort }: SortItem) {
  const { sortedBy } = useLabels();
  const title = useTableValue((table) => getFieldTitle(table, field));
  if (title == null) return null;
  // `dir` keeps the order of a text in another language than the page.
  return <p dir="auto">{sortedBy(title, sort)}</p>;
}

/**
 * The button that sorts the cards, because cards have no titles with a menu. It shows the number of
 * the sorted columns, and draws nothing if a person can sort by no shown column.
 */
export default function CardSortButton() {
  const { sortRows } = useLabels();
  const hasSort = useTableValue(hasSortableColumn);
  const sortModel = useTableValue(({ api }) => api.getSortModel());
  const descriptionId = useId();
  const [button, setButton] = useState<HTMLElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpened, setWasOpened] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  if (!hasSort) return null;

  const { length: count } = sortModel;
  return (
    <>
      <Badge
        // The copy of the toolbar in a print shows no controls.
        className="print:hidden"
        // The same places and sizes as the number on the filter button, which stands beside it.
        classes={{
          badge:
            "ring-card pointer-coarse:translate-y-0 [[data-toolbar-group]_&]:pointer-fine:h-4 [[data-toolbar-group]_&]:pointer-fine:min-w-4 [[data-toolbar-group]_&]:pointer-fine:translate-x-1 [[data-toolbar-group]_&]:pointer-fine:-translate-y-2 [[data-toolbar-group]_&]:pointer-fine:px-1 [[data-toolbar-group]_&]:pointer-fine:text-[0.6875rem]",
        }}
        invisible={count === 0}
        badgeContent={<span aria-hidden="true">{count}</span>}
      >
        <ToolbarButton
          ref={setButton}
          startIcon={<UnsortIcon />}
          {...getTriggerContent(null, sortRows)}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-describedby={count === 0 ? undefined : descriptionId}
          onClick={() => {
            setWasOpened(true);
            setIsOpen(!isOpen);
          }}
        />
        {/* A description beside the button keeps the name of the button short. */}
        <div id={descriptionId} className="sr-only">
          {sortModel.map((item) => (
            <SortText key={item.field} {...item} />
          ))}
        </div>
      </Badge>
      {wasOpened ? (
        <Suspense fallback={null}>
          <CardSortMenu isOpen={isOpen} onClose={close} anchorEl={button} />
        </Suspense>
      ) : null}
    </>
  );
}
