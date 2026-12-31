import { type CellParams } from "../../types/column";

/** What `EditCell` gives to the editor of each column type. */
export interface EditorProps {
  params: CellParams;
  /** The draft. `params.value` is the saved value. */
  value: unknown;
  /** The name of the editor for a screen reader. */
  label: string;
  hasError: boolean;
  /** Says what is wrong. `EditCell` shows it. Null without a text. */
  message: string | null;
  /** The id of that text for `aria-describedby`. Undefined without a text. */
  messageId: string | undefined;
  /** Whether the save runs, which takes no new value any more. */
  isSaving: boolean;
  isCard: boolean;
  /** Whether the editor covers the cells around it. */
  isFloating: boolean;
}
