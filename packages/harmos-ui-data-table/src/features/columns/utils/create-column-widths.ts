import { type Table } from "../../../core/table";
import { type ColumnsApi } from "../types";
import autosizeColumns from "./autosize-columns";
import { clampWidth } from "./share-width";

/** The methods about widths, and the reaction to a drag of the edge of a column. */
interface ColumnWidths
  extends Pick<ColumnsApi, "setColumnWidth" | "autosizeColumns"> {
  /** Takes the width while a person drags. `setColumnWidth` ends the drag. */
  resize: (change: { field: string; width: number }) => void;
}

/** Creates what changes the width of a column. */
export default function createColumnWidths(table: Table): ColumnWidths {
  const { getState, getProps, setState, batch } = table.store;
  /** The width of each dragged column before the drag. */
  const startWidths = new Map<string, number>();

  function storeWidth(field: string, width: number) {
    const columnWidths = new Map(getState().columnWidths);
    columnWidths.set(field, width);
    setState({ columnWidths });
  }

  return {
    setColumnWidth(field, width) {
      const column = table.api.getColumn(field);
      if (column == null) return;
      const next = clampWidth(width, column.minWidth, column.maxWidth);
      const last = startWidths.get(field) ?? column.computedWidth;
      startWidths.delete(field);
      batch(() => {
        // Also without a change: the column then keeps the width and leaves the free space.
        if (getState().columnWidths.get(field) !== next) {
          storeWidth(field, next);
        }
        if (next === last) return;
        const change = { field, width: next };
        getProps().onColumnWidthChange?.(change);
        table.events.publish("columnWidthChange", change);
      });
    },
    // `async` turns an error of a measurement into a rejection.
    async autosizeColumns(options = {}) {
      autosizeColumns(table, options);
    },
    resize({ field, width }) {
      const column = table.api.getColumn(field);
      if (column == null) return;
      if (!startWidths.has(field)) startWidths.set(field, column.computedWidth);
      const next = clampWidth(width, column.minWidth, column.maxWidth);
      batch(() => {
        storeWidth(field, next);
        getProps().onColumnResize?.({ field, width: next });
      });
    },
  };
}
