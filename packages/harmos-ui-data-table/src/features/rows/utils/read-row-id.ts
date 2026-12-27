import { type DataTableProps } from "../../../types/props";
import { type RowId } from "../types";

/** Reads the id of a row, or of a part of a row. It throws if there is none. */
export default function readRowId(props: DataTableProps, row: object): RowId {
  const id: unknown =
    props.getRowId != null ? props.getRowId(row) : Reflect.get(row, "id");
  if (typeof id === "string" || typeof id === "number") return id;
  throw new Error(
    "Each row needs an id that is a string or a number, in `row.id` or from `getRowId`.",
  );
}
