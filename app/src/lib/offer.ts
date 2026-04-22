import { PublicKey } from "@solana/web3.js";
import BN from "bn.js";
import { ACCOUNT_DISCRIMINATOR } from "./discriminators";

export type Offer = {
  publicKey: PublicKey;
  id: BN;
  maker: PublicKey;
  tokenMintA: PublicKey;
  tokenMintB: PublicKey;
  tokenBWantedAmount: BN;
  bump: number;
};

export const OFFER_SIZE = 8 + 8 + 32 + 32 + 32 + 8 + 1;

export function decodeOffer(publicKey: PublicKey, data: Buffer): Offer | null {
  if (data.length < OFFER_SIZE) return null;
  if (!data.subarray(0, 8).equals(ACCOUNT_DISCRIMINATOR.Offer)) return null;

  let o = 8;
  const id = new BN(data.subarray(o, o + 8), "le");
  o += 8;
  const maker = new PublicKey(data.subarray(o, o + 32));
  o += 32;
  const tokenMintA = new PublicKey(data.subarray(o, o + 32));
  o += 32;
  const tokenMintB = new PublicKey(data.subarray(o, o + 32));
  o += 32;
  const tokenBWantedAmount = new BN(data.subarray(o, o + 8), "le");
  o += 8;
  const bump = data[o];

  return { publicKey, id, maker, tokenMintA, tokenMintB, tokenBWantedAmount, bump };
}
