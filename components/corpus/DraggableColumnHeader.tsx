import type { DragEvent, ReactNode } from "react";
import type { ColumnOrder } from "./useColumnOrder";

type DraggableColumnHeaderProps = {
  // Key of the subgroup the column belongs to ("panelId/groupId"): it can only be dropped there.
  groupKey: string;
  column: string;
  // The subgroup's columns in the order shown now.
  shownColumns: string[];
  columnOrder: ColumnOrder;
  children: ReactNode;
};

// Wraps one column name so it can be dragged to a new place within its own subgroup.
// A click without moving the mouse still reaches the column name as normal.
// Shared by the Corpus and Emotions pages.
export default function DraggableColumnHeader({
  groupKey,
  column,
  shownColumns,
  columnOrder,
  children,
}: DraggableColumnHeaderProps) {
  const { dragged, dropTarget, accepts, startDrag, dragOver, drop, endDrag } = columnOrder;

  function handleDragStart(event: DragEvent<HTMLDivElement>) {
    // Keep the panel (DraggablePanel) from treating this as a panel move.
    event.stopPropagation();
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", column);
    startDrag(groupKey, column);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    // Another subgroup's column (or a panel): not allowed here.
    if (!accepts(groupKey)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const rect = event.currentTarget.getBoundingClientRect();
    dragOver(column, event.clientX < rect.left + rect.width / 2 ? "before" : "after");
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    if (!accepts(groupKey)) return;
    event.preventDefault();
    event.stopPropagation();
    drop(shownColumns);
  }

  const isDragged = dragged?.groupKey === groupKey && dragged.column === column;
  const showLine = accepts(groupKey) && dropTarget?.column === column && !isDragged ? dropTarget.side : null;

  return (
    <div
      draggable
      className={`relative h-full shrink-0 cursor-grab active:cursor-grabbing ${isDragged ? "opacity-40" : ""}`}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onDragEnd={(event) => {
        event.stopPropagation();
        endDrag();
      }}
    >
      {children}
      {showLine && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 z-30 w-[3px] rounded-full bg-neutral-800 ${
            showLine === "before" ? "-left-[1.5px]" : "-right-[1.5px]"
          }`}
        />
      )}
    </div>
  );
}
