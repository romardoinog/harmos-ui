import Checkbox from "@romardoinog/harmos-ui/Checkbox";
import IconButton from "@romardoinog/harmos-ui/IconButton";
import Select from "@romardoinog/harmos-ui/Select";

import { useTable } from "../../../core/table-context";
import { type PivotModel } from "../../../features/pivoting/types";
import { type ColumnState } from "../../../types/column";
import useLabels from "../../shell/use-labels";
import useTableProps from "../../shell/use-table-props";
import DropLine from "../DropLine";
import { DROP_KEY_ATTRIBUTE } from "../use-drag-move";
import getValueFunctions from "./get-value-functions";
import PivotFieldMenu from "./PivotFieldMenu";
import PivotGrip from "./PivotGrip";
import { type PivotArea, toDropKey } from "./pivot-areas";
import { type PivotMoves } from "./use-pivot-moves";

import { ArrowUpIcon } from "@romardoinog/harmos-ui/icons";

/** Changes one entry of an area and leaves the others as they are. */
function changeEntry<Entry extends { field: string }>(
  entries: ReadonlyArray<Entry>,
  field: string,
  change: Partial<Entry>,
): ReadonlyArray<Entry> {
  return entries.map((entry) =>
    entry.field === field ? { ...entry, ...change } : entry,
  );
}

/** Leaves a field out of the pivot table, or takes it back in, without a change of its place. */
function setHidden(
  model: PivotModel,
  area: PivotArea,
  field: string,
  hidden: boolean,
): PivotModel {
  const { rows, columns, values } = model;
  if (area === "rows") {
    return { ...model, rows: changeEntry(rows, field, { hidden }) };
  }
  if (area === "columns") {
    return { ...model, columns: changeEntry(columns, field, { hidden }) };
  }
  return { ...model, values: changeEntry(values, field, { hidden }) };
}

/** Sorts the columns that a field makes. Without a sort, they go up. */
function ColumnSort({ entry }: { entry: PivotModel["columns"][number] }) {
  const { api } = useTable();
  const { sortAscending, sortDescending } = useLabels();
  const isDescending = entry.sort === "desc";
  return (
    <IconButton
      size="small"
      aria-label={isDescending ? sortAscending : sortDescending}
      onClick={() => {
        const model = api.getPivotModel();
        const sort = isDescending ? "asc" : "desc";
        const columns = changeEntry(model.columns, entry.field, { sort });
        api.setPivotModel({ ...model, columns });
      }}
    >
      <ArrowUpIcon className={isDescending ? "rotate-180" : ""} />
    </IconButton>
  );
}

/** Picks the function that makes one value of many. */
function ValueFunction({
  entry: { field, aggFunc },
  title,
  column,
}: {
  entry: PivotModel["values"][number];
  title: string;
  column: ColumnState | null;
}) {
  const { api } = useTable();
  const labels = useLabels();
  const props = useTableProps();
  const offered =
    column == null ? [] : getValueFunctions(props, column, labels);
  // The app can set a function that it does not offer, and the list must still show it.
  const isOffered = offered.some(({ value }) => value === aggFunc);
  const options = isOffered
    ? offered
    : [...offered, { value: aggFunc, label: aggFunc }];
  return (
    <Select
      className="w-28 shrink-0"
      size="small"
      aria-label={labels.pivotFunction(title)}
      disabled={offered.length === 0}
      options={options}
      value={aggFunc}
      onChange={(_event, value) => {
        if (value == null) return;
        const model = api.getPivotModel();
        const values = changeEntry(model.values, field, { aggFunc: value });
        api.setPivotModel({ ...model, values });
      }}
    />
  );
}

interface PivotEntryProps {
  model: PivotModel;
  area: PivotArea;
  index: number;
  field: string;
  /** Null for a field that the app set, and that a person cannot move. */
  column: ColumnState | null;
  moves: PivotMoves;
}

/** One field in an area of the pivot, with its handle, its checkbox and its menu. */
export default function PivotEntry({
  model,
  area,
  index,
  field,
  column,
  moves,
}: PivotEntryProps) {
  const { api } = useTable();
  const labels = useLabels();
  const { columns: appColumns } = useTableProps();
  const { draggedKey, place } = moves.drag;

  const key = toDropKey({ area, field });
  const isHidden = model[area][index]?.hidden === true;
  const ownColumn = appColumns.find((other) => other.field === field);
  const title = column?.headerName ?? ownColumn?.headerName ?? field;
  const columnEntry = area === "columns" ? model.columns[index] : null;
  const valueEntry = area === "values" ? model.values[index] : null;
  return (
    <li
      {...{ [DROP_KEY_ATTRIBUTE]: key }}
      className={`relative flex items-center gap-1 ${draggedKey === key ? "opacity-50" : ""}`}
    >
      {column == null ? (
        <span className="size-8 shrink-0 pointer-coarse:size-11" />
      ) : (
        <PivotGrip drag={moves.drag} dropKey={key} />
      )}
      <Checkbox
        size="small"
        aria-label={labels.usePivotField(title)}
        checked={!isHidden}
        disabled={column == null}
        onChange={(_event, checked) =>
          api.setPivotModel(setHidden(model, area, field, !checked))
        }
      />
      <span
        className={`min-w-0 flex-1 truncate ${isHidden ? "text-muted" : ""}`}
      >
        {title}
      </span>
      {columnEntry == null ? null : <ColumnSort entry={columnEntry} />}
      {valueEntry == null ? null : (
        <ValueFunction entry={valueEntry} title={title} column={column} />
      )}
      {column == null ? null : (
        <PivotFieldMenu
          entry={{ area, field }}
          title={title}
          index={index}
          count={model[area].length}
          moves={moves}
        />
      )}
      {place?.key === key ? <DropLine side={place.side} /> : null}
    </li>
  );
}
