import {
  Suspense,
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useState,
} from "react";
import Badge from "@romardoinog/harmos-ui/Badge";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { type SortItem } from "../../features/sorting/types";
import canPersonSort from "../../features/sorting/utils/can-person-sort";
import { getFieldTitle } from "../grid/get-column-title";
import { type CardSortMenuProps } from "../header/CardSortMenu";
import { UnsortIcon } from "../header/menu-icons";
import { retriedPart } from "../shell/lazy-part";
import { useAnnounce } from "../shell/shell-context";
import useLabels from "../shell/use-labels";
import { COUNT_BADGE } from "./FilterPanelTrigger";
import getTriggerContent from "./get-trigger-content";
import ToolbarButton, { ACTIVE_TONE } from "./ToolbarButton";

interface LoadedMenuProps extends CardSortMenuProps {
  /** Runs if the code of the menu did not load. */
  onFail: () => void;
}

/** Stands in for the menu if its code did not load. */
function MissingMenu({ onFail }: LoadedMenuProps) {
  const fail = useEffectEvent(onFail);
  useEffect(() => fail(), []);
  return null;
}

// The code of the menu loads at the first press, because most visits do not open it.
const CardSortMenu = retriedPart<LoadedMenuProps>(
  () => import("../header/CardSortMenu"),
  MissingMenu,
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
 * The button that sorts the rows in every layout. Cards and the list view need it, because they have
 * no column titles to click. It shows the number of the sorted columns, and draws nothing if a person
 * can sort by no shown column.
 */
export default function CardSortButton() {
  const { sortRows, openFailed } = useLabels();
  const announce = useAnnounce();
  const hasSort = useTableValue(hasSortableColumn);
  const sortModel = useTableValue(({ api }) => api.getSortModel());
  const descriptionId = useId();
  const [button, setButton] = useState<HTMLElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpened, setWasOpened] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  if (!hasSort) return null;

  function handleFail() {
    close();
    // The next press mounts the menu again, which loads its code again.
    setWasOpened(false);
    announce(openFailed);
  }

  const { length: count } = sortModel;
  return (
    <>
      <Badge
        // The copy of the toolbar in a print shows no controls.
        className="print:hidden"
        classes={COUNT_BADGE}
        invisible={count === 0}
        badgeContent={<span aria-hidden="true">{count}</span>}
      >
        <ToolbarButton
          ref={setButton}
          startIcon={<UnsortIcon />}
          className={count === 0 ? "" : ACTIVE_TONE}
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
          <CardSortMenu
            isOpen={isOpen}
            onClose={close}
            anchorEl={button}
            onFail={handleFail}
          />
        </Suspense>
      ) : null}
    </>
  );
}
