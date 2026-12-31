import { type Table } from "../../../core/table";
import { type RowId, type RowNode } from "../../rows/types";

/** Reads and changes which groups are open. */
export interface Expansion {
  isExpanded: (node: RowNode) => boolean;
  setExpanded: (id: RowId, isExpanded: boolean) => void;
  setAllExpanded: (isExpanded: boolean) => void;
}

/** Connects the open groups with the props that set how they start. */
export default function createExpansion(table: Table): Expansion {
  const { getState, getProps, setState, batch } = table.store;

  function canExpand(node: RowNode) {
    if (node.type !== "group") return false;
    if (!table.api.isPivotActive()) return true;
    // The last field of a pivot makes the rows, so there is nothing to open under them.
    return node.depth < table.api.getRowGroupingModel().length - 1;
  }

  function isExpanded(node: RowNode) {
    if (!canExpand(node)) return false;
    const chosen = getState().expansion.get(node.id) ?? null;
    if (chosen != null) return chosen;
    const { isGroupExpandedByDefault, defaultGroupingExpansionDepth = 0 } =
      getProps();
    if (isGroupExpandedByDefault != null) return isGroupExpandedByDefault(node);
    return (
      defaultGroupingExpansionDepth === -1 ||
      node.depth < defaultGroupingExpansionDepth
    );
  }

  function change(nodes: Iterable<RowNode>, isOpen: boolean) {
    const changed: Array<RowNode> = [];
    for (const node of nodes) {
      if (node.parentId == null || !canExpand(node)) continue;
      if (isExpanded(node) !== isOpen) changed.push(node);
    }
    if (changed.length === 0) return;
    const expansion = new Map(getState().expansion);
    for (const node of changed) expansion.set(node.id, isOpen);
    batch(() => {
      setState({ expansion });
      for (const node of changed) {
        table.events.publish("rowExpansionChange", {
          node,
          isExpanded: isOpen,
        });
      }
    });
  }

  return {
    isExpanded,
    setExpanded(id, isOpen) {
      const node = table.selectors.rowTree().nodes.get(id);
      if (node != null) change([node], isOpen);
    },
    setAllExpanded(isOpen) {
      change(table.selectors.rowTree().nodes.values(), isOpen);
    },
  };
}
