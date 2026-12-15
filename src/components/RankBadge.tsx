import type { ProductRank } from "@/engine/types";

interface RankBadgeProps {
  rank: ProductRank;
  size?: "sm" | "md" | "lg";
}

const RANK_STYLES: Record<
  ProductRank,
  { bg: string; label: string }
> = {
  S: {
    bg: "bg-gradient-to-br from-amber-300 to-yellow-400 text-slate-950 border-slate-900",
    label: "S-RANK",
  },
  A: {
    bg: "bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 border-slate-900",
    label: "A-RANK",
  },
  B: {
    bg: "bg-gradient-to-br from-sky-300 to-cyan-400 text-slate-950 border-slate-900",
    label: "B-RANK",
  },
  C: {
    bg: "bg-gradient-to-br from-orange-300 to-amber-300 text-slate-950 border-slate-900",
    label: "C-RANK",
  },
  F: {
    bg: "bg-gradient-to-br from-rose-500 to-red-600 text-white border-slate-900",
    label: "F-RANK",
  },
};

export function RankBadge({ rank, size = "md" }: RankBadgeProps) {
  const style = RANK_STYLES[rank];
  const sizeClass =
    size === "lg"
      ? "px-3.5 py-1.5 text-sm shadow-[3px_3px_0px_#0f172a]"
      : size === "sm"
        ? "px-2 py-0.5 text-[10px] shadow-[2px_2px_0px_#0f172a]"
        : "px-2.5 py-1 text-xs shadow-[2px_2px_0px_#0f172a]";

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-lg border-2 font-black tracking-wider uppercase ${style.bg} ${sizeClass}`}
    >
      {style.label}
    </span>
  );
}
