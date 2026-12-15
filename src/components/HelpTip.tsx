"use client";

import { useState } from "react";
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

  if (!entry) {
    return null;
  }

  return (
    <span className="relative inline-flex items-center align-middle">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={label ?? `Explain ${entry.term}`}
        className="ml-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-slate-100 text-slate-700 transition hover:bg-teal-50 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={entry.term}
          className="fixed inset-x-4 bottom-20 z-50 mx-auto max-w-sm rounded-2xl border border-slate-300 bg-white p-4 text-left shadow-xl sm:absolute sm:inset-x-auto sm:bottom-full sm:left-0 sm:mb-2 sm:w-80"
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
          <div className="mt-2.5 flex justify-end">
            <Link
              href={`/guide/#${entry.id}`}
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-teal-700 underline underline-offset-2 hover:text-teal-900"
            >
              Read full guide
            </Link>
          </div>
        </div>
      )}
    </span>
  );
}
