import { Suspense, useCallback, useEffect, useState } from "react";
import Button from "@romardoinog/harmos-ui/Button";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { type SortItem } from "../../features/sorting/types";
import canPersonSort from "../../features/sorting/utils/can-person-sort";
import { type CardSortMenuProps } from "../header/CardSortMenu";
import { canPersonOpenMenu } from "../header/ColumnMenu";
import { UnsortIcon } from "../header/menu-icons";
import isPanelDisabled from "../panels/is-panel-disabled";
import lazyPart from "../shell/lazy-part";
import useLabels from "../shell/use-labels";
import getColumnTitle from "./get-column-title";
import { useHeadSizes } from "./head-sizes";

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

/** The column menu has the same item, so an app that takes every column menu away loses both. */
function canManageColumns(table: Table): boolean {
  if (isPanelDisabled(table, "columns")) return false;
  const { visibleFields } = table.selectors.columns();
  return visibleFields.some((field) => canPersonOpenMenu(table, field));
}

/** Says by which column the rows are sorted, for example "Sorted by Name, ascending". */
function SortText({ field, sort }: SortItem) {
  const { sortedBy } = useLabels();
  const title = useTableValue((table) => {
    const column = table.api.getColumn(field);
    return column == null ? null : getColumnTitle(table, column);
  });
  if (title == null) return null;
  // `dir` keeps the order of a text in another language than the page.
  return <p dir="auto">{sortedBy(title, sort)}</p>;
}

/**
 * The line above the titles of the cards: one button for the sort and the columns, and the active
 * sort as text. It is a line of its own because the titles need the whole width of a phone. It stays
 * away if its menu would be empty.
 */
export default function GridHeadSortBar() {
  const { sortAndColumns } = useLabels();
  const { topSpace } = useHeadSizes();
  const hasSort = useTableValue(hasSortableColumn);
  const hasColumnsItem = useTableValue(canManageColumns);
  const sortModel = useTableValue(({ api }) => api.getSortModel());
  const [button, setButton] = useState<HTMLElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpened, setWasOpened] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  if (!hasSort && !hasColumnsItem) return null;
  return (
    <div
      data-top-space={topSpace > 0 ? "" : undefined}
      // The focus ring of the button reaches out of this line. `z-1` keeps it over the background of
      // the titles below, which come later and would cover it.
      className="relative z-1 flex items-center gap-2 px-(--edge-padding) pt-1 data-top-space:pt-2 print:hidden"
    >
      <Button
        ref={setButton}
        color="secondary"
        size="small"
        startIcon={<UnsortIcon />}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        // The margin puts the icon in line with the titles and the cards below.
        className="-ms-3"
        onClick={() => {
          setWasOpened(true);
          setIsOpen(!isOpen);
        }}
      >
        {sortAndColumns}
      </Button>
      <div className="min-w-0 text-xs text-muted wrap-anywhere">
        {sortModel.map((item) => (
          <SortText key={item.field} {...item} />
        ))}
      </div>
      {wasOpened ? (
        <Suspense fallback={null}>
          <CardSortMenu
            isOpen={isOpen}
            onClose={close}
            anchorEl={button}
            hasColumnsItem={hasColumnsItem}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
