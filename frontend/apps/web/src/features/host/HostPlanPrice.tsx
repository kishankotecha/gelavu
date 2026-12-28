"use client";

import { useEffect, useState } from "react";
import { pricingApi, type HostPlanQuote } from "@/lib/api";

export function HostPlanPrice({
  product,
  fallback,
  prefix = "",
}: {
  product: HostPlanQuote["product"];
  fallback: string;
  prefix?: string;
}) {
  const [quote, setQuote] = useState<HostPlanQuote | null>(null);

  useEffect(() => {
    let cancelled = false;
    void pricingApi.hostQuote({ product }).then((next) => {
      if (!cancelled && next) setQuote(next);
    });
    return () => {
      cancelled = true;
    };
  }, [product]);

  if (!quote) {
    return <span className="text-navy font-black text-2xl tabular-nums whitespace-nowrap">{prefix}{fallback}</span>;
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      {quote.offer && (
        <span className="inline-flex items-center rounded-full bg-[#FFF5F3] border border-[#FF5A47]/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FF5A47] whitespace-nowrap">
          {quote.offer.badgeLabel} · till{" "}
          {new Date(quote.offer.endsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
        </span>
      )}
      <span className="inline-flex items-baseline gap-2 text-navy font-black text-2xl tabular-nums whitespace-nowrap">
        <span>{prefix}₹{quote.payable.toLocaleString("en-IN")}</span>
        {quote.discount > 0 && (
          <span className="text-sm font-bold text-slate-400 line-through">
            ₹{quote.listPrice.toLocaleString("en-IN")}
          </span>
        )}
      </span>
    </span>
  );
}
