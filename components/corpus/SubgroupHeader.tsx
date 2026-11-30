import { SUBGROUP_HEIGHT } from "./layout";

// Key of a subgroup in the set of sorted subgroups. Subgroup ids repeat across panels,
// so the panel id is part of the key.
export function subgroupKey(panelId: string, groupId: string): string {
  return `${panelId}/${groupId}`;
}

type SubgroupHeaderProps = {
  label: string;
  width: number;
  // False when the columns already go from most to fewest papers.
  sortable: boolean;
  sorted: boolean;
  onToggleSort: () => void;
  // How far the hover background reaches past each side: half the gap between
  // subgroups, which is also the band's side padding, so the whole cell lights up.
  hoverBleed: number;
};

// Name of a subgroup, e.g. "Emotion linked to". When sorting would change the column
// order, it becomes a button that sorts the columns by number of papers.
// The icon is kept on the same line as the last word, so it never sits on its own.
export default function SubgroupHeader({ label, width, sortable, sorted, onToggleSort, hoverBleed }: SubgroupHeaderProps) {
  const className = "flex items-center justify-center px-0.5 text-center text-xs leading-tight text-neutral-800";
  const style = { width, height: SUBGROUP_HEIGHT };

  if (!sortable && !sorted) {
    return <div className={className} style={style}>{label}</div>;
  }

  return (
    <button
      type="button"
      onClick={onToggleSort}
      aria-pressed={sorted}
      title={sorted ? "Show columns in original order" : "Sort columns by number of papers"}
      className={`${className} group relative cursor-pointer`}
      style={style}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 group-hover:bg-white/40"
        style={{ left: -hoverBleed, right: -hoverBleed }}
      />
      <span className="relative">
        {label}
        <span className="whitespace-nowrap">
          {" "}
          <span
            aria-hidden="true"
            className={`text-[11px] font-bold ${sorted ? "text-black" : "text-neutral-500 group-hover:text-black"}`}
          >
            {sorted ? "▼" : "⇅"}
          </span>
        </span>
      </span>
    </button>
  );
}
