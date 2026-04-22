import { Account } from './../node_modules/@solana/spl-token/lib/types/state/account.d';
import { PublicKey } from '@solana/web3.js';
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  getOrCreateAssociatedTokenAccount,
  TOKEN_2022_PROGRAM_ID,
  createMint,
  mintTo
} from "@solana/spl-token";import * as anchor from "@coral-xyz/anchor";
import { Program, SystemProgram } from "@coral-xyz/anchor";

import { TokenDealEscrow } from "../target/types/token_deal_escrow";

describe("token-deal-escrow", () => {
  // Configure the client to use the local cluster.
 const provider = anchor.AnchorProvider.local("http://localhost:8899")
  anchor.setProvider(provider)
  const program = anchor.workspace.tokenDealEscrow as Program<TokenDealEscrow>;
  const id=2;
  let mintA:PublicKey,mintB:PublicKey,ataA:Account,ataB;
  it("setup + mint", async()=>{
    const payer = provider.wallet as anchor.Wallet;
      // --- 1. Create Mint A ---
   mintA = await createMint(
    provider.connection,
    payer.payer,
    payer.publicKey, // mint authority
    null,            // freeze authority
    6,               // decimals
    undefined,
    undefined,
    TOKEN_2022_PROGRAM_ID
  );
        // --- 1. Create Mint A ---
   mintB = await createMint(
    provider.connection,
    payer.payer,
    payer.publicKey, // mint authority
    null,            // freeze authority
    6,               // decimals
    undefined,
    undefined,
    TOKEN_2022_PROGRAM_ID
  );

  console.log("Mint A:", mintA.toBase58());
  console.log("Mint B:", mintB.toBase58());

  // --- 3. Create ATA for Mint A ---
   ataA = await getOrCreateAssociatedTokenAccount(
    provider.connection,
    payer.payer,
    mintA,
    payer.publicKey,
    false,
    undefined,
    undefined,
    TOKEN_2022_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  // --- 4. Create ATA for Mint B ---
 ataB = await getOrCreateAssociatedTokenAccount(
    provider.connection,
    payer.payer,
    mintB,
    payer.publicKey,
    false,
    undefined,
    undefined,
    TOKEN_2022_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  console.log("ATA A:", ataA.address.toBase58());
  console.log("ATA B:", ataB.address.toBase58());
    // --- 5. Mint Tokens ---
  await mintTo(
    provider.connection,
    payer.payer,
    mintA,
    ataA.address,
    payer.publicKey,
    1_000_000_000, // 1000 tokens (6 decimals)
    [],
    undefined,
    TOKEN_2022_PROGRAM_ID
  );

  await mintTo(
    provider.connection,
    payer.payer,
    mintB,
    ataB.address,
    payer.publicKey,
    1_000_000_000,
    [],
    undefined,
    TOKEN_2022_PROGRAM_ID
  );

  console.log("Minted tokens to ATAs");

  // OPTIONAL: store for reuse in next test
  // (global as any).mintA = mintA;
  // (global as any).mintB = mintB;


  })
  it("make offer ",async ()=>{
     const creator = provider.wallet
     const token_a_offered_amount=new anchor.BN(100);
     const token_b_wanted_amount=new anchor.BN(10);
    //  const mintA=new PublicKey("6qqnK22A5bSe87GG8HxpQBeBw4QcL5aJYusn4QZDrgKk");
    //  const mintB=new PublicKey("CXk2AMBfi3TwaEL2468s6zP8xq9NxTXjp9gjMgzeUynM");
      const [offerPda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("offer"),
        creator.publicKey.toBuffer(),
        new anchor.BN(id).toArrayLike(Buffer, "le", 8),
      ],
      program.programId
    );
    console.log("mintA",mintA as PublicKey)
      console.log("offerPda",offerPda)
     const vault = getAssociatedTokenAddressSync(
      mintA as PublicKey,
      offerPda,
      true,
      TOKEN_2022_PROGRAM_ID
    );
    //  const makerAta = getAssociatedTokenAddressSync(
    //    mintA,
    //     creator.publicKey,
    //     false,
    //     TOKEN_2022_PROGRAM_ID
    //   );
    //   console.log("makerAta",makerAta)

     const tx=await program.methods.makeOffer(new anchor.BN(id), new anchor.BN(100), new anchor.BN(10)).accounts({
        maker:creator.publicKey,
        tokenMintA: mintA,
        tokenMintB:mintB,
        makerTokenAccountA: ataA.address,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
     }).rpc();
     console.log(`tx`,tx)
     const makerBalance = await provider.connection.getTokenAccountBalance(ataA.address);
console.log("Maker ATA balance:", makerBalance.value.uiAmount);

const vaultBalance = await provider.connection.getTokenAccountBalance(vault);
console.log("Vault balance:", vaultBalance.value.uiAmount);
     
     

  });
});
