import { useState } from "react";
import type { DropSide } from "./usePanelOrder";

// Order of the columns inside each subgroup, changed by dragging a column name.
// A column can only be moved within its own subgroup. Resets on page reload.
// `onReorder` is called with the subgroup's key ("panelId/groupId") after a move,
// so the table can turn off "sorted by number of papers" for that subgroup:
// the order the user dragged becomes the subgroup's new order.
export default function useColumnOrder(onReorder: (groupKey: string) => void) {
  // Only subgroups the user has rearranged are in the map.
  const [orders, setOrders] = useState<Map<string, string[]>>(() => new Map());
  const [dragged, setDragged] = useState<{ groupKey: string; column: string } | null>(null);
  const [dropTarget, setDropTarget] = useState<{ column: string; side: DropSide } | null>(null);

  function startDrag(groupKey: string, column: string) {
    setDragged({ groupKey, column });
  }

  // True when a column of this subgroup is being dragged, so it can be dropped here.
  function accepts(groupKey: string): boolean {
    return dragged?.groupKey === groupKey;
  }

  function dragOver(column: string, side: DropSide) {
    // Back over the dragged column itself: no target, so dropping there changes nothing.
    if (column === dragged?.column) {
      if (dropTarget !== null) setDropTarget(null);
      return;
    }
    if (dropTarget?.column !== column || dropTarget.side !== side) setDropTarget({ column, side });
  }

  // `shownColumns` is the order on screen (it may be sorted by number of papers).
  function drop(shownColumns: string[]) {
    if (dragged && dropTarget && dragged.column !== dropTarget.column) {
      const next = shownColumns.filter((column) => column !== dragged.column);
      const targetIndex = next.indexOf(dropTarget.column);
      next.splice(dropTarget.side === "before" ? targetIndex : targetIndex + 1, 0, dragged.column);
      setOrders((previous) => new Map(previous).set(dragged.groupKey, next));
      onReorder(dragged.groupKey);
    }
    endDrag();
  }

  function endDrag() {
    setDragged(null);
    setDropTarget(null);
  }

  return { orders, dragged, dropTarget, accepts, startDrag, dragOver, drop, endDrag };
}

export type ColumnOrder = ReturnType<typeof useColumnOrder>;
