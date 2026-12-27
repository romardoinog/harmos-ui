import { useId, useMemo, useState } from "react";
import { FormControlLabel } from "@romardoinog/harmos-ui/FormControl";
import Switch from "@romardoinog/harmos-ui/Switch";

import { useTable, useTableValue } from "../../../core/table-context";
import { type ColumnState } from "../../../types/column";
import useLabels from "../../shell/use-labels";
import SearchField from "../SearchField";
import { DROP_KEY_ATTRIBUTE } from "../use-drag-move";
import { PANEL_FOCUS_ATTRIBUTE } from "../use-panel-focus";
import PivotAreaSection from "./PivotAreaSection";
import PivotFieldMenu from "./PivotFieldMenu";
import PivotGrip from "./PivotGrip";
import {
  FIELDS_BOX,
  NO_FIELDS_TEXT,
  PIVOT_AREAS,
  toDropKey,
} from "./pivot-areas";
import usePivotMoves, { type PivotMoves } from "./use-pivot-moves";

const LIST_KEY = toDropKey({ area: null, field: "" });

function UnusedField({
  column: { field, headerName },
  moves,
}: {
  column: ColumnState;
  moves: PivotMoves;
}) {
  const entry = { area: null, field };
  const key = toDropKey(entry);
  const isDragged = moves.drag.draggedKey === key;
  return (
    <li className={`flex items-center gap-1 ${isDragged ? "opacity-50" : ""}`}>
      <PivotGrip drag={moves.drag} dropKey={key} />
      <span className="min-w-0 flex-1 truncate">{headerName}</span>
      <PivotFieldMenu entry={entry} title={headerName} moves={moves} />
    </li>
  );
}

/** The fields that the pivot does not use yet, with a search. */
function UnusedFields({
  fields,
  moves,
}: {
  fields: ReadonlyMap<string, ColumnState>;
  moves: PivotMoves;
}) {
  const labels = useLabels();
  const titleId = useId();
  const [search, setSearch] = useState("");
  const model = useTableValue((table) => table.api.getPivotModel());

  const usedFields = new Set<string>();
  for (const area of PIVOT_AREAS) {
    for (const { field } of model[area]) usedFields.add(field);
  }
  const text = search.trim().toLowerCase();
  const found = [...fields.values()].filter(
    ({ field, headerName }) =>
      !usedFields.has(field) && headerName.toLowerCase().includes(text),
  );
  const isTarget = moves.drag.place?.key === LIST_KEY;
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-1">
      <h3
        id={titleId}
        className="text-xs font-(weight:--label-weight) text-muted"
      >
        {labels.pivotFields}
      </h3>
      <div {...{ [PANEL_FOCUS_ATTRIBUTE]: "" }}>
        <SearchField
          id={moves.searchId}
          label={labels.searchFields}
          value={search}
          onChange={setSearch}
          onClear={() => setSearch("")}
        />
      </div>
      <div
        {...{ [DROP_KEY_ATTRIBUTE]: LIST_KEY }}
        className={`min-h-8 ${FIELDS_BOX} ${isTarget ? "border-accent" : "border-transparent"}`}
      >
        {found.length === 0 && text !== "" ? (
          <p className={NO_FIELDS_TEXT}>{labels.noMatchingFields}</p>
        ) : null}
        <ul>
          {found.map((column) => (
            <UnusedField key={column.field} column={column} moves={moves} />
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The panel that turns the pivot table on, and says which fields make it. */
export default function PivotPanel() {
  const { api } = useTable();
  const labels = useLabels();
  const isActive = useTableValue((table) => table.api.isPivotActive());
  const columns = useTableValue((table) => table.api.getPivotFields());
  const fields = useMemo(
    () => new Map(columns.map((column) => [column.field, column])),
    [columns],
  );
  const moves = usePivotMoves(fields);
  const titles = {
    rows: labels.pivotRows,
    columns: labels.pivotColumns,
    values: labels.pivotValues,
  };
  return (
    <div className="flex flex-col gap-4">
      <FormControlLabel
        className="min-h-8"
        control={
          <Switch
            checked={isActive}
            onChange={(_event, checked) => api.setPivotActive(checked)}
          />
        }
        label={labels.usePivot}
      />
      <UnusedFields fields={fields} moves={moves} />
      {PIVOT_AREAS.map((area) => (
        <PivotAreaSection
          key={area}
          area={area}
          title={titles[area]}
          fields={fields}
          moves={moves}
        />
      ))}
    </div>
  );
}
