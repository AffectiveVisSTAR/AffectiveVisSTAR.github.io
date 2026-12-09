import { useMemo, useState, type MouseEvent as ReactMouseEvent } from "react";
import { COLUMN_DESCRIPTIONS, columnLabel } from "@/lib/columns";
import { countMarked, isFaded, isMarked, isOrderedByCount, sortColumnsByCount } from "@/lib/data";
import type { Paper, SortState, SuperGroup } from "@/lib/types";
import Cell from "./Cell";
import DraggableColumnHeader from "./DraggableColumnHeader";
import ColumnDescriptionTooltip from "./ColumnDescriptionTooltip";
import {
  COLUMN_WIDTH,
  GROUP_GAP,
  LABEL_HEIGHT,
  ROW_HEIGHT,
  groupWidth,
  groupWidthWithIcon,
  tint,
} from "./layout";
import PanelTitleBar from "./PanelTitleBar";
import SubgroupHeader, { subgroupKey } from "./SubgroupHeader";
import type { ColumnOrder } from "./useColumnOrder";

type GroupPanelProps = {
  superGroup: SuperGroup;
  papers: Paper[];
  hoveredColumnId: string | null;
  onHoverColumn: (columnId: string | null) => void;
  hoveredRowId: string | null;
  onHoverRow: (rowId: string | null) => void;
  selectedRowId: string | null;
  onSelectPaper: (paper: Paper) => void;
  selectedCategories: Set<string>;
  onClickCategory: (column: string) => void;
  onToggleCategory: (column: string) => void;
  sort: SortState;
  onCollapse: () => void;
  sortedGroups: Set<string>;
  onToggleGroupSort: (key: string) => void;
  columnOrder: ColumnOrder;
};

