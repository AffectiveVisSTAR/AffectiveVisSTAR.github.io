// Shared measurements for all panels. Rows only line up across panels
// if every panel uses the same numbers, so change them here, not in the components.

export const ROW_HEIGHT = 20; // height of one paper row
export const COLUMN_WIDTH = 20; // width of one classification column
export const CELL_SIZE = 14; // size of the square inside the cell
export const GROUP_GAP = 8; // space between subgroups in the same panel
export const MIN_GROUP_WIDTH = 68; // so the subgroup name fits even when a subgroup has few columns
export const COLLAPSED_PANEL_WIDTH = 36; // width of a folded panel strip

// Width of a subgroup. Narrow subgroups are widened and their columns centered,
// so use this in every band (subgroup name, column names and rows) to keep them aligned.
export function groupWidth(group: { columns: string[] }): number {
  return Math.max(group.columns.length * COLUMN_WIDTH, MIN_GROUP_WIDTH);
}

// Width of a subgroup whose name shows the sort icon. The icon sits after the last word,
// so the subgroup is widened when needed to fit the longest word, or the last word plus
// the icon, on one line. Without the icon, use groupWidth.
export function groupWidthWithIcon(group: { label: string; columns: string[] }, baseWidth: number): number {
  const words = group.label.split(/\s+/);
  const longestLine = Math.max(...words.map((word, index) => (
    measureText(word, SUBGROUP_FONT) + (index === words.length - 1 ? measureText(SORT_ICON_TEXT, SORT_ICON_FONT) : 0)
  )));
  // px-0.5 on both sides, plus a little room so the browser never wraps on rounding.
  return Math.max(baseWidth, Math.ceil(longestLine) + 6);
}

// Same fonts as SubgroupHeader: text-xs for the name, bold 11px for the icon.
const SUBGROUP_FONT = "12px";
const SORT_ICON_FONT = "bold 11px";
const SORT_ICON_TEXT = "\u00a0⇅";

let measureContext: CanvasRenderingContext2D | null = null;
const measuredWidths = new Map<string, number>();

// Text width in pixels in the page's font. Falls back to an estimate outside the browser.
function measureText(text: string, font: string): number {
  const key = font + "|" + text;
  const cached = measuredWidths.get(key);
  if (cached !== undefined) return cached;
  if (typeof document === "undefined") return text.length * 7;

  measureContext ??= document.createElement("canvas").getContext("2d");
  if (!measureContext) return text.length * 7;
  measureContext.font = `${font} ${getComputedStyle(document.body).fontFamily}`;
  const width = measureContext.measureText(text).width;
  measuredWidths.set(key, width);
  return width;
}

// The header has three bands with the same height in every panel.
export const TITLE_HEIGHT = 36; // panel name, e.g. "Sources"
export const SUBGROUP_HEIGHT = 52; // subgroups, e.g. "Data" and "Vis" (room for three lines)
export const LABEL_HEIGHT = 170; // rotated column names
export const SEARCH_HEIGHT = 28; // search field at the bottom of the label band in the paper panel
export const HEADER_HEIGHT = TITLE_HEIGHT + SUBGROUP_HEIGHT + LABEL_HEIGHT;

// Column widths in the paper panel on the left.
export const PAPER_COLUMN_WIDTHS = {
  AuthorYear: 150,
  Year: 64,
  "Paper Nickname": 200,
} as const;

// Light version of a hex color, used for empty squares and backgrounds.
// "#ffcc15" + "26" = 15 % opacity.
export function tint(hexColor: string, alphaHex: string = "26"): string {
  return hexColor + alphaHex;
}
