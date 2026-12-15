"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PlatformId, PlatformProfitResult } from "@/engine/types";
import { formatINR } from "@/lib/format";
import { PLATFORM_ORDER } from "@/lib/rateCards";

interface WaterfallChartProps {
  results: Record<PlatformId, PlatformProfitResult>;
  bestPlatform: PlatformId | null;
}

interface WaterfallChartRow {
  key: string;
  shortLabel: string;
  label: string;
  range: [number, number];
  amountPaise: number;
  kind: "start" | "deduction" | "total";
  color: string;
}

const SHORT_LABELS: Record<string, string> = {
  selling_price: "Price",
  output_gst: "GST",
  product_cost: "Cost",
  platform_fees: "Fees",
  uncredited_fee_gst: "Fee GST",
  packaging: "Pack",
  rto_returns: "RTO/Ret",
  ad_spend: "Ads",
  real_profit: "Profit",
};

function buildWaterfallRows(res: PlatformProfitResult): WaterfallChartRow[] {
  const rows: WaterfallChartRow[] = [];
  let runningPaise = 0;

  for (const step of res.waterfall) {
    if (step.kind === "start") {
      runningPaise = step.amountPaise;
      rows.push({
        key: step.key,
        shortLabel: SHORT_LABELS[step.key] ?? step.label,
        label: step.label,
        range: [0, Number((step.amountPaise / 100).toFixed(2))],
        amountPaise: step.amountPaise,
        kind: step.kind,
        color: "#0f766e",
      });
    } else if (step.kind === "deduction") {
      const prev = runningPaise;
      const next = runningPaise - step.amountPaise;
      runningPaise = next;
      const low = Math.min(prev, next) / 100;
      const high = Math.max(prev, next) / 100;
      rows.push({
        key: step.key,
        shortLabel: SHORT_LABELS[step.key] ?? step.label,
        label: step.label,
        range: [Number(low.toFixed(2)), Number(high.toFixed(2))],
        amountPaise: -step.amountPaise,
        kind: step.kind,
        color: step.key === "rto_returns" ? "#ea580c" : "#64748b",
      });
    } else {
      const low = Math.min(0, step.amountPaise) / 100;
      const high = Math.max(0, step.amountPaise) / 100;
      rows.push({
        key: step.key,
        shortLabel: SHORT_LABELS[step.key] ?? step.label,
        label: step.label,
        range: [Number(low.toFixed(2)), Number(high.toFixed(2))],
        amountPaise: step.amountPaise,
        kind: step.kind,
        color: step.amountPaise >= 0 ? "#059669" : "#dc2626",
      });
    }
  }

  return rows;
}

const emptySubscribe = () => () => {};

export function WaterfallChart({ results, bestPlatform }: WaterfallChartProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(
    bestPlatform ?? "amazon"
  );

  const activeResult = results[selectedPlatform];
  const rows = useMemo(() => buildWaterfallRows(activeResult), [activeResult]);

  return (
    <section
      aria-label="Profit waterfall breakdown chart"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Where your selling price goes
          </h2>
          <p className="text-xs text-slate-600">
            Waterfall from buyer price ({formatINR(activeResult.effectiveSellingPricePaise)}) down to real profit ({formatINR(activeResult.realProfitPaise)}).
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Choose platform for waterfall chart"
          className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1"
        >
          {PLATFORM_ORDER.map((platform) => {
            const selected = selectedPlatform === platform;
            return (
              <button
                key={platform}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSelectedPlatform(platform)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  selected
                    ? "bg-white text-teal-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {results[platform].platformName}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 h-[290px] w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={rows}
              margin={{ top: 12, right: 8, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="shortLabel"
                interval={0}
                tick={{ fill: "#334155", fontSize: 10, fontWeight: 600 }}
                tickLine={false}
                axisLine={{ stroke: "#cbd5e1" }}
              />
              <YAxis
                tick={{ fill: "#475569", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={54}
                tickFormatter={(val: number) => `₹${Math.round(val)}`}
              />
              <ReferenceLine y={0} stroke="#475569" strokeWidth={1.2} />
              <Tooltip
                cursor={{ fill: "rgba(15, 118, 110, 0.06)" }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const item = payload[0].payload as WaterfallChartRow;
                  return (
                    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                      <p className="font-bold text-slate-900">{item.label}</p>
                      <p className="mt-0.5 font-semibold text-slate-700 tabular-nums">
                        {formatINR(item.amountPaise, {
                          showSign: item.kind === "deduction",
                        })}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="range" radius={[6, 6, 6, 6]} maxBarSize={44}>
                {rows.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-500">
            Loading waterfall chart...
          </div>
        )}
      </div>

      {/* Accessible text ledger below chart */}
      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-4">
        {rows.map((row) => (
          <div
            key={row.key}
            className="rounded-lg bg-slate-50 px-2.5 py-2 text-xs"
          >
            <p className="leading-snug font-medium text-slate-600">{row.label}</p>
            <p
              className={`mt-0.5 font-bold tabular-nums ${
                row.kind === "total"
                  ? row.amountPaise >= 0
                    ? "text-emerald-800"
                    : "text-red-700"
                  : row.kind === "start"
                    ? "text-teal-800"
                    : "text-slate-900"
              }`}
            >
              {formatINR(row.amountPaise)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
