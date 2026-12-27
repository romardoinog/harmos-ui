import { type ReactNode } from "react";

import { useTable, useTableValue } from "../../core/table-context";
import { hasFormulaRows } from "../../features/formulas/utils/select-formula-rows";
import { selectFormulaView } from "../../features/formulas/utils/select-formula-view";
import { type CellCoordinates } from "../../features/selection/types";
import getFormulaTargets from "./get-formula-targets";

/** The signs of a formula, and the texts, whose content is no sign. */
const SIGNS = /("(?:[^"]|"")*"?)|([=+\-*/^&<>(),:]+)/g;

/** Writes the part of a formula between two references, with quiet signs. */
function printPart(text: string, start: number): Array<ReactNode> {
  const parts: Array<ReactNode> = [];
  let index = 0;
  for (const match of text.matchAll(SIGNS)) {
    const [part, , sign] = match;
    if (sign === undefined) continue;
    parts.push(text.slice(index, match.index));
    parts.push(
      <span key={start + match.index} className="text-muted">
        {part}
      </span>,
    );
    index = match.index + part.length;
  }
  parts.push(text.slice(index));
  return parts;
}

/** The text behind the transparent field. It has the colours, and its height sizes the field. */
export default function ColoredText({
  text,
  cell,
}: {
  text: string;
  cell: CellCoordinates | null;
}) {
  const table = useTable();
  // A sort or a hidden column changes what a reference names.
  useTableValue((source) =>
    hasFormulaRows(source) ? selectFormulaView(source) : null,
  );
  const parts: Array<ReactNode> = [];
  let index = 0;
  for (const target of getFormulaTargets(table, text, cell)) {
    const { start, end, colorClass } = target;
    parts.push(...printPart(text.slice(index, start), index));
    parts.push(
      <span key={start} className={`text-(--reference-color) ${colorClass}`}>
        {text.slice(start, end)}
      </span>,
    );
    index = end;
  }
  const rest = text.slice(index);
  if (text.startsWith("=")) parts.push(...printPart(rest, index));
  else parts.push(rest);
  // An empty text or a line break at the end needs one more sign to have a height.
  return <>{[...parts, "\u200b"]}</>;
}
