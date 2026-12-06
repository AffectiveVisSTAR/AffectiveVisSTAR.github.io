"use client";

import { useEffect, useState } from "react";
import { filterPapers, findPaperMetadata, loadPaperMetadata, loadPapers, nextSort, sortPapers } from "@/lib/data";
import type { Paper, PaperMetadata, SortState } from "@/lib/types";
import CollapsedPanel from "./CollapsedPanel";
import GroupPanel from "./GroupPanel";
import DraggablePanel from "./DraggablePanel";
import useCollapsedPanels from "./useCollapsedPanels";
import usePanelOrder from "./usePanelOrder";
import useColumnOrder from "./useColumnOrder";
import PaperColumn from "./PaperColumn";
import PaperDetailPanel from "./PaperDetailPanel";

// The whole Corpus table. Loads the data and places the panels side by side
// in one scroll container, so all panels scroll together.
export default function CorpusTable() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [metadata, setMetadata] = useState<PaperMetadata[]>([]);
  const [selectedPaper, setSelectedPaper] = useState<Paper | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [hoveredColumnId, setHoveredColumnId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortState>(null);
  const [query, setQuery] = useState("");
  // Subgroups whose columns are sorted by number of papers, keyed "panelId/groupId".
  const [sortedGroups, setSortedGroups] = useState<Set<string>>(new Set());
  const { collapsedPanels, togglePanel } = useCollapsedPanels();
  const panelOrder = usePanelOrder();
  // A dragged column order replaces "sorted by number of papers" for that subgroup.
  const columnOrder = useColumnOrder((key) => setSortedGroups((current) => {
    const next = new Set(current);
    next.delete(key);
    return next;
  }));

  useEffect(() => {
    Promise.all([loadPapers(), loadPaperMetadata()])
      .then(([paperRows, metadataRows]) => {
        setPapers(paperRows);
        setMetadata(metadataRows);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="p-4 text-sm text-neutral-600">Loading...</p>;
  }

  if (error) {
    return <p className="p-4 text-sm text-red-700">{error}</p>;
  }

  function toggleGroupSort(key: string) {
    setSortedGroups((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleCategory(column: string) {
    setSelectedCategories((current) => {
      const next = new Set(current);
      if (next.has(column)) next.delete(column);
      else next.add(column);
      return next;
    });
    setSort(null);
  }

  function clickCategory(column: string) {
    const shouldDeselect = sort?.key === column && sort.direction === "desc";
    setSelectedCategories((current) => {
      if (!shouldDeselect) return new Set([column]);
      const next = new Set(current);
      next.delete(column);
      return next;
    });
    setSort(nextSort(sort, column));
  }

  // Every panel gets the same filtered and sorted list, so the rows stay lined up.
  const sortedPapers = sortPapers(filterPapers(papers, query), sort);
  const selectedColumns = Array.from(selectedCategories);
  const matchesSelectedCategories = (paper: Paper) =>
    selectedColumns.some((category) => paper[category] === "X");
  const visiblePapers = selectedCategories.size === 0 || sort !== null
    ? sortedPapers
    : [
        ...sortedPapers.filter(matchesSelectedCategories),
        ...sortedPapers.filter((paper) => !matchesSelectedCategories(paper)),
      ];
  const selectedRowId = selectedPaper && selectedPaper.AuthorYear + selectedPaper["Paper Nickname"];

  return (
    <div className="flex size-full">
      <div className="min-w-0 flex-1 overflow-auto bg-neutral-100">
        <div className="flex w-max items-start gap-3 p-3">
          <PaperColumn
            papers={visiblePapers}
            hoveredRowId={hoveredRowId}
            onHoverRow={setHoveredRowId}
            selectedRowId={selectedRowId}
            onSelectPaper={setSelectedPaper}
            sort={sort}
            onSort={(key) => setSort(nextSort(sort, key))}
            query={query}
            onQueryChange={setQuery}
          />
          {panelOrder.orderedGroups.map((superGroup) => (
            <DraggablePanel key={superGroup.id} id={superGroup.id} panelOrder={panelOrder}>
              {collapsedPanels.has(superGroup.id) ? (
                <CollapsedPanel
                  label={superGroup.label}
                  color={superGroup.color}
                  onExpand={() => togglePanel(superGroup.id)}
                />
              ) : (
                <GroupPanel
                  superGroup={superGroup}
                  papers={visiblePapers}
                  hoveredRowId={hoveredRowId}
                  onHoverRow={setHoveredRowId}
                  hoveredColumnId={hoveredColumnId}
                  onHoverColumn={setHoveredColumnId}
                  selectedRowId={selectedRowId}
                  onSelectPaper={setSelectedPaper}
                  selectedCategories={selectedCategories}
                  onClickCategory={clickCategory}
                  onToggleCategory={toggleCategory}
                  sort={sort}
                  onCollapse={() => togglePanel(superGroup.id)}
                  sortedGroups={sortedGroups}
                  onToggleGroupSort={toggleGroupSort}
                  columnOrder={columnOrder}
                />
              )}
            </DraggablePanel>
          ))}
        </div>
      </div>
      {selectedPaper && (
        <PaperDetailPanel
          authorYear={selectedPaper.AuthorYear}
          metadata={findPaperMetadata(selectedPaper, metadata)}
          onClose={() => setSelectedPaper(null)}
        />
      )}
    </div>
  );
}
