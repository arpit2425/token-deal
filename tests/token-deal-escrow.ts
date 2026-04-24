import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  Keypair,
  PublicKey,
  LAMPORTS_PER_SOL,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createMint,
  createAccount,
  getOrCreateAssociatedTokenAccount,
  getAssociatedTokenAddressSync,
  mintTo,
} from "@solana/spl-token";
import { assert } from "chai";

import { TokenDealEscrow } from "../target/types/token_deal_escrow";

describe("token-deal-escrow", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.tokenDealEscrow as Program<TokenDealEscrow>;
  const payer = provider.wallet as anchor.Wallet;

  const maker = Keypair.generate();
  const taker = Keypair.generate();

  const runId = Date.now();
  const MAKE_OFFER_ID = new anchor.BN(runId);
  const REFUND_OFFER_ID = new anchor.BN(runId + 1);
  const OFFER_AMOUNT = new anchor.BN(100);
  const ASK_AMOUNT = new anchor.BN(10);
  const FUND_AMOUNT = 1_000_000;
  const SOL_PER_ACCOUNT = 0.5 * LAMPORTS_PER_SOL;

  let mintA: PublicKey;
  let mintB: PublicKey;
  let makerAtaA: PublicKey;
  let takerAtaAKp: Keypair;
  let takerAtaBKp: Keypair;
  let makerAtaKp: Keypair;

  const deriveOfferPda = (id: anchor.BN) =>
    PublicKey.findProgramAddressSync(
      [
        Buffer.from("offer"),
        maker.publicKey.toBuffer(),
        id.toArrayLike(Buffer, "le", 8),
      ],
      program.programId,
    )[0];

  const deriveVault = (offer: PublicKey) =>
    getAssociatedTokenAddressSync(mintA, offer, true, TOKEN_2022_PROGRAM_ID);

  const readBalance = async (address: PublicKey) => {
    try {
      const bal = await provider.connection.getTokenAccountBalance(address);
      return bal.value.amount;
    } catch {
      return "(closed/missing)";
    }
  };

  const logBalances = async (label: string) => {
    const [makerA, takerA, takerB, takerBalanceInMakerAta] = await Promise.all([
      readBalance(makerAtaA),
      readBalance(takerAtaAKp.publicKey),
      readBalance(takerAtaBKp.publicKey),
      readBalance(makerAtaKp.publicKey),
    ]);
    console.log(`\n  [balances after ${label}]`);
    console.log(`    maker  mintA: ${makerA}`);
    console.log(`    taker  mintA: ${takerA}`);
    console.log(`    taker  mintB: ${takerB}`);
    console.log(`    makerAta mintB (owned by taker): ${takerBalanceInMakerAta}`);
  };

  before("fund accounts, mints, token accounts", async () => {
    const fundTx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: maker.publicKey,
        lamports: SOL_PER_ACCOUNT,
      }),
      SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: taker.publicKey,
        lamports: SOL_PER_ACCOUNT,
      }),
    );
    await provider.sendAndConfirm(fundTx);

    mintA = await createMint(
      provider.connection,
      payer.payer,
      payer.publicKey,
      null,
      6,
      undefined,
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );
    mintB = await createMint(
      provider.connection,
      payer.payer,
      payer.publicKey,
      null,
      6,
      undefined,
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );

    const makerAtaAAcc = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      payer.payer,
      mintA,
      maker.publicKey,
      false,
      undefined,
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );
    makerAtaA = makerAtaAAcc.address;

    await mintTo(
      provider.connection,
      payer.payer,
      mintA,
      makerAtaA,
      payer.publicKey,
      FUND_AMOUNT,
      [],
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );

    takerAtaAKp = Keypair.generate();
    takerAtaBKp = Keypair.generate();
    makerAtaKp = Keypair.generate();

    await createAccount(
      provider.connection,
      payer.payer,
      mintA,
      taker.publicKey,
      takerAtaAKp,
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );
    await createAccount(
      provider.connection,
      payer.payer,
      mintB,
      taker.publicKey,
      takerAtaBKp,
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );
    await createAccount(
      provider.connection,
      payer.payer,
      mintB,
      taker.publicKey,
      makerAtaKp,
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );

    await mintTo(
      provider.connection,
      payer.payer,
      mintB,
      takerAtaBKp.publicKey,
      payer.publicKey,
      FUND_AMOUNT,
      [],
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );
  });

  it("make_offer: maker deposits tokenA into the vault", async () => {
    const offerPda = deriveOfferPda(MAKE_OFFER_ID);
    const vault = deriveVault(offerPda);

    await program.methods
      .makeOffer(MAKE_OFFER_ID, OFFER_AMOUNT, ASK_AMOUNT)
      .accounts({
        maker: maker.publicKey,
        tokenMintA: mintA,
        tokenMintB: mintB,
        makerTokenAccountA: makerAtaA,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
      })
      .signers([maker])
      .rpc();

    const vaultBal = await provider.connection.getTokenAccountBalance(vault);
    assert.equal(vaultBal.value.amount, OFFER_AMOUNT.toString());

    const makerBal = await provider.connection.getTokenAccountBalance(makerAtaA);
    assert.equal(
      makerBal.value.amount,
      (FUND_AMOUNT - OFFER_AMOUNT.toNumber()).toString(),
    );

    const offer = await program.account.offer.fetch(offerPda);
    assert.equal(offer.id.toString(), MAKE_OFFER_ID.toString());
    assert.equal(offer.maker.toBase58(), maker.publicKey.toBase58());
    assert.equal(offer.tokenMintA.toBase58(), mintA.toBase58());
    assert.equal(offer.tokenMintB.toBase58(), mintB.toBase58());
    assert.equal(offer.offerAmount.toString(), OFFER_AMOUNT.toString());
    assert.equal(offer.askAmount.toString(), ASK_AMOUNT.toString());

    console.log(`    vault  mintA: ${await readBalance(vault)}`);
    await logBalances("make_offer");
  });

  it("take_offer: taker pays tokenB, receives tokenA, offer closes", async () => {
    const offerPda = deriveOfferPda(MAKE_OFFER_ID);
    const vault = deriveVault(offerPda);

    await program.methods
      .takeOffer(MAKE_OFFER_ID)
      .accountsPartial({
        taker: taker.publicKey,
        maker: maker.publicKey,
        tokenMintA: mintA,
        tokenMintB: mintB,
        takerAta: takerAtaAKp.publicKey,
        takerAtaB: takerAtaBKp.publicKey,
        makerAta: makerAtaKp.publicKey,
        offer: offerPda,
        vault,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([taker, takerAtaAKp, takerAtaBKp, makerAtaKp])
      .rpc();

    const takerABal = await provider.connection.getTokenAccountBalance(
      takerAtaAKp.publicKey,
    );
    assert.equal(takerABal.value.amount, OFFER_AMOUNT.toString());

    const takerBBal = await provider.connection.getTokenAccountBalance(
      takerAtaBKp.publicKey,
    );
    assert.equal(
      takerBBal.value.amount,
      (FUND_AMOUNT - ASK_AMOUNT.toNumber()).toString(),
    );

    const makerAtaBal = await provider.connection.getTokenAccountBalance(
      makerAtaKp.publicKey,
    );
    assert.equal(makerAtaBal.value.amount, ASK_AMOUNT.toString());

    const vaultInfo = await provider.connection.getAccountInfo(vault);
    assert.isNull(vaultInfo, "vault should be closed after take_offer");

    const offerInfo = await provider.connection.getAccountInfo(offerPda);
    assert.isNull(offerInfo, "offer PDA should be closed after take_offer");

    console.log(`    vault  mintA: ${await readBalance(vault)}`);
    await logBalances("take_offer");
  });

  it("refund: maker cancels an offer and recovers tokenA", async () => {
    const offerPda = deriveOfferPda(REFUND_OFFER_ID);
    const vault = deriveVault(offerPda);

    await program.methods
      .makeOffer(REFUND_OFFER_ID, OFFER_AMOUNT, ASK_AMOUNT)
      .accounts({
        maker: maker.publicKey,
        tokenMintA: mintA,
        tokenMintB: mintB,
        makerTokenAccountA: makerAtaA,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
      })
      .signers([maker])
      .rpc();

    const balBefore = await provider.connection.getTokenAccountBalance(
      makerAtaA,
    );

    await program.methods
      .refund(REFUND_OFFER_ID)
      .accountsPartial({
        maker: maker.publicKey,
        tokenMintA: mintA,
        makerTokenAccountA: makerAtaA,
        offer: offerPda,
        vault,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([maker])
      .rpc();

    const balAfter = await provider.connection.getTokenAccountBalance(
      makerAtaA,
    );
    assert.equal(
      (
        Number(balAfter.value.amount) - Number(balBefore.value.amount)
      ).toString(),
      OFFER_AMOUNT.toString(),
    );

    console.log(`    vault  mintA: ${await readBalance(vault)}`);
    await logBalances("refund");
  });
});
