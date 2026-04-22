"use client";

import { useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import BN from "bn.js";
import { buildMakeOfferIx } from "@/lib/program";
import { sendIx } from "@/lib/tx";

export function MakeOfferForm({ onDone }: { onDone: () => void }) {
  const { connection } = useConnection();
  const wallet = useWallet();

  const [tokenMintA, setTokenMintA] = useState("");
  const [tokenMintB, setTokenMintB] = useState("");
  const [offeredAmount, setOfferedAmount] = useState("");
  const [wantedAmount, setWantedAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!wallet.publicKey) {
      setError("Connect your wallet first.");
      return;
    }
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const mintA = new PublicKey(tokenMintA);
      const mintB = new PublicKey(tokenMintB);
      const offered = new BN(offeredAmount);
      const wanted = new BN(wantedAmount);
      const id = new BN(Date.now());

      const ix = buildMakeOfferIx({
        maker: wallet.publicKey,
        tokenMintA: mintA,
        tokenMintB: mintB,
        id,
        tokenAOfferedAmount: offered,
        tokenBWantedAmount: wanted,
      });
      const sig = await sendIx(connection, wallet, [ix]);
      setStatus(`Offer created: ${sig}`);
      setTokenMintA("");
      setTokenMintB("");
      setOfferedAmount("");
      setWantedAmount("");
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-border bg-panel p-6">
      <h2 className="text-lg font-semibold">Create offer</h2>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field
          label="Token A mint (you deposit)"
          value={tokenMintA}
          onChange={setTokenMintA}
          placeholder="Mint address of token you are offering"
        />
        <Field
          label="Amount of Token A to deposit"
          value={offeredAmount}
          onChange={setOfferedAmount}
          placeholder="Raw units (e.g. 1000000 for 1 token @ 6 decimals)"
          inputMode="numeric"
        />
        <Field
          label="Token B mint (you want)"
          value={tokenMintB}
          onChange={setTokenMintB}
          placeholder="Mint address of token you want in return"
        />
        <Field
          label="Amount of Token B wanted"
          value={wantedAmount}
          onChange={setWantedAmount}
          placeholder="Raw units"
          inputMode="numeric"
        />
      </div>

      <button
        type="submit"
        disabled={busy || !wallet.connected}
        className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Submitting…" : "Create offer"}
      </button>

      {status && <p className="break-all text-sm text-emerald-400">{status}</p>}
      {error && <p className="break-all text-sm text-red-400">{error}</p>}
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  inputMode?: "numeric" | "text";
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-neutral-300">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        required
        className="rounded-md border border-border bg-black/40 px-3 py-2 outline-none focus:border-indigo-400"
      />
    </label>
  );
}
