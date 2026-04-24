import { PublicKey } from "@solana/web3.js";
import BN from "bn.js";
import { ACCOUNT_DISCRIMINATOR } from "./discriminators";

export type Offer = {
  publicKey: PublicKey;
  id: BN;
  tokenMintA: PublicKey;
  tokenMintB: PublicKey;
  maker: PublicKey;
  bump: number;
  offerAmount: BN;
  tokenBWantedAmount: BN;
  offerClosed: boolean;
};

export const OFFER_SIZE = 8 + 8 + 32 + 32 + 32 + 1 + 8 + 8 + 1;

export function decodeOffer(publicKey: PublicKey, data: Buffer): Offer | null {
  if (data.length < OFFER_SIZE) return null;
  if (!data.subarray(0, 8).equals(ACCOUNT_DISCRIMINATOR.Offer)) return null;

  let o = 8;
  const id = new BN(data.subarray(o, o + 8), "le");
  o += 8;
  const tokenMintA = new PublicKey(data.subarray(o, o + 32));
  o += 32;
  const tokenMintB = new PublicKey(data.subarray(o, o + 32));
  o += 32;
  const maker = new PublicKey(data.subarray(o, o + 32));
  o += 32;
  const bump = data[o];
  o += 1;
  const offerAmount = new BN(data.subarray(o, o + 8), "le");
  o += 8;
  const tokenBWantedAmount = new BN(data.subarray(o, o + 8), "le");
  o += 8;
  const offerClosed = data[o] !== 0;

  return {
    publicKey,
    id,
    tokenMintA,
    tokenMintB,
    maker,
    bump,
    offerAmount,
    tokenBWantedAmount,
    offerClosed,
  };
}
