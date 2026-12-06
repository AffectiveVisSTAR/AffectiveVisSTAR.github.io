import { useMemo, useState, type MouseEvent as ReactMouseEvent } from "react";
import { COLUMN_DESCRIPTIONS, columnLabel } from "@/lib/columns";
import type { Paper, SuperGroup } from "@/lib/types";
import { countMarked, isOrderedByCount, sortColumnsByCount } from "@/lib/data";
import { groupKey, getEmotionPapers, type EmotionDisplayGroup } from "@/lib/emotion-layout";
import type { SelectedCell } from "./PaperPanel";
import ColumnDescriptionTooltip from "../corpus/ColumnDescriptionTooltip";

import {
  CELL_SIZE,
  COLUMN_WIDTH,
  GROUP_GAP,
  LABEL_HEIGHT,
  ROW_HEIGHT,
  groupWidth,
  groupWidthWithIcon,
  tint,
} from "../corpus/layout";
import PanelTitleBar from "../corpus/PanelTitleBar";
import SubgroupHeader, { subgroupKey } from "../corpus/SubgroupHeader";
import DraggableColumnHeader from "../corpus/DraggableColumnHeader";
import type { ColumnOrder } from "../corpus/useColumnOrder";

type GroupPanelProps = {
  superGroup: SuperGroup;
  groups: EmotionDisplayGroup[];
  papers: Paper[];
  hoveredColumnId: string | null;
  onHoverColumn: (columnId: string | null) => void;
  hoveredRowId: string | null;
  onHoverRow: (rowId: string | null) => void;
  selectedKey: string | null;
  onSelectCell: (cell: SelectedCell) => void;
  onCollapse: () => void;
  sortedGroups: Set<string>;
  onToggleGroupSort: (key: string) => void;
  columnOrder: ColumnOrder;
};

// Fixed colour strength based on the number of unique papers.
function getColorStrength(count: number): number {
  if (count <= 0) return 0;
  if (count <= 2) return 0.1;
  if (count <= 4) return 0.25;
  if (count <= 6) return 0.5;
  if (count <= 8) return 0.75;
  return 1;
}

// Calculate an opaque colour to keep scrolling smooth in Safari.
function heatmapColor(hex: string, count: number, dimmed: boolean): string {
  const strength = getColorStrength(count) * (dimmed ? 0.6 : 1);
  const brightness = count >= 11 ? 0.95 : 1;

  const channels = [1, 3, 5].map((offset) => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16);
    const darkenedChannel = channel * brightness;

    return Math.round(255 + (darkenedChannel - 255) * strength);
  });

  return `rgb(${channels.join(", ")})`;
}

