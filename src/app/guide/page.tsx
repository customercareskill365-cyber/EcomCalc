import { BookOpen, ExternalLink } from "lucide-react";
import { TaxDisclaimerFooter } from "@/components/TaxDisclaimerFooter";
import { GLOSSARY_TERMS } from "@/lib/defaults";
import { formatIsoDateShort } from "@/lib/format";
import { TAX_CONFIG } from "@/lib/rateCards";

export default function GuidePage() {
  const terms = Object.values(GLOSSARY_TERMS);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Plain-English Seller Terms &amp; Tax Guide
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Every marketplace fee, GST rule, TCS/TDS deduction, and RTO term
          explained simply for first-time Indian sellers.
        </p>
      </div>

      <section
        aria-label="Key Indian e-commerce tax rules"
        className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 sm:p-5"
      >
        <div className="flex items-start gap-2.5">
          <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
          <div className="space-y-2 text-sm text-slate-800">
            <h2 className="font-bold text-slate-900">
              3 GST &amp; tax truths every new seller should know
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed sm:text-sm">
              <li>
                <strong>TCS (0.5%) &amp; TDS (0.1%) are NOT lost money:</strong>{" "}
                Platforms hold them back and deposit them to your GST ledger and
                PAN. That is why EcomCalc shows both{" "}
                <em>Cash in bank</em> and <em>Real profit</em>.
              </li>
              <li>
                <strong>{TAX_CONFIG.apparelFootwearGstRule.note}</strong>
              </li>
              <li>
                <strong>{TAX_CONFIG.gstRegistrationNote.intraStateEnrolmentRule}</strong>
              </li>
            </ul>
            <p className="pt-1 text-xs text-slate-600">
              Tax rules last checked:{" "}
              <strong>{formatIsoDateShort(TAX_CONFIG.lastVerified)}</strong>
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Glossary of seller terms" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {terms.map((item) => (
          <article
            key={item.id}
            id={item.id}
            className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
          >
            <h2 className="text-base font-bold text-slate-900">{item.term}</h2>
            <p className="mt-0.5 text-xs font-semibold text-teal-800">
              {item.shortTitle}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {item.plainEnglish}
            </p>
            {item.example && (
              <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                Example: {item.example}
              </p>
            )}
          </article>
        ))}
      </section>

      <section
        aria-label="Official tax and regulatory sources"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
      >
        <h2 className="text-sm font-bold text-slate-900">
          Reference links for tax &amp; GST rules
        </h2>
        <ul className="mt-2 flex flex-wrap gap-2">
          {TAX_CONFIG.sourceUrls.map((url) => (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
              >
                {new URL(url).hostname.replace(/^www\./, "")}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <TaxDisclaimerFooter />
    </div>
  );
}
