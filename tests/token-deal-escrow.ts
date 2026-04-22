import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { TokenDealEscrow } from "../target/types/token_deal_escrow";

describe("token-deal-escrow", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.tokenDealEscrow as Program<TokenDealEscrow>;

 
});
