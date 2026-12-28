import Menu from "@romardoinog/harmos-ui/Menu";

import { useTable, useTableValue } from "../../core/table-context";
import canPersonSort from "../../features/sorting/utils/can-person-sort";
import { getFieldTitle } from "../grid/get-column-title";
import MenuChoice from "./MenuChoice";
import MenuSection from "./MenuSection";
import SortMenuItems from "./SortMenuItems";

/** Sorts by one column alone. The menu stays open, so a person can also pick the direction. */
function ColumnChoice({ field }: { field: string }) {
  const { api } = useTable();
  const isSortable = useTableValue((table) => canPersonSort(table, field));
  const title = useTableValue((table) => getFieldTitle(table, field)) ?? "";
  const items = useTableValue((table) => table.api.getSortModel());
  if (!isSortable) return null;

  const isChosen = items[0]?.field === field;
  const direction = items.find((item) => item.field === field)?.sort;
  return (
    <MenuChoice
      label={title}
      isChosen={isChosen}
      closeOnClick={false}
      onChoose={() => {
        // Without a direction, `sortColumn` takes the first one of the `sortingOrder`.
        if (!isChosen) api.sortColumn(field, direction);
      }}
    />
  );
}

/** The directions for the first sorted column, and the item that ends its sort. */
function DirectionItems() {
  const column = useTableValue(({ api }) => {
    const field = api.getSortModel()[0]?.field ?? null;
    return field == null ? null : api.getColumn(field);
  });
  return column == null ? null : <SortMenuItems column={column} />;
}

/** The props of `CardSortMenu`. */
export interface CardSortMenuProps {
  isOpen: boolean;
  onClose: () => void;
  anchorEl: HTMLElement | null;
}

/**
 * The sort menu of the cards: the columns to sort by, and the direction. Its code loads at the
 * first press on the button, see `CardSortButton`.
 */
export default function CardSortMenu({
  isOpen,
  onClose,
  anchorEl,
}: CardSortMenuProps) {
  const { visibleFields } = useTableValue(({ selectors }) =>
    selectors.columns(),
  );
  return (
    <Menu open={isOpen} onClose={onClose} anchorEl={anchorEl}>
      <MenuSection>
        {visibleFields.map((field) => (
          <ColumnChoice key={field} field={field} />
        ))}
      </MenuSection>
      <MenuSection>
        <DirectionItems />
      </MenuSection>
    </Menu>
  );
}
