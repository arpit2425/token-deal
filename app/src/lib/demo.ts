import { PublicKey } from "@solana/web3.js";
import BN from "bn.js";
import { Offer } from "./offer";

function pk(seed: string): PublicKey {
  const bytes = new Uint8Array(32);
  for (let i = 0; i < seed.length && i < 32; i++) bytes[i] = seed.charCodeAt(i);
  return new PublicKey(bytes);
}

export const DEMO_MAKER_SELF = pk("demo-maker-self-wallet-pubkey-xxx");

export const DEMO_OFFERS: Offer[] = [
  {
    publicKey: pk("demo-offer-1-pda-address-xxxxxxx"),
    id: new BN(1),
    maker: pk("demo-maker-alice-pubkey-xxxxxxxx"),
    tokenMintA: pk("usdc-demo-mint-pubkey-xxxxxxxxxx"),
    tokenMintB: pk("sol-demo-mint-pubkey-xxxxxxxxxxx"),
    offerAmount: new BN("1000000000"),
    tokenBWantedAmount: new BN("500000000"),
    offerClosed: false,
    bump: 255,
  },
  {
    publicKey: pk("demo-offer-2-pda-address-xxxxxxx"),
    id: new BN(2),
    maker: DEMO_MAKER_SELF,
    tokenMintA: pk("bonk-demo-mint-pubkey-xxxxxxxxxx"),
    tokenMintB: pk("usdc-demo-mint-pubkey-xxxxxxxxxx"),
    offerAmount: new BN("50000000"),
    tokenBWantedAmount: new BN("25000000"),
    offerClosed: false,
    bump: 254,
  },
  {
    publicKey: pk("demo-offer-3-pda-address-xxxxxxx"),
    id: new BN(3),
    maker: pk("demo-maker-carol-pubkey-xxxxxxxx"),
    tokenMintA: pk("jup-demo-mint-pubkey-xxxxxxxxxxx"),
    tokenMintB: pk("usdt-demo-mint-pubkey-xxxxxxxxx"),
    offerAmount: new BN("2500000000"),
    tokenBWantedAmount: new BN("1250000000"),
    offerClosed: false,
    bump: 253,
  },
  {
    publicKey: pk("demo-offer-4-pda-address-xxxxxxx"),
    id: new BN(4),
    maker: pk("demo-maker-dave-pubkey-xxxxxxxxx"),
    tokenMintA: pk("wif-demo-mint-pubkey-xxxxxxxxxxx"),
    tokenMintB: pk("sol-demo-mint-pubkey-xxxxxxxxxxx"),
    offerAmount: new BN("200000000"),
    tokenBWantedAmount: new BN("100000000"),
    offerClosed: false,
    bump: 252,
  },
];

export function isDemoOffer(offer: Offer): boolean {
  return DEMO_OFFERS.some((d) => d.publicKey.equals(offer.publicKey));
}
