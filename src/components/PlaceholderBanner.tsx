import { AlertTriangle } from "lucide-react";

interface PlaceholderBannerProps {
  visible: boolean;
}

export function PlaceholderBanner({ visible }: PlaceholderBannerProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-amber-400 bg-amber-50 px-4 py-3 text-amber-950 shadow-xs"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
          aria-hidden="true"
        />
        <div className="space-y-1 text-sm leading-relaxed">
          <p className="font-bold">
            Placeholder rates — not real
          </p>
          <p className="text-amber-900">
            The default commission, closing, and shipping numbers in{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
              src/data/rates/
            </code>{" "}
            are placeholder estimates so you can test the math. Check your real
            Amazon.in, Flipkart, or Meesho seller dashboard and click{" "}
            <span className="font-semibold">&ldquo;My actual fee&rdquo;</span> on
            any platform card to enter your exact charges.
          </p>
        </div>
      </div>
    </div>
  );
}
