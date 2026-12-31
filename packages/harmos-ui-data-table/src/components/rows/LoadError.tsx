import Button from "@romardoinog/harmos-ui/Button";

import { useTable } from "../../core/table-context";
import { ROOT_ROW_ID } from "../../features/rows/types";
import { useSlots } from "../shell/shell-context";
import useLabels from "../shell/use-labels";
import useTableProps from "../shell/use-table-props";
import retryRows from "./retry-rows";
import TableMessage from "./TableMessage";

interface LoadErrorProps {
  hasRows: boolean;
  hidePicture: boolean;
}

/** Says that the rows did not load. Under rows that loaded before, it is one line. */
export default function LoadError({ hasRows, hidePicture }: LoadErrorProps) {
  const table = useTable();
  const slot = useSlots();
  const { loadError, retry } = useLabels();
  const { height } = useTableProps();
  const text = <p className="text-stop">{loadError}</p>;
  const button = (
    <Button
      variant="outlined"
      size="small"
      onClick={() => {
        // The button goes away, and its focus would go to the page.
        table.store.setState({ hasFocus: true });
        retryRows(table, ROOT_ROW_ID);
      }}
    >
      {retry}
    </Button>
  );
  if (!hasRows) {
    return (
      <div role="alert" className={`${slot.empty} *:pointer-events-auto`}>
        <TableMessage text={text} hidePicture={hidePicture}>
          {button}
        </TableMessage>
      </div>
    );
  }
  // With a `height`, the line covers the last rows. In a place of its own, it would make the
  // scroll area smaller, and `lazyLoading` would take that for a scroll and ask again and again.
  // Without one, it stays in view while the page scrolls along the rows.
  const place = height == null ? "sticky" : "absolute inset-x-0";
  return (
    <div
      role="alert"
      className={`${place} bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-line bg-card px-(--edge-padding) py-2 text-sm`}
    >
      {text}
      {button}
    </div>
  );
}
