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
    return <span className="text-navy font-black text-xl">{prefix}{fallback}</span>;
  }

  return (
    <span className="flex flex-col items-end gap-1">
      {quote.offer && (
        <span className="rounded-full bg-coral px-2 py-0.5 text-[10px] font-black uppercase text-navy">
          {quote.offer.badgeLabel} · till{" "}
          {new Date(quote.offer.endsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
        </span>
      )}
      <span className="text-navy font-black text-xl">
        {prefix}₹{quote.payable.toLocaleString("en-IN")}
        {quote.discount > 0 && (
          <span className="ml-2 text-sm font-bold text-slate-400 line-through">
            ₹{quote.listPrice.toLocaleString("en-IN")}
          </span>
        )}
      </span>
    </span>
  );
}
