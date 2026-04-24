import { Connection, PublicKey } from "@solana/web3.js";
import { WalletContextState } from "@solana/wallet-adapter-react";
import BN from "bn.js";
import { buildMakeOfferIx, resolveTokenProgram } from "@/lib/program";
import { sendIx } from "@/lib/tx";
import { getMintDecimals, parseAmount } from "@/lib/amount";

export type MakeOfferInput = {
  tokenMintA: string;
  tokenMintB: string;
  offeredAmount: string;
  wantedAmount: string;
};

export type MakeOfferResult = {
  signature: string;
  offerId: BN;
};

export async function makeOffer(
  connection: Connection,
  wallet: WalletContextState,
  input: MakeOfferInput,
): Promise<MakeOfferResult> {
  if (!wallet.publicKey) {
    throw new Error("Wallet not connected");
  }

  const tokenMintA = new PublicKey(input.tokenMintA);
  const tokenMintB = new PublicKey(input.tokenMintB);
  if (tokenMintA.equals(tokenMintB)) {
    throw new Error("Token A and Token B mints must differ");
  }

  const tokenProgram = await resolveTokenProgram(connection, tokenMintA);
  const tokenProgramB = await resolveTokenProgram(connection, tokenMintB);
  if (!tokenProgram.equals(tokenProgramB)) {
    throw new Error(
      "Token A and Token B must use the same token program (both SPL or both Token-2022)",
    );
  }

  const [decimalsA, decimalsB] = await Promise.all([
    getMintDecimals(connection, tokenMintA),
    getMintDecimals(connection, tokenMintB),
  ]);

  const tokenAOfferedAmount = parseAmount(input.offeredAmount, decimalsA);
  const tokenBWantedAmount = parseAmount(input.wantedAmount, decimalsB);
  if (tokenAOfferedAmount.lten(0)) {
    throw new Error("Offered amount must be greater than zero");
  }
  if (tokenBWantedAmount.lten(0)) {
    throw new Error("Wanted amount must be greater than zero");
  }

  const offerId = new BN(Date.now());

  const ix = buildMakeOfferIx({
    maker: wallet.publicKey,
    tokenMintA,
    tokenMintB,
    id: offerId,
    tokenAOfferedAmount,
    tokenBWantedAmount,
    tokenProgram,
  });

  const signature = await sendIx(connection, wallet, [ix]);
  return { signature, offerId };
}
