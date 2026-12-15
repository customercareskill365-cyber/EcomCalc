import { AlertCircle, Info } from "lucide-react";
import type { CalcWarning } from "@/engine/types";

interface WarningsBannerProps {
  warnings: CalcWarning[];
}

export function WarningsBanner({ warnings }: WarningsBannerProps) {
  if (warnings.length === 0) {
    return null;
  }

  // Deduplicate identical messages while preserving order
  const seen = new Set<string>();
  const uniqueWarnings = warnings.filter((w) => {
    const key = `${w.code}:${w.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return (
    <section aria-label="Pricing and fee warnings" className="space-y-2.5">
      {uniqueWarnings.map((warning, idx) => {
        const isWarn = warning.severity === "warning";
        return (
          <div
            key={`${warning.code}-${idx}`}
            className={`rounded-xl border px-4 py-3 text-sm ${
              isWarn
                ? "border-orange-300 bg-orange-50 text-orange-950"
                : "border-sky-200 bg-sky-50 text-sky-950"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {isWarn ? (
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-orange-700"
                  aria-hidden="true"
                />
              ) : (
                <Info
                  className="mt-0.5 h-5 w-5 shrink-0 text-sky-700"
                  aria-hidden="true"
                />
              )}
              <div>
                <p className="font-bold">{warning.title}</p>
                <p className="mt-0.5 leading-relaxed opacity-90">
                  {warning.message}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
