import CircularProgress from "@romardoinog/harmos-ui/CircularProgress";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { getDraft } from "../../features/editing/utils/draft-state";
import { type CellCoordinates } from "../../features/selection/types";
import { type CellParams } from "../../types/column";
import useLabels from "../shell/use-labels";
import { type EditorKind } from "./get-editor-kind";

/** Editors with a button or an icon at the end, which the circle must not cover. */
const KINDS_WITH_BUTTON: ReadonlySet<EditorKind> = new Set([
  "date",
  "option",
  "options",
]);

/**
 * Whether a cell shows the circle of its save. In row mode only one does: the cell with the focus,
 * else the first editor.
 */
function marksSave(table: Table, { id, field }: CellCoordinates): boolean {
  const { store, selectors } = table;
  if (store.getProps().editMode !== "row") return true;
  const { focused } = store.getState();
  if (focused?.kind === "cell" && focused.id === id) {
    if (getDraft(table, id, focused.field) != null) {
      return focused.field === field;
    }
  }
  const { visibleFields } = selectors.columns();
  const first = visibleFields.find((item) => getDraft(table, id, item) != null);
  return first === field;
}

/** The turning circle while the column checks a value, or while the table saves it. */
export default function WaitingMark({
  params,
  kind,
  isChecking,
  isSaving,
  isCard,
}: {
  params: CellParams;
  kind: EditorKind;
  isChecking: boolean;
  isSaving: boolean;
  isCard: boolean;
}) {
  const { checkingValue, savingValue } = useLabels();
  const isMarked = useTableValue((table) => marksSave(table, params));
  if (!isChecking && !(isSaving && isMarked)) return null;

  // On a card, a check box stands at the end in every column.
  const isAtEnd =
    params.colDef.align === "end" || (isCard && kind === "checkbox");
  let place = "end-2";
  if (KINDS_WITH_BUTTON.has(kind)) place = "end-10";
  else if (isAtEnd) place = "start-2";
  return (
    <CircularProgress
      aria-label={isChecking ? checkingValue : savingValue}
      size={16}
      // A fast answer shows no circle, so nothing flashes at each key.
      className={`pointer-events-none absolute top-1/2 -translate-y-1/2 transition-opacity delay-200 starting:opacity-0 ${place}`}
    />
  );
}
