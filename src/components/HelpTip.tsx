"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { HelpCircle, X } from "lucide-react";
import { GLOSSARY_TERMS } from "@/lib/defaults";

interface HelpTipProps {
  termKey: keyof typeof GLOSSARY_TERMS;
  label?: string;
}

export function HelpTip({ termKey, label }: HelpTipProps) {
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY_TERMS[termKey];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (!entry) {
    return null;
  }

  return (
    <span className="inline-flex items-center align-middle">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={label ?? `Explain ${entry.term}`}
        className="ml-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-slate-100 text-slate-700 transition hover:bg-teal-50 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-4 sm:items-center"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={entry.term}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-slate-900/20 bg-white p-4 text-left shadow-[5px_5px_0px_rgba(15,23,42,0.22)]"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">{entry.term}</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close explanation"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                {entry.plainEnglish}
              </p>
              {entry.example && (
                <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700">
                  Example: {entry.example}
                </p>
              )}
              <div className="mt-3 flex justify-end">
                <Link
                  href={`/guide/#${entry.id}`}
                  onClick={() => setOpen(false)}
                  className="text-xs font-semibold text-teal-700 underline underline-offset-2 hover:text-teal-900"
                >
                  Read full guide
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </span>
  );
}
