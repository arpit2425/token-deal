import { Connection, PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import { WalletContextState } from "@solana/wallet-adapter-react";

export async function sendIx(
  connection: Connection,
  wallet: WalletContextState,
  instructions: TransactionInstruction[],
): Promise<string> {
  if (!wallet.publicKey || !wallet.sendTransaction) {
    throw new Error("Wallet not connected");
  }

  const latest = await connection.getLatestBlockhash();
  const tx = new Transaction({
    feePayer: wallet.publicKey,
    blockhash: latest.blockhash,
    lastValidBlockHeight: latest.lastValidBlockHeight,
  }).add(...instructions);

  const sim = await connection.simulateTransaction(tx);
  if (sim.value.err) {
    const logs = sim.value.logs ?? [];
    console.group("[simulateTransaction failed]");
    console.error("err:", sim.value.err);
    for (const line of logs) console.error(line);

    if (sim.value.err === "AccountNotFound" || (typeof sim.value.err === "string" && sim.value.err.includes("AccountNotFound"))) {
      const pubkeys: PublicKey[] = [];
      for (const ix of instructions) for (const k of ix.keys) pubkeys.push(k.pubkey);
      const unique = Array.from(new Map(pubkeys.map((p) => [p.toBase58(), p])).values());
      const infos = await connection.getMultipleAccountsInfo(unique);
      console.error("account existence check:");
      for (let i = 0; i < unique.length; i++) {
        console.error(
          `  ${infos[i] ? "OK " : "MISSING"}  ${unique[i].toBase58()}`,
        );
      }
    }
    console.groupEnd();

    const errDetail =
      typeof sim.value.err === "string"
        ? sim.value.err
        : JSON.stringify(sim.value.err);
    throw new Error(`Simulation failed: ${errDetail}\n${logs.join("\n")}`);
  }

  const signature = await wallet.sendTransaction(tx, connection);
  await connection.confirmTransaction(
    {
      signature,
      blockhash: latest.blockhash,
      lastValidBlockHeight: latest.lastValidBlockHeight,
    },
    "confirmed",
  );
  return signature;
}

export function shortKey(key: string, chars = 4): string {
  if (key.length <= chars * 2) return key;
  return `${key.slice(0, chars)}…${key.slice(-chars)}`;
}
