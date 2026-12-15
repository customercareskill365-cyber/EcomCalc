const INR_FORMAT_0 = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

const INR_FORMAT_2 = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatINR(
  paise: number,
  options?: { decimals?: 0 | 2 | "auto"; showSign?: boolean }
): string {
  const decimalsMode = options?.decimals ?? "auto";
  const showSign = options?.showSign ?? false;
  const isNegative = paise < 0;
  const absPaise = Math.abs(Math.round(paise));
  const rupees = absPaise / 100;

  const useTwoDecimals =
    decimalsMode === 2 || (decimalsMode === "auto" && absPaise % 100 !== 0);

  const formattedNum = useTwoDecimals
    ? INR_FORMAT_2.format(rupees)
    : INR_FORMAT_0.format(Math.round(rupees));

  const prefix = isNegative ? "-₹" : showSign && paise > 0 ? "+₹" : "₹";
  return `${prefix}${formattedNum}`;
}

export function formatBpsAsPercent(bps: number, decimals = 1): string {
  return `${(bps / 100).toFixed(decimals)}%`;
}

export function rupeesToPaise(value: number | string): number {
  const num = typeof value === "string" ? Number.parseFloat(value) : value;
  if (!Number.isFinite(num)) {
    return 0;
  }
  return Math.round(num * 100);
}

export function paiseToRupeeNumber(paise: number): number {
  return Math.round(paise) / 100;
}

export function formatIsoDateShort(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) {
    return isoDate;
  }
  const year = parts[0];
  const monthIdx = Number.parseInt(parts[1], 10) - 1;
  const day = Number.parseInt(parts[2], 10);
  const month = MONTH_NAMES[monthIdx];
  if (!month || Number.isNaN(day)) {
    return isoDate;
  }
  return `${day} ${month} ${year}`;
}
