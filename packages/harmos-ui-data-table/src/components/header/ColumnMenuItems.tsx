import { MenuItem } from "@romardoinog/harmos-ui/Menu";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import { type PinnedSide } from "../../features/columns/types";
import { type ColumnState } from "../../types/column";
import isPanelDisabled from "../panels/is-panel-disabled";
import useLabels from "../shell/use-labels";
import useTableProps from "../shell/use-table-props";
import AggregationMenu from "./AggregationMenu";
import { canPersonResize } from "./ColumnResizeHandle";
import { selectComputedMarks } from "./column-marks";
import GroupingMenuItems from "./GroupingMenuItems";
import MenuSection from "./MenuSection";
import {
  AutosizeIcon,
  DeleteIcon,
  EditIcon,
  HideIcon,
  PinIcon,
  UnpinIcon,
} from "./menu-icons";
import SortMenuItems from "./SortMenuItems";

import { ColumnsIcon, FilterIcon, FormulaIcon } from "../toolbar/icons";

interface ItemsProps {
  column: ColumnState;
}

/**
 * Gives the focus to the title beside a column that is about to leave the table. Cards have no titles,
 * so there the closing menu gives the focus back to the element that had it before.
 */
function focusNeighbour(table: Table, field: string) {
  if (showsCards(table)) return;
  const { api } = table;
  const columns = api.getVisibleColumns();
  const index = columns.findIndex((column) => column.field === field);
  const neighbour = columns[index + 1] ?? columns[index - 1] ?? null;
  if (neighbour != null) api.setColumnHeaderFocus(neighbour.field);
}

/** What the title tells only in a tooltip, because a touch screen shows none. */
function ColumnInfo({ column: { field, description } }: ItemsProps) {
  const mark = useTableValue((table) => selectComputedMarks(table).get(field));
  const { formulaErrorText } = useLabels();
  if (description == null && mark == null) return null;
  return (
    <div className="flex max-w-64 flex-col gap-1 px-3 py-1.5 text-xs text-muted">
      {description == null ? null : <p>{description}</p>}
      {mark == null ? null : (
        <p className="font-mono break-words">{mark.formula}</p>
      )}
      {mark?.problem == null ? null : (
        <p className="text-stop">
          {formulaErrorText(mark.problem.message, mark.problem.reason ?? null)}
        </p>
      )}
    </div>
  );
}

function PinItems({ column: { field, pinnable, pinnedSide } }: ItemsProps) {
  const { api } = useTable();
  const labels = useLabels();
  const { disableColumnPinning } = useTableProps();
  if (disableColumnPinning === true || pinnable === false) return null;
  const pin = (side: PinnedSide) => api.pinColumn(field, side);
  return (
    <>
      {pinnedSide === "start" ? null : (
        <MenuItem
          icon={<PinIcon className="rtl:-scale-x-100" />}
          onClick={() => pin("start")}
        >
          {labels.pinToStart}
        </MenuItem>
      )}
      {pinnedSide === "end" ? null : (
        <MenuItem
          icon={<PinIcon className="ltr:-scale-x-100" />}
          onClick={() => pin("end")}
        >
          {labels.pinToEnd}
        </MenuItem>
      )}
      {pinnedSide == null ? null : (
        <MenuItem icon={<UnpinIcon />} onClick={() => api.unpinColumn(field)}>
          {labels.unpin}
        </MenuItem>
      )}
    </>
  );
}

function FilterItem({ column: { field, filterable } }: ItemsProps) {
  const { api } = useTable();
  const { filterColumn } = useLabels();
  const { disableColumnFilter } = useTableProps();
  if (disableColumnFilter === true || filterable === false) return null;
  if (api.getFilterOperators(field).length === 0) return null;
  return (
    <MenuItem icon={<FilterIcon />} onClick={() => api.showFilterPanel(field)}>
      {filterColumn}
    </MenuItem>
  );
}

function ComputedColumnItems({ column: { field } }: ItemsProps) {
  const table = useTable();
  const { api } = table;
  const labels = useLabels();
  const { disableComputedColumns, dataSource } = useTableProps();
  const isPivotActive = useTableValue((source) => source.api.isPivotActive());
  const mark = useTableValue((source) =>
    selectComputedMarks(source).get(field),
  );
  if (disableComputedColumns === true || dataSource != null || isPivotActive) {
    return null;
  }

  const addBehind = () => {
    const index = api.getColumnIndex(field, false);
    api.showComputedColumnEditor(undefined, index + 1);
  };
  const remove = () => {
    focusNeighbour(table, field);
    api.removeComputedColumn(field, { undoable: true });
  };
  return (
    <>
      <MenuItem icon={<FormulaIcon />} onClick={addBehind}>
        {labels.addComputedColumn}
      </MenuItem>
      {mark?.isEditable === true ? (
        <>
          <MenuItem
            icon={<EditIcon />}
            onClick={() => api.showComputedColumnEditor(field)}
          >
            {labels.editComputedColumn}
          </MenuItem>
          <MenuItem icon={<DeleteIcon />} onClick={remove}>
            {labels.deleteComputedColumn}
          </MenuItem>
        </>
      ) : null}
    </>
  );
}

function LayoutItems({ column }: ItemsProps) {
  const table = useTable();
  const { api } = table;
  const labels = useLabels();
  const { disableAutosize, autosizeOptions } = useTableProps();
  const isColumnsDisabled = useTableValue((source) =>
    isPanelDisabled(source, "columns"),
  );
  const { field, hideable } = column;
  // The columns of the cards have no width.
  const isCards = useTableValue(showsCards);
  const canAutosize =
    !isCards && disableAutosize !== true && canPersonResize(table, column);
  const hide = () => {
    focusNeighbour(table, field);
    api.setColumnVisibility(field, false);
  };
  const autosize = () =>
    void api.autosizeColumns({ ...autosizeOptions, columns: [field] });
  return (
    <>
      {canAutosize ? (
        <MenuItem icon={<AutosizeIcon />} onClick={autosize}>
          {labels.autosizeColumn}
        </MenuItem>
      ) : null}
      {hideable === false ? null : (
        <MenuItem icon={<HideIcon />} onClick={hide}>
          {labels.hideColumn}
        </MenuItem>
      )}
      {isColumnsDisabled ? null : (
        <MenuItem
          icon={<ColumnsIcon />}
          onClick={() => api.showPanel("columns")}
        >
          {labels.manageColumns}
        </MenuItem>
      )}
    </>
  );
}

/** The actions of a column that a person may use. An app can add them to its own column menu. */
export default function ColumnMenuItems({ field }: { field: string }) {
  const column = useTableValue(({ api }) => api.getColumn(field));
  if (column == null) return null;
  return (
    <>
      <MenuSection>
        <ColumnInfo column={column} />
      </MenuSection>
      <MenuSection>
        <SortMenuItems column={column} />
      </MenuSection>
      <MenuSection>
        <PinItems column={column} />
      </MenuSection>
      <MenuSection>
        <FilterItem column={column} />
        <AggregationMenu column={column} />
        <GroupingMenuItems column={column} />
      </MenuSection>
      <MenuSection>
        <ComputedColumnItems column={column} />
      </MenuSection>
      <MenuSection>
        <LayoutItems column={column} />
      </MenuSection>
    </>
  );
}
