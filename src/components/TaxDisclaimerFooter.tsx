import { Scale } from "lucide-react";

export function TaxDisclaimerFooter() {
  return (
    <footer className="mt-8 rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-3.5 text-xs text-slate-700">
      <div className="flex items-start gap-2.5">
        <Scale className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
        <p className="leading-relaxed">
          <span className="font-semibold text-slate-900">
            This is not tax or legal advice. Please confirm with a CA.
          </span>{" "}
          GST, TCS (Sec. 52 CGST), TDS (Sec. 194-O), and threshold rules depend on
          your business turnover, product HSN code, and state registration.
        </p>
      </div>
    </footer>
  );
}
