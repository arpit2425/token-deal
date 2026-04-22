# Token Deal Escrow — UI

Next.js UI for a token-for-token escrow on Solana:

- **Make offer** — deposit Token A into an escrow vault, state the amount of Token B you want.
- **Accept offer** — anyone can take the offer: they send Token B to the maker and receive Token A from the vault.
- **Withdraw** — the maker can refund Token A from the vault back to their wallet.

## Run

```bash
cd app
yarn install     # or npm install
cp .env.example .env.local
yarn dev
```

Open http://localhost:3000. Connect a Solana wallet (Phantom / Solflare). The default RPC is `http://127.0.0.1:8899` (local validator).

### Env

- `NEXT_PUBLIC_RPC_URL` — RPC endpoint
- `NEXT_PUBLIC_PROGRAM_ID` — deployed program ID (defaults to `Anchor.toml` value)

## Required on-chain program

> The repo's `programs/token-deal-escrow/src/lib.rs` is still the Anchor skeleton (`initialize` only). The UI calls three instructions that you need to implement on-chain before anything actually settles.

The UI assumes this Anchor shape:

### Accounts

```rust
#[account]
pub struct Offer {
    pub id: u64,
    pub maker: Pubkey,
    pub token_mint_a: Pubkey,
    pub token_mint_b: Pubkey,
    pub token_b_wanted_amount: u64,
    pub bump: u8,
}
```

PDA seeds: `[b"offer", maker.key().as_ref(), id.to_le_bytes().as_ref()]`
Vault: ATA of `token_mint_a` whose authority is the `offer` PDA.

### Instructions

| Name | Args | Accounts (order) |
| --- | --- | --- |
| `make_offer` | `id: u64`, `token_a_offered_amount: u64`, `token_b_wanted_amount: u64` | maker (signer, mut), token_mint_a, token_mint_b, maker_ata_a (mut), offer (mut, init), vault (mut, init), associated_token_program, token_program, system_program |
| `take_offer` | — | taker (signer, mut), maker (mut), token_mint_a, token_mint_b, taker_ata_a (mut), taker_ata_b (mut), maker_ata_b (mut), offer (mut, close=maker), vault (mut), associated_token_program, token_program, system_program |
| `refund_offer` | — | maker (signer, mut), token_mint_a, maker_ata_a (mut), offer (mut, close=maker), vault (mut), associated_token_program, token_program, system_program |

All token accounts use the classic SPL Token program (`TOKEN_PROGRAM_ID`). If you move to Token-2022, update `src/lib/program.ts` to pass the Token-2022 program id instead.

## Layout

```
src/
  app/            # Next.js app-router pages
  components/     # MakeOfferForm, OfferCard, OfferList
  hooks/          # useOffers (fetches all Offer PDAs)
  lib/
    constants.ts      # RPC + program id
    discriminators.ts # sha256("global:...") / sha256("account:...")
    offer.ts          # Offer struct + decoder
    program.ts        # make/take/refund ix builders, fetchAllOffers
    tx.ts             # send + confirm helper
```

Amounts everywhere are **raw token units** (no decimals applied). A mint with 6 decimals → `1 token = 1_000_000`.
