import {
  Connection,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import BN from "bn.js";
import { utils } from "@coral-xyz/anchor";
import { PROGRAM_ID } from "./constants";
import { IX_DISCRIMINATOR, ACCOUNT_DISCRIMINATOR } from "./discriminators";
import { decodeOffer, Offer } from "./offer";

export function deriveOfferPda(maker: PublicKey, id: BN): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("offer"), maker.toBuffer(), id.toArrayLike(Buffer, "le", 8)],
    PROGRAM_ID,
  );
}

function u64(value: BN | number | bigint): Buffer {
  return new BN(value.toString()).toArrayLike(Buffer, "le", 8);
}

function ix(
  keys: { pubkey: PublicKey; isSigner: boolean; isWritable: boolean }[],
  data: Buffer,
): TransactionInstruction {
  return new TransactionInstruction({ programId: PROGRAM_ID, keys, data });
}

export function buildMakeOfferIx(args: {
  maker: PublicKey;
  tokenMintA: PublicKey;
  tokenMintB: PublicKey;
  id: BN;
  tokenAOfferedAmount: BN;
  tokenBWantedAmount: BN;
}): TransactionInstruction {
  const { maker, tokenMintA, tokenMintB, id, tokenAOfferedAmount, tokenBWantedAmount } = args;
  const [offer] = deriveOfferPda(maker, id);
  const makerAtaA = getAssociatedTokenAddressSync(tokenMintA, maker);
  const vault = getAssociatedTokenAddressSync(tokenMintA, offer, true);

  const data = Buffer.concat([
    IX_DISCRIMINATOR.makeOffer,
    u64(id),
    u64(tokenAOfferedAmount),
    u64(tokenBWantedAmount),
  ]);

  return ix(
    [
      { pubkey: maker, isSigner: true, isWritable: true },
      { pubkey: tokenMintA, isSigner: false, isWritable: false },
      { pubkey: tokenMintB, isSigner: false, isWritable: false },
      { pubkey: makerAtaA, isSigner: false, isWritable: true },
      { pubkey: offer, isSigner: false, isWritable: true },
      { pubkey: vault, isSigner: false, isWritable: true },
      { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  );
}

export function buildTakeOfferIx(args: { taker: PublicKey; offer: Offer }): TransactionInstruction {
  const { taker, offer } = args;
  const { maker, tokenMintA, tokenMintB, publicKey: offerPda } = offer;

  const vault = getAssociatedTokenAddressSync(tokenMintA, offerPda, true);
  const takerAtaA = getAssociatedTokenAddressSync(tokenMintA, taker);
  const takerAtaB = getAssociatedTokenAddressSync(tokenMintB, taker);
  const makerAtaB = getAssociatedTokenAddressSync(tokenMintB, maker);

  const data = Buffer.concat([IX_DISCRIMINATOR.takeOffer]);

  return ix(
    [
      { pubkey: taker, isSigner: true, isWritable: true },
      { pubkey: maker, isSigner: false, isWritable: true },
      { pubkey: tokenMintA, isSigner: false, isWritable: false },
      { pubkey: tokenMintB, isSigner: false, isWritable: false },
      { pubkey: takerAtaA, isSigner: false, isWritable: true },
      { pubkey: takerAtaB, isSigner: false, isWritable: true },
      { pubkey: makerAtaB, isSigner: false, isWritable: true },
      { pubkey: offerPda, isSigner: false, isWritable: true },
      { pubkey: vault, isSigner: false, isWritable: true },
      { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  );
}

export function buildRefundOfferIx(args: { maker: PublicKey; offer: Offer }): TransactionInstruction {
  const { maker, offer } = args;
  const { tokenMintA, publicKey: offerPda } = offer;

  const makerAtaA = getAssociatedTokenAddressSync(tokenMintA, maker);
  const vault = getAssociatedTokenAddressSync(tokenMintA, offerPda, true);

  const data = Buffer.concat([IX_DISCRIMINATOR.refundOffer]);

  return ix(
    [
      { pubkey: maker, isSigner: true, isWritable: true },
      { pubkey: tokenMintA, isSigner: false, isWritable: false },
      { pubkey: makerAtaA, isSigner: false, isWritable: true },
      { pubkey: offerPda, isSigner: false, isWritable: true },
      { pubkey: vault, isSigner: false, isWritable: true },
      { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  );
}

export async function fetchAllOffers(connection: Connection): Promise<Offer[]> {
  const accounts = await connection.getProgramAccounts(PROGRAM_ID, {
    filters: [
      {
        memcmp: {
          offset: 0,
          bytes: utils.bytes.bs58.encode(ACCOUNT_DISCRIMINATOR.Offer),
        },
      },
    ],
  });

  const offers: Offer[] = [];
  for (const { pubkey, account } of accounts) {
    const decoded = decodeOffer(pubkey, account.data as Buffer);
    if (decoded) offers.push(decoded);
  }
  return offers;
}
