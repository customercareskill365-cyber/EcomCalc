"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, Clock, Sparkles } from "lucide-react";
import { TaxDisclaimerFooter } from "@/components/TaxDisclaimerFooter";
import { formatIsoDateShort } from "@/lib/format";
import { CALENDAR_DATA, CATEGORIES_DATA } from "@/lib/rateCards";

export default function CalendarPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const filteredCategoryLabel = useMemo(() => {
    if (selectedCategory === "all") return null;
    return (
      CATEGORIES_DATA.categories.find((c) => c.id === selectedCategory)?.label ??
      null
    );
  }, [selectedCategory]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            India Seasonality &amp; Stock-Up Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Plan inventory <strong>6–8 weeks before</strong> festivals and big
            marketplace sales, and keep extra buffer for festive RTO spikes.
          </p>
        </div>

        <div className="sm:w-72">
          <label
            htmlFor="calendar-cat-filter"
            className="block text-xs font-bold uppercase tracking-wide text-slate-600"
          >
            Highlight your category
          </label>
          <select
            id="calendar-cat-filter"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold text-slate-900 sm:min-h-[44px] sm:text-sm"
          >
            <option value="all">All categories (12 months)</option>
            {CATEGORIES_DATA.categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredCategoryLabel && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-950">
          <p className="font-semibold">
            Showing peak months highlighted for{" "}
            <strong>{filteredCategoryLabel}</strong>. Check each month&apos;s
            &ldquo;Stock up by&rdquo; date below so your stock reaches warehouses
            on time.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CALENDAR_DATA.months.map((month) => {
          const isMatch =
            selectedCategory !== "all" &&
            month.relevantCategories.includes(selectedCategory);

          return (
            <article
              key={month.monthNumber}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition sm:p-5 ${
                isMatch
                  ? "border-teal-600 ring-2 ring-teal-600/20"
                  : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarDays
                      className="h-5 w-5 text-teal-700"
                      aria-hidden="true"
                    />
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {month.monthName}
                    </h2>
                  </div>

                  {month.rtoWarningLevel === "high" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-900">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      High RTO month
                    </span>
                  ) : month.rtoWarningLevel === "elevated" ? (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                      Elevated RTO
                    </span>
                  ) : null}
                </div>

                {isMatch && (
                  <p className="mt-2 inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Strong month for {filteredCategoryLabel}
                  </p>
                )}

                <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50/60 px-3 py-2 text-xs text-teal-950">
                  <p className="flex items-center gap-1.5 font-bold">
                    <Clock className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                    Stock up by:
                  </p>
                  <p className="mt-0.5 font-medium">{month.stockUpByText}</p>
                </div>

                <div className="mt-3 space-y-2.5 text-xs">
                  <div>
                    <p className="font-bold uppercase tracking-wide text-slate-500">
                      Festivals &amp; drivers
                    </p>
                    <p className="mt-0.5 text-slate-800">
                      {month.festivals.join(" · ")}
                    </p>
                  </div>

                  <div>
                    <p className="font-bold uppercase tracking-wide text-slate-500">
                      Marketplace sale events
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {month.saleEvents.join(" · ")}
                    </p>
                  </div>

                  <div>
                    <p className="font-bold uppercase tracking-wide text-slate-500">
                      Product ideas that rise
                    </p>
                    <ul className="mt-1 flex flex-wrap gap-1.5">
                      {month.productIdeas.map((idea) => (
                        <li
                          key={idea}
                          className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-800"
                        >
                          {idea}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <p className="mt-4 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-600">
                {month.notes}
              </p>
            </article>
          );
        })}
      </div>

      <p className="text-xs text-slate-500">
        {CALENDAR_DATA.note} Last checked:{" "}
        {formatIsoDateShort(CALENDAR_DATA.lastVerified)}.
      </p>

      <TaxDisclaimerFooter />
    </div>
  );
}
