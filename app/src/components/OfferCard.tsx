"use client";

import { useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Offer } from "@/lib/offer";
import { buildRefundOfferIx, buildTakeOfferIx } from "@/lib/program";
import { sendIx, shortKey } from "@/lib/tx";
import { isDemoOffer, DEMO_MAKER_SELF } from "@/lib/demo";

export function OfferCard({ offer, onChanged }: { offer: Offer; onChanged: () => void }) {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const demo = isDemoOffer(offer);
  const isMaker = demo
    ? offer.maker.equals(DEMO_MAKER_SELF)
    : wallet.publicKey?.equals(offer.maker) ?? false;

  async function take() {
    if (demo) {
      setMessage("Demo offer — deploy the program to transact.");
      return;
    }
    if (!wallet.publicKey) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const ix = buildTakeOfferIx({ taker: wallet.publicKey, offer });
      const sig = await sendIx(connection, wallet, [ix]);
      setMessage(`Accepted. Tx: ${sig}`);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function refund() {
    if (demo) {
      setMessage("Demo offer — deploy the program to transact.");
      return;
    }
    if (!wallet.publicKey) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const ix = buildRefundOfferIx({ maker: wallet.publicKey, offer });
      const sig = await sendIx(connection, wallet, [ix]);
      setMessage(`Refunded. Tx: ${sig}`);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-panel p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-wide text-neutral-400">Offer #{offer.id.toString()}</div>
          <div className="font-mono text-sm">{shortKey(offer.publicKey.toBase58())}</div>
        </div>
        <div className="flex gap-1">
          {demo && (
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs text-amber-300">
              demo
            </span>
          )}
          {isMaker && (
            <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-xs text-indigo-300">
              your offer
            </span>
          )}
        </div>
      </div>

      <Row label="Maker" value={shortKey(offer.maker.toBase58())} />
      <Row label="Token A (offered)" value={shortKey(offer.tokenMintA.toBase58())} />
      <Row label="Token B (wanted)" value={shortKey(offer.tokenMintB.toBase58())} />
      <Row label="Token B amount wanted" value={offer.tokenBWantedAmount.toString()} />

      <div className="flex gap-2 pt-2">
        {isMaker ? (
          <button
            onClick={refund}
            disabled={busy}
            className="rounded-md border border-red-500/40 px-3 py-1.5 text-sm text-red-300 hover:bg-red-500/10 disabled:opacity-50"
          >
            {busy ? "…" : "Withdraw (refund)"}
          </button>
        ) : (
          <button
            onClick={take}
            disabled={busy || (!demo && !wallet.connected)}
            className="rounded-md bg-emerald-500 px-3 py-1.5 text-sm font-medium text-black hover:bg-emerald-400 disabled:opacity-50"
          >
            {busy ? "…" : "Accept offer"}
          </button>
        )}
      </div>

      {message && <p className="break-all text-sm text-emerald-400">{message}</p>}
      {error && <p className="break-all text-sm text-red-400">{error}</p>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-neutral-400">{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}
