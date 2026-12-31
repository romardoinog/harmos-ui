import { useId } from "react";

import { useTableValue } from "../../../core/table-context";
import { type ColumnState } from "../../../types/column";
import useLabels from "../../shell/use-labels";
import { DROP_KEY_ATTRIBUTE } from "../use-drag-move";
import PivotEntry from "./PivotEntry";
import {
  FIELDS_BOX,
  NO_FIELDS_TEXT,
  type PivotArea,
  toDropKey,
} from "./pivot-areas";
import { type PivotMoves } from "./use-pivot-moves";

interface PivotAreaSectionProps {
  area: PivotArea;
  title: string;
  /** The fields that a person can use, by name. */
  fields: ReadonlyMap<string, ColumnState>;
  moves: PivotMoves;
}

/** The fields of one area of the pivot, in their order. */
export default function PivotAreaSection({
  area,
  title,
  fields,
  moves,
}: PivotAreaSectionProps) {
  const { emptyPivotArea } = useLabels();
  const titleId = useId();
  const model = useTableValue((table) => table.api.getPivotModel());
  const areaKey = toDropKey({ area, field: "" });
  const entries = model[area];
  const isTarget = moves.drag.place?.key === areaKey;
  return (
    <section aria-labelledby={titleId}>
      <h3
        id={titleId}
        className="pb-1 text-xs font-(weight:--label-weight) text-muted"
      >
        {title}
      </h3>
      <div
        {...{ [DROP_KEY_ATTRIBUTE]: areaKey }}
        className={`${FIELDS_BOX} ${isTarget ? "border-accent" : "border-line"}`}
      >
        {entries.length === 0 ? (
          <p className={NO_FIELDS_TEXT}>{emptyPivotArea}</p>
        ) : (
          <ul>
            {entries.map(({ field }, index) => (
              <PivotEntry
                key={field}
                model={model}
                area={area}
                index={index}
                field={field}
                column={fields.get(field) ?? null}
                moves={moves}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
