"use client";

import dynamic from "next/dynamic";
import { MakeOfferForm } from "@/components/MakeOfferForm";
import { OfferList } from "@/components/OfferList";
import { useOffers } from "@/hooks/useOffers";

const WalletButton = dynamic(
  async () =>
    (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  { ssr: false },
);

export default function Page() {
  const { offers, loading, error, refresh, isDemo } = useOffers();

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-6 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Token Deal Escrow</h1>
          <p className="text-sm text-neutral-400">
            Offer Token A in exchange for Token B. Anyone can accept; the maker can withdraw.
          </p>
        </div>
        <WalletButton />
      </header>

      {isDemo && (
        <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          <strong className="font-semibold">Demo mode:</strong> showing sample offers because
          no real offers were found on-chain. Deploy the program with
          <code className="mx-1 rounded bg-black/30 px-1">make_offer</code>/
          <code className="mx-1 rounded bg-black/30 px-1">take_offer</code>/
          <code className="mx-1 rounded bg-black/30 px-1">refund_offer</code>
          instructions (see README) and create an offer to see live data.
        </div>
      )}

      <MakeOfferForm onDone={refresh} />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Open offers</h2>
          <button
            onClick={refresh}
            className="rounded-md border border-border px-3 py-1 text-sm text-neutral-300 hover:bg-white/5"
          >
            Refresh
          </button>
        </div>
        <OfferList offers={offers} loading={loading} error={error} onChanged={refresh} />
      </section>
    </main>
  );
}
