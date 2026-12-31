import { useEffect, useLayoutEffect, useState } from "react";

import createTable from "../../core/create-table";
import { type Table } from "../../core/table";
import { setTableGone } from "../../core/utils/restore-state";
import { type DataTableProps } from "../../types/props";

/**
 * Creates the table of one mounted `DataTable`, and gives it the props of each render before the
 * browser paints. The timers and the observers run only while the elements are in the page.
 *
 * The parts of the table know a row only as an `object`, so the type of the row ends here. That is
 * safe: a callback of the app receives no other rows than the ones that the app gave.
 */
export default function useTableController<Row extends object>(
  props: DataTableProps<Row>,
): Table;
export default function useTableController(props: DataTableProps): Table {
  const [{ table, updateProps, start }] = useState(() => createTable(props));
  const { apiRef } = props;

  useLayoutEffect(() => updateProps(props), [props, updateProps]);

  // Before `start`, because the callbacks that it runs can already use the ref.
  useLayoutEffect(() => {
    if (apiRef == null) return undefined;
    apiRef.current = table.api;
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, table]);

  // The refs of the elements are set before this effect of the root.
  useLayoutEffect(start, [start]);

  // A layout effect also ends while React hides the table for a wait. This effect ends only when
  // the table leaves the page or a hidden `Activity` holds it, and starts again when it is back.
  useEffect(() => {
    setTableGone(table, false);
    return () => setTableGone(table, true);
  }, [table]);
  return table;
}
