import { utils } from "@coral-xyz/anchor";

function disc(namespace: "global" | "account", name: string): Buffer {
  const hex = utils.sha256.hash(`${namespace}:${name}`);
  return Buffer.from(hex, "hex").subarray(0, 8);
}

export const IX_DISCRIMINATOR = {
  makeOffer: disc("global", "make_offer"),
  takeOffer: disc("global", "take_offer"),
  refundOffer: disc("global", "refund_offer"),
};

export const ACCOUNT_DISCRIMINATOR = {
  Offer: disc("account", "Offer"),
};
