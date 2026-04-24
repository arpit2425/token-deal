import { Connection, PublicKey } from "@solana/web3.js";
import BN from "bn.js";

export function parseAmount(input: string, decimals: number): BN {
  const trimmed = input.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error(`Invalid amount: "${input}"`);
  }
  const [whole, frac = ""] = trimmed.split(".");
  if (frac.length > decimals) {
    throw new Error(
      `"${input}" has ${frac.length} decimals; max is ${decimals}`,
    );
  }
  const padded = frac.padEnd(decimals, "0");
  return new BN(whole + padded);
}

export function formatAmount(amount: BN, decimals: number): string {
  if (decimals === 0) return amount.toString(10);
  const s = amount.toString(10).padStart(decimals + 1, "0");
  const cut = s.length - decimals;
  const whole = s.slice(0, cut);
  const frac = s.slice(cut).replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole;
}

const decimalsCache = new Map<string, number>();

export async function getMintDecimals(
  connection: Connection,
  mint: PublicKey,
): Promise<number> {
  const key = mint.toBase58();
  const cached = decimalsCache.get(key);
  if (cached !== undefined) return cached;

  const info = await connection.getAccountInfo(mint);
  if (!info) throw new Error(`Mint ${key} not found on cluster`);
  const decimals = info.data[44];
  decimalsCache.set(key, decimals);
  return decimals;
}
