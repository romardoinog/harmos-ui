import Menu, { MenuItem } from "@romardoinog/harmos-ui/Menu";

import { useTable, useTableValue } from "../../core/table-context";
import {
  type SortDirection,
  type SortItem,
} from "../../features/sorting/types";
import canPersonSort from "../../features/sorting/utils/can-person-sort";
import getSortingOrder from "../../features/sorting/utils/get-sorting-order";
import { getFieldTitle } from "../grid/get-column-title";
import useLabels from "../shell/use-labels";
import useTableProps from "../shell/use-table-props";
import MenuChoice from "./MenuChoice";
import MenuSection from "./MenuSection";
import { UnsortIcon } from "./menu-icons";

/** `MenuItem` is 36px high for a mouse and 44px for a finger. This makes the first one 40px. */
const ITEM_HEIGHT = "pointer-fine:[&_[role^=menuitem]]:min-h-10";

/** Sorts by a column. The menu stays open, so a person can also pick the direction. */
function ColumnChoice({ field }: { field: string }) {
  const { api } = useTable();
  const { multipleColumnsSortingMode, disableMultipleColumnsSorting } =
    useTableProps();
  const isSortable = useTableValue((table) => canPersonSort(table, field));
  const title = useTableValue((table) => getFieldTitle(table, field)) ?? "";
  const items = useTableValue((table) => table.api.getSortModel());
  if (!isSortable) return null;

  const direction = items.find((item) => item.field === field)?.sort;
  // With `disableMultipleColumnsSorting`, `sortColumn` keeps one column, so a choice replaces it.
  const isAdded =
    multipleColumnsSortingMode === "always" &&
    disableMultipleColumnsSorting !== true;
  function choose() {
    const isDone = direction != null && (isAdded || items.length === 1);
    // Without a direction, `sortColumn` takes the first one of the `sortingOrder`.
    if (!isDone) api.sortColumn(field, direction, isAdded);
  }
  return (
    <MenuChoice
      label={title}
      isChosen={direction != null}
      isMultiple={isAdded}
      closeOnClick={false}
      onChoose={choose}
    />
  );
}

interface DirectionChoicesProps extends SortItem {
  /** Whether the title of the column stands above, because several columns sort. */
  hasHeading: boolean;
}

/** The directions of one sorted column, and the item that ends its sort. */
function DirectionChoices({ field, sort, hasHeading }: DirectionChoicesProps) {
  const { api } = useTable();
  const { sortAscending, sortDescending, unsort } = useLabels();
  const isSortable = useTableValue((table) => canPersonSort(table, field));
  const title = useTableValue((table) => getFieldTitle(table, field)) ?? "";
  const order = useTableValue((table) => getSortingOrder(table, field));
  if (!isSortable) return null;

  const directions: Array<SortDirection> = [];
  // The order of an app can hold a direction twice, and the menu offers it once.
  for (const direction of new Set(order)) {
    if (direction != null) directions.push(direction);
  }
  // True keeps the other sorted columns and the place of this one among them.
  const change = (direction: SortDirection | null) =>
    api.sortColumn(field, direction, true);
  return (
    <MenuSection>
      <div role="group" aria-label={title}>
        {hasHeading ? (
          <p aria-hidden="true" className="px-3 py-1.5 text-xs text-muted">
            {title}
          </p>
        ) : null}
        {directions.map((direction) => (
          <MenuChoice
            key={direction}
            label={direction === "asc" ? sortAscending : sortDescending}
            isChosen={direction === sort}
            onChoose={() => {
              if (direction !== sort) change(direction);
            }}
          />
        ))}
        {order.includes(null) ? (
          <MenuItem icon={<UnsortIcon />} onClick={() => change(null)}>
            {unsort}
          </MenuItem>
        ) : null}
      </div>
    </MenuSection>
  );
}

/** The props of `CardSortMenu`. */
export interface CardSortMenuProps {
  isOpen: boolean;
  onClose: () => void;
  anchorEl: HTMLElement | null;
}

/**
 * The menu of the sort button: the columns to sort by, and the directions of each sorted column. Its
 * code loads at the first press on the button, see `CardSortButton`.
 */
export default function CardSortMenu({
  isOpen,
  onClose,
  anchorEl,
}: CardSortMenuProps) {
  const { visibleFields } = useTableValue(({ selectors }) =>
    selectors.columns(),
  );
  const items = useTableValue(({ api }) => api.getSortModel());
  const { sortRows } = useLabels();
  const hasHeading = items.length > 1;
  return (
    <Menu
      open={isOpen}
      onClose={onClose}
      anchorEl={anchorEl}
      aria-label={sortRows}
      className={ITEM_HEIGHT}
    >
      <MenuSection>
        {visibleFields.map((field) => (
          <ColumnChoice key={field} field={field} />
        ))}
      </MenuSection>
      {items.map((item) => (
        <DirectionChoices key={item.field} {...item} hasHeading={hasHeading} />
      ))}
    </Menu>
  );
}
