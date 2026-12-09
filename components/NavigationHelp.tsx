"use client";

import type { RefObject } from "react";

type NavigationHelpProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
};

export default function NavigationHelp({ dialogRef }: NavigationHelpProps) {
  return (
      <dialog
        ref={dialogRef}
        id="navigation-help"
        aria-labelledby="navigation-help-title"
        aria-describedby="navigation-help-intro"
        className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-xl border border-neutral-200 bg-white p-0 text-neutral-800 shadow-xl backdrop:bg-black/40"
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right ||
              event.clientY < bounds.top || event.clientY > bounds.bottom) {
            event.currentTarget.close();
          }
        }}
      >
        <div className="sticky top-0 flex items-center justify-between gap-4 border-b border-neutral-200 bg-white px-6 py-4">
          <h2 id="navigation-help-title" className="text-lg font-semibold">
            How to use AffectiveVisSTAR
          </h2>
          <button
            type="button"
            aria-label="Close navigation help"
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-2xl text-neutral-600 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-blue-600"
            onClick={() => dialogRef.current?.close()}
          >
            ×
          </button>
        </div>
        <div className="space-y-4 px-6 py-5 text-sm leading-relaxed">
          <p id="navigation-help-intro">
            Use the links at the top to switch between the tables. In <strong>Corpus Classification Table</strong>, each row is a paper and coloured squares show its categories. Search by author, year or paper nickname, then click a row to read its details. Click column names to change the order. Shift-click more column names to combine them: papers with the most of the chosen categories come first, and on a tie the column you clicked first wins.
          </p>
          <p>
            In <strong>Emotions by Everything</strong>, each row is an emotion or emotion group. Darker squares mean more matching papers. Hover over a square for its paper count, or click it to see the papers. Use Journal, Domain and Country in the paper panel to filter that list. The arrows beside emotion groups show or hide individual emotions.
          </p>
          <p>
            In both tables, scroll sideways for more categories and down for more rows. Hover over category names for explanations, where available. Click « in a coloured header to hide a panel, and click the folded panel to reopen it. Drag the dotted handle to move a panel left or right, or drag a column name to move it within its group. Click a group name with ⇅ to sort its columns by number of papers.
          </p>
        </div>
      </dialog>
  );
}