// One colored panel: a header with panel name, subgroups and rotated column names,
// and below it one row of squares per paper.
// Clicking a column name sorts by that category. Shift-clicking selects more categories: papers marked in
// the most of them come first, and on a tie the category clicked first wins.
// Clicking a subgroup name sorts its columns by number of papers, most papers first.
// Clicking a row opens that paper in the side panel.
// Dragging a column name moves the column within its subgroup.
export default function GroupPanel({
  superGroup,
  papers,
  hoveredRowId,
  onHoverRow,
  hoveredColumnId,
  onHoverColumn,
  selectedRowId,
  onSelectPaper,
  selectedCategories,
  onClickCategory,
  onToggleCategory,
  sort,
  onCollapse,
  sortedGroups,
  onToggleGroupSort,
  columnOrder,
}: GroupPanelProps) {
  const { label, color, groups: defaultGroups } = superGroup;
  // Columns in the order the user dragged them (or the default order).
  const columnOrders = columnOrder.orders;
  const originalGroups = useMemo(() => defaultGroups.map((group) => ({
    ...group,
    columns: columnOrders.get(subgroupKey(superGroup.id, group.id)) ?? group.columns,
  })), [defaultGroups, columnOrders, superGroup.id]);
  // Keep column totals cached while the hovered row changes.
  const articleCounts = useMemo(() => new Map(
    defaultGroups.flatMap((group) => group.columns.map((column) => [column, countMarked(papers, column)] as const)),
  ), [defaultGroups, papers]);
  // Sorted subgroups show their columns from most to fewest papers; ties keep the original order.
  const groups = useMemo(() => originalGroups.map((group) => (
    sortedGroups.has(subgroupKey(superGroup.id, group.id))
      ? { ...group, columns: sortColumnsByCount(group.columns, articleCounts) }
      : group
  )), [originalGroups, sortedGroups, superGroup.id, articleCounts]);
  // A subgroup shows the sort icon when sorting changes its order, or while it is sorted.
  const showsSortIcon = (index: number) =>
    sortedGroups.has(subgroupKey(superGroup.id, originalGroups[index].id))
    || !isOrderedByCount(originalGroups[index].columns, articleCounts);
  // Used in every band (subgroup name, column names and rows) so they stay aligned.
  const widths = groups.map((group, index) => (
    showsSortIcon(index) ? groupWidthWithIcon(group, groupWidth(group)) : groupWidth(group)
  ));
  const [tooltip, setTooltip] = useState<{ description: string; x: number; y: number } | null>(null);

  function handleTooltipPointer(event: ReactMouseEvent<HTMLElement>, description: string | undefined) {
    if (!description) return;
    setTooltip({ description, x: event.clientX, y: event.clientY });
  }

  return (
    <>
    <section className="shrink-0 rounded-md border border-neutral-300 bg-white">
      <header className="sticky top-0 z-10 rounded-t-md bg-white">
        <PanelTitleBar label={label} color={color} onCollapse={onCollapse} />

        <div className="flex px-1" style={{ gap: GROUP_GAP, backgroundColor: tint(color, "66") }}>
          {groups.map((group, index) => (
            <SubgroupHeader
              key={group.id}
              label={group.label}
              width={widths[index]}
              sortable={!isOrderedByCount(originalGroups[index].columns, articleCounts)}
              sorted={sortedGroups.has(subgroupKey(superGroup.id, group.id))}
              onToggleSort={() => onToggleGroupSort(subgroupKey(superGroup.id, group.id))}
              hoverBleed={GROUP_GAP / 2}
            />
          ))}
        </div>

        <div
          className="flex border-b border-neutral-200 px-1"
          style={{ gap: GROUP_GAP, height: LABEL_HEIGHT }}
        >
          {groups.map((group, index) => (
            <div key={group.id} className="flex justify-center" style={{ width: widths[index] }}>
              {group.columns.map((column) => {
                const articleCount = articleCounts.get(column)!;
                const description = group.id === "emotion-linked-to" ? COLUMN_DESCRIPTIONS[column] : undefined;

                return (
                  <DraggableColumnHeader
                    key={column}
                    groupKey={subgroupKey(superGroup.id, group.id)}
                    column={column}
                    shownColumns={group.columns}
                    columnOrder={columnOrder}
                  >
                  <button
                    type="button"
                    onClick={(event) => {
                      if (event.shiftKey) {
                        onToggleCategory(column);
                      } else {
                        onClickCategory(column);
                      }
                    }}
                    className={`group relative flex h-full shrink-0 cursor-pointer items-end justify-center py-1 hover:z-20 ${
                      selectedCategories.has(column) || sort?.key === column ? "bg-neutral-200" : ""
                    }`}
                    style={{ width: COLUMN_WIDTH }}
                    aria-pressed={selectedCategories.has(column)}
                    onMouseEnter={(event) => handleTooltipPointer(event, description)}
                    // onMouseMove={(event) => handleTooltipPointer(event, description)}
                    onMouseLeave={() => {
                      if (description) setTooltip(null);
                    }}
                  >
                    {sort?.key === column && (
                      <span className="absolute top-1 text-sm font-bold text-black">
                        {/* ▼ = marked papers at the top, ▲ = marked papers at the bottom */}
                        {sort.direction === "asc" ? "▼" : "▲"}
                      </span>
                    )}
                    <span
                      style={{ fontWeight: hoveredColumnId === JSON.stringify([superGroup.id, column]) ? 700 : undefined }}
                      title={`${articleCount} articles`}
                      aria-label={`${column}: ${articleCount} articles`}
                      className="absolute inset-x-0 bottom-1 text-center text-[9px] font-medium tabular-nums text-neutral-600"
                    >
                      {articleCount}
                    </span>
                    <span
                      title={description ? undefined : column}
                      className="absolute bottom-5 overflow-hidden text-ellipsis whitespace-nowrap text-[11px] text-neutral-800 [writing-mode:vertical-rl] rotate-180"
                      style={{
                        maxHeight: LABEL_HEIGHT - 44,
                        opacity: hoveredColumnId !== null && hoveredColumnId !== JSON.stringify([superGroup.id, column]) ? 0.6 : 1,
                        fontWeight: hoveredColumnId === JSON.stringify([superGroup.id, column]) ? 700 : undefined,
                      }}
                    >
                      {columnLabel(column)}
                    </span>
                  </button>
                  </DraggableColumnHeader>
                );
              })}
            </div>
          ))}
        </div>
      </header>

      <div className="px-1">
        {papers.map((paper) => (
          <div
            key={paper.AuthorYear + paper["Paper Nickname"]}
            className={`flex cursor-pointer ${isFaded(paper, sort, selectedCategories) ? "opacity-40" : ""} ${
              selectedRowId === paper.AuthorYear + paper["Paper Nickname"] ? "bg-neutral-200" : ""
            }`}
            onClick={() => onSelectPaper(paper)}
            onMouseEnter={() => onHoverRow(paper.AuthorYear + paper["Paper Nickname"])}
            onMouseLeave={() => onHoverRow(null)}
            style={{
              gap: GROUP_GAP,
              height: ROW_HEIGHT,
            }}
          >
            {groups.map((group, index) => (
              <div key={group.id} className="flex justify-center" style={{ width: widths[index] }}>
                {group.columns.map((column) => (
                  <Cell
                    key={column}
                    marked={isMarked(paper, column)}
                    color={group.color}
                    dimmed={(hoveredRowId !== null || hoveredColumnId !== null)
                      && hoveredRowId !== paper.AuthorYear + paper["Paper Nickname"]
                      && hoveredColumnId !== JSON.stringify([superGroup.id, column])}
                    onMouseEnter={() => onHoverColumn(JSON.stringify([superGroup.id, column]))}
                    onMouseLeave={() => onHoverColumn(null)}
                  />
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
    {tooltip && <ColumnDescriptionTooltip {...tooltip} />}
    </>
  );
}
