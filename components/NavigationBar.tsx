"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import NavigationHelp from "./NavigationHelp";

export default function NavigationBar() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  return (
    <>
      <nav
        aria-label="Main navigation"
        className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-6"
      >
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-semibold tracking-tight text-neutral-900"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="size-4"
          >
            <path
              d="m3.75 10.5 8.25-7 8.25 7v9.75h-6v-6h-4.5v6h-6V10.5Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          AffectiveVisSTAR
        </Link>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-6 text-sm">
            <Link
              href="/corpus"
              className={`text-sm transition underline-offset-3 ${
                pathname.startsWith("/corpus")
                  ? "font-bold text-neutral-950"
                  : "text-neutral-700 hover:text-neutral-950 hover:underline"
              }`}
            >
              Corpus Classification Table
            </Link>
            <Link
              href="/emotions"
              className={`text-sm transition underline-offset-3 ${
                pathname.startsWith("/emotions")
                  ? "font-bold text-neutral-950"
                  : "text-neutral-700 hover:text-neutral-950 hover:underline"
              }`}
            >
              Emotions by Everything
            </Link>
          </div>

          <button
            type="button"
            aria-label="How to use AffectiveVisSTAR"
            title="How to use AffectiveVisSTAR"
            aria-controls="navigation-help"
            aria-haspopup="dialog"
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-blue-600"
            onClick={() => dialogRef.current?.showModal()}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
              <path d="M12 11v5m0-8h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </nav>

      <NavigationHelp dialogRef={dialogRef} />
    </>
  );
}