// Corpus-style headers with numeric emotion counts shown as heatmap squares.
// Clicking a subgroup name sorts its columns by number of papers, most papers first.
// Dragging a column name moves the column within its subgroup.
export default function EmotionGroupPanel({
  superGroup,
  groups: rowGroups,
  papers,
  hoveredRowId,
  hoveredColumnId,
  onHoverRow,
  onHoverColumn,
  selectedKey,
  onSelectCell,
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
  const sourcePanel = superGroup.id === "sources";
  const groupGap = sourcePanel ? 8 : GROUP_GAP;
  const panelGroupWidth = (group: { columns: string[] }) =>
    sourcePanel ? group.columns.length * COLUMN_WIDTH : groupWidth(group);
  // Used in every band (subgroup name, column names and rows) so they stay aligned.
  const widths = groups.map((group, index) => (
    !sourcePanel && showsSortIcon(index)
      ? groupWidthWithIcon(group, panelGroupWidth(group))
      : panelGroupWidth(group)
  ));
  const [tooltip, setTooltip] = useState<{ description: string; x: number; y: number } | null>(null);

  function handleTooltipPointer(event: ReactMouseEvent<HTMLDivElement>, description: string | undefined) {
    if (!description) return;
    setTooltip({ description, x: event.clientX, y: event.clientY });
  }

  // Hovering changes the highlight, so reuse the existing article lists.
  const articlesByRow = useMemo(() => {
    const result = new Map<string, Map<string, Paper[]>>();
    for (const { category, rows } of rowGroups) {
      for (const row of rows) {
        const columns = new Map<string, Paper[]>();
        for (const group of groups) {
          for (const column of group.columns) {
            columns.set(column, getEmotionPapers(row, column, papers));
          }
        }
        result.set(groupKey(category, row.id), columns);
      }
    }
    return result;
  }, [rowGroups, groups, papers]);


  return (
    <>
    <section className="shrink-0 rounded-md border border-neutral-300 bg-white">
      <header className="sticky top-0 z-10 rounded-t-md bg-white">
        <PanelTitleBar label={label} color={color} onCollapse={onCollapse} />

        <div
          className="flex w-full justify-center px-1"
          style={{ backgroundColor: tint(color, "66") }}
        >
          <div className="flex w-fit" style={{ gap: groupGap }}>
            {groups.map((group, index) => (
              <SubgroupHeader
                key={group.id}
                label={group.label}
                width={widths[index]}
                sortable={!isOrderedByCount(originalGroups[index].columns, articleCounts)}
                sorted={sortedGroups.has(subgroupKey(superGroup.id, group.id))}
                onToggleSort={() => onToggleGroupSort(subgroupKey(superGroup.id, group.id))}
                hoverBleed={groupGap / 2}
              />
            ))}
          </div>
        </div>

        <div
          className={`flex w-fit mx-auto border-b border-neutral-200 px-1 ${sourcePanel ? "justify-center" : ""}`}
          style={{ gap: groupGap, height: LABEL_HEIGHT }}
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
                  <div
                    className="group relative flex h-full shrink-0 items-end justify-center py-1 hover:z-20"
                    style={{ width: COLUMN_WIDTH }}
                    onMouseEnter={(event) => handleTooltipPointer(event, description)}
                    // onMouseMove={(event) => handleTooltipPointer(event, description)}
                    onMouseLeave={() => {
                      if (description) setTooltip(null);
                    }}
                  >
                    <span
                      style={{ fontWeight: hoveredColumnId === groupKey(superGroup.id, column) ? 700 : undefined }}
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
                        maxHeight: LABEL_HEIGHT - 26,
                        opacity: hoveredColumnId !== null && hoveredColumnId !== groupKey(superGroup.id, column) ? 0.6 : 1,
                        fontWeight: hoveredColumnId === groupKey(superGroup.id, column) ? 700 : undefined,
                      }}
                    >
                      {columnLabel(column)}
                    </span>
                  </div>
                  </DraggableColumnHeader>
                );
              })}
            </div>
          ))}
        </div>
      </header>

      <table className="w-full border-separate border-spacing-0">
        <caption className="sr-only">{label}: counts by emotion</caption>
        {rowGroups.map(({ category, rows }) => (
          <tbody key={category}>
            {rows.map((row, index) => (
              <tr
                key={row.id}
                onMouseEnter={() => onHoverRow(groupKey(category, row.id))}
                onMouseLeave={() => onHoverRow(null)}
              >
                <td className={index === 0 ? "border-t border-slate-300 p-0" : "p-0"}>
                  <div className={`flex w-fit mx-auto px-1 ${sourcePanel ? "justify-center" : ""}`} style={{ gap: groupGap, height: ROW_HEIGHT }}>
                    {groups.map((group, index) => (
                      <div key={group.id} className="flex justify-center" style={{ width: widths[index] }}>
                        {group.columns.map((column) => {
                          const articles = articlesByRow.get(groupKey(category, row.id))!.get(column)!;
                          const count = articles.length;
                          const hasHover = hoveredRowId !== null || hoveredColumnId !== null;
                          const isActiveRow = hoveredRowId === groupKey(category, row.id);
                          const isActiveColumn = hoveredColumnId === groupKey(superGroup.id, column);
                          const dimmed = hasHover && !isActiveRow && !isActiveColumn;
                          const cellKey = JSON.stringify([category, row.id, column]);
                          const square = (
                            <span
                              className={cellKey === selectedKey ? "rounded-[2px] ring-2 ring-neutral-900 ring-offset-1" : "rounded-[2px]"}
                              style={{
                                width: CELL_SIZE,
                                height: CELL_SIZE,
                                backgroundColor: heatmapColor(color, count, dimmed),
                              }}
                            />
                          );
                          const label = `${category}, ${row.name}, ${column}: ${count}`;

                          // Only squares with papers open the side panel.
                          if (count === 0) {
                            return (
                              <div
                                key={column}
                                className="flex items-center justify-center"
                                style={{ width: COLUMN_WIDTH, height: ROW_HEIGHT }}
                                onMouseEnter={() => onHoverColumn(groupKey(superGroup.id, column))}
                                onMouseLeave={() => onHoverColumn(null)}
                                role="img"
                                aria-label={label}
                                title={`${count}:`}
                              >
                                {square}
                              </div>
                            );
                          }

                          return (
                            <button
                              key={column}
                              type="button"
                              className="flex cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-blue-600"
                              style={{ width: COLUMN_WIDTH, height: ROW_HEIGHT }}
                              onMouseEnter={() => onHoverColumn(groupKey(superGroup.id, column))}
                              onMouseLeave={() => onHoverColumn(null)}
                              aria-label={label}
                              aria-pressed={cellKey === selectedKey}
                              title={[`${count}:`, ...articles.map((article) => article.AuthorYear)].join("\n")}
                              onClick={() =>
                                onSelectCell({ key: cellKey, title: `${row.name} / ${column}`, papers: articles })
                              }
                            >
                              {square}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </section>
    {tooltip && <ColumnDescriptionTooltip {...tooltip} />}
    </>
  );
}
