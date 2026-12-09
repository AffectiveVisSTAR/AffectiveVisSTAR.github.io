import { FEATURE_COLUMNS, METADATA_COLUMNS } from "./columns";
import type { Paper, PaperMetadata, SortState } from "./types";

export const PAPERS_URL = "/classtable.json";
export const PAPER_METADATA_URL = "/classtable_metadata.json";

// Fetches the papers from public/classtable.json.
// Rows without AuthorYear (empty lines from the spreadsheet) are skipped.
export async function loadPapers(url: string = PAPERS_URL): Promise<Paper[]> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load ${url} (${response.status})`);
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error(`${url} does not contain a list of papers`);
  }

  const papers = data.filter(
    (row): row is Paper =>
      typeof row === "object" && row !== null && typeof row.AuthorYear === "string",
  );

  warnAboutMissingColumns(papers);
  return papers;
}

// Fetches title, journal, country, abstract, domain and DOI from public/classtable_metadata.json.
// Rows without AuthorYear are skipped.
export async function loadPaperMetadata(url: string = PAPER_METADATA_URL): Promise<PaperMetadata[]> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load ${url} (${response.status})`);
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error(`${url} does not contain a list of papers`);
  }

  return data.filter(
    (row): row is PaperMetadata =>
      typeof row === "object" && row !== null && typeof row.AuthorYear === "string",
  );
}

// Finds the metadata for one paper.
// Different papers can share AuthorYear (e.g. "Lan et al. 2021"), so the nickname picks between them.
export function findPaperMetadata(paper: Paper, metadata: PaperMetadata[]): PaperMetadata | undefined {
  const matches = metadata.filter((row) => row.AuthorYear === paper.AuthorYear);
  return matches.find((row) => row.Title.includes(paper["Paper Nickname"])) ?? matches[0];
}

// Warns in the console if columns.ts lists columns that are missing from the data,
// e.g. after columns were added or renamed in the spreadsheet.
function warnAboutMissingColumns(papers: Paper[]) {
  if (papers.length === 0) {
    return;
  }
  const missing = FEATURE_COLUMNS.filter((key) => !(key in papers[0]));
  if (missing.length > 0) {
    console.warn("These columns in columns.ts are missing from the data:", missing);
  }
}

// True if the paper is marked with X in the column.
export function isMarked(paper: Paper, key: string): boolean {
  return paper[key] === "X";
}

// True if the table is sorted by a classification column that the paper is not marked in,
// or if categories are Shift-selected and the paper is marked in none of them.
export function isFaded(paper: Paper, sort: SortState, selectedCategories?: Set<string>): boolean {
  if (sort === null) {
    return selectedCategories !== undefined
      && selectedCategories.size > 0
      && ![...selectedCategories].some((category) => isMarked(paper, category));
  }
  return (
    !METADATA_COLUMNS.some(({ key }) => key === sort.key) &&
    !isMarked(paper, sort.key)
  );
}

// Papers ordered by the Shift-selected categories (given in click order).
// Papers marked in more of the categories come first. On a tie, the category clicked
// earliest decides: with A, B, C selected the order is ABC, AB, AC, BC, A, B, C, the rest.
// The sort is stable, so papers that are still equal keep their original order.
export function sortBySelectedCategories(papers: Paper[], categories: string[]): Paper[] {
  if (categories.length === 0) {
    return papers;
  }
  const marks = new Map(papers.map((paper) => [paper, categories.map((category) => isMarked(paper, category))]));
  const matchCount = (paper: Paper) => marks.get(paper)!.filter(Boolean).length;

  return [...papers].sort((a, b) => {
    const byCount = matchCount(b) - matchCount(a);
    if (byCount !== 0) {
      return byCount;
    }
    const aMarks = marks.get(a)!;
    const bMarks = marks.get(b)!;
    const first = aMarks.findIndex((marked, index) => marked !== bMarks[index]);
    return first === -1 ? 0 : Number(bMarks[first]) - Number(aMarks[first]);
  });
}

// Number of papers marked in a column.
export function countMarked(papers: Paper[], key: string): number {
  return papers.filter((paper) => isMarked(paper, key)).length;
}

// Columns ordered from most to fewest papers. Ties keep their original order.
export function sortColumnsByCount(columns: string[], counts: Map<string, number>): string[] {
  return [...columns].sort((a, b) => counts.get(b)! - counts.get(a)!);
}

// True when the columns already go from most to fewest papers, so sorting would change nothing.
export function isOrderedByCount(columns: string[], counts: Map<string, number>): boolean {
  return columns.every((column, index) => index === 0 || counts.get(columns[index - 1])! >= counts.get(column)!);
}

// Filters on the metadata fields (author, year, nickname). Case-insensitive.
export function filterPapers(papers: Paper[], query: string): Paper[] {
  const q = query.trim().toLowerCase();
  if (q === "") {
    return papers;
  }
  return papers.filter((paper) =>
    METADATA_COLUMNS.some(({ key }) =>
      String(paper[key] ?? "").toLowerCase().includes(q),
    ),
  );
}

// Returns a sorted copy of the list.
// Metadata sorts alphabetically/numerically; classification columns put X first (when "asc").
// The sort is stable, so equal values keep their original order.
export function sortPapers(papers: Paper[], sort: SortState): Paper[] {
  if (sort === null) {
    return papers;
  }
  const { key, direction } = sort;
  const sign = direction === "asc" ? 1 : -1;

  return [...papers].sort((a, b) => sign * compareValues(a[key], b[key]));
}

function compareValues(a: Paper[string], b: Paper[string]): number {
  // Empty values always come last in ascending order.
  const aEmpty = a === null || a === undefined || a === "";
  const bEmpty = b === null || b === undefined || b === "";
  if (aEmpty || bEmpty) {
    return Number(aEmpty) - Number(bEmpty);
  }
  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

// Next sort state when the user clicks a column:
// none → ascending → descending → none.
export function nextSort(current: SortState, key: string): SortState {
  if (current === null || current.key !== key) {
    return { key, direction: "asc" };
  }
  if (current.direction === "asc") {
    return { key, direction: "desc" };
  }
  return null;
}
