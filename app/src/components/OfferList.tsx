"use client";

import { Offer } from "@/lib/offer";
import { OfferCard } from "./OfferCard";

export function OfferList({
  offers,
  loading,
  error,
  onChanged,
}: {
  offers: Offer[];
  loading: boolean;
  error: string | null;
  onChanged: () => void;
}) {
  if (loading) return <p className="text-sm text-neutral-400">Loading offers…</p>;
  console.log("offers",offers)
  if (offers.length === 0)
    return <p className="text-sm text-neutral-400">No open offers.</p>;

  return (
    <div className="space-y-3">
      {error && (
        <p className="break-all text-xs text-red-400">
          RPC error (showing fallback): {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {offers.map((o) => (
          <OfferCard key={o.publicKey.toBase58()} offer={o} onChanged={onChanged} />
        ))}
      </div>
    </div>
  );
}
