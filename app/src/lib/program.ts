import {
  Connection,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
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

export async function resolveTokenProgram(
  connection: Connection,
  mint: PublicKey,
): Promise<PublicKey> {
  const info = await connection.getAccountInfo(mint);
  if (!info) throw new Error(`Mint ${mint.toBase58()} not found on cluster`);
  if (info.owner.equals(TOKEN_2022_PROGRAM_ID)) return TOKEN_2022_PROGRAM_ID;
  if (info.owner.equals(TOKEN_PROGRAM_ID)) return TOKEN_PROGRAM_ID;
  throw new Error(
    `Mint ${mint.toBase58()} is owned by ${info.owner.toBase58()}, not a recognized token program`,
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
  tokenProgram: PublicKey;
}): TransactionInstruction {
  const {
    maker,
    tokenMintA,
    tokenMintB,
    id,
    tokenAOfferedAmount,
    tokenBWantedAmount,
    tokenProgram,
  } = args;
  const [offer] = deriveOfferPda(maker, id);
  const makerAtaA = getAssociatedTokenAddressSync(
    tokenMintA,
    maker,
    false,
    tokenProgram,
  );
  const vault = getAssociatedTokenAddressSync(
    tokenMintA,
    offer,
    true,
    tokenProgram,
  );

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
      { pubkey: tokenProgram, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  );
}

export function buildTakeOfferIx(args: {
  taker: PublicKey;
  offer: Offer;
  tokenProgram: PublicKey;
}): TransactionInstruction {
  const { taker, offer, tokenProgram } = args;
  const { maker, tokenMintA, tokenMintB, publicKey: offerPda } = offer;

  const vault = getAssociatedTokenAddressSync(
    tokenMintA,
    offerPda,
    true,
    tokenProgram,
  );
  const takerAtaA = getAssociatedTokenAddressSync(
    tokenMintA,
    taker,
    false,
    tokenProgram,
  );
  const takerAtaB = getAssociatedTokenAddressSync(
    tokenMintB,
    taker,
    false,
    tokenProgram,
  );
  const makerAtaB = getAssociatedTokenAddressSync(
    tokenMintB,
    maker,
    false,
    tokenProgram,
  );

  const data = Buffer.concat([IX_DISCRIMINATOR.takeOffer, u64(offer.id)]);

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
      { pubkey: tokenProgram, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  );
}

export function buildRefundOfferIx(args: {
  maker: PublicKey;
  offer: Offer;
  tokenProgram: PublicKey;
}): TransactionInstruction {
  const { maker, offer, tokenProgram } = args;
  const { tokenMintA, publicKey: offerPda } = offer;

  const makerAtaA = getAssociatedTokenAddressSync(
    tokenMintA,
    maker,
    false,
    tokenProgram,
  );
  const vault = getAssociatedTokenAddressSync(
    tokenMintA,
    offerPda,
    true,
    tokenProgram,
  );

  const data = Buffer.concat([IX_DISCRIMINATOR.refundOffer, u64(offer.id)]);

  return ix(
    [
      { pubkey: maker, isSigner: true, isWritable: true },
      { pubkey: tokenMintA, isSigner: false, isWritable: false },
      { pubkey: makerAtaA, isSigner: false, isWritable: true },
      { pubkey: offerPda, isSigner: false, isWritable: true },
      { pubkey: vault, isSigner: false, isWritable: true },
      { pubkey: tokenProgram, isSigner: false, isWritable: false },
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
  console.log("offer raw",accounts) 
  for (const { pubkey, account } of accounts) {
    const decoded = decodeOffer(pubkey, account.data as Buffer);
    if (decoded) offers.push(decoded);
  }
  return offers;
}
