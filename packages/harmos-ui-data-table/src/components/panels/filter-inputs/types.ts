import { type ColumnState } from "../../../types/column";

/** The props of the field for one kind of value. */
export interface ValueInputProps {
  column: ColumnState;
  value: unknown;
  /** Receives null for an empty field. */
  onChange: (value: unknown) => void;
  /** The name for a screen reader. */
  label: string;
  /** Shown in the empty field. A header filter has none, because its title stands above it. */
  placeholder: string;
  disabled: boolean;
  /** A header filter has room for one line. */
  isHeaderFilter: boolean;
}
