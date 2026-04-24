use anchor_lang::prelude::*;

use crate::errors::EscrowError;
use crate::instructions::transfer_tokens::transfer_tokens;
use crate::states::make_offer::MakeOffer;
use crate::states::offer::Offer;

pub fn handler(
    ctx: Context<MakeOffer>,
    id: u64,
    token_a_offered_amount: u64,
    token_b_wanted_amount: u64,
) -> Result<()> {
    require!(token_a_offered_amount > 0, EscrowError::ZeroOfferedAmount);
    require!(token_b_wanted_amount > 0, EscrowError::ZeroWantedAmount);
    require_keys_neq!(
        ctx.accounts.token_mint_a.key(),
        ctx.accounts.token_mint_b.key(),
        EscrowError::SameMint
    );

    transfer_tokens(
        &ctx.accounts.maker_token_account_a,
        &ctx.accounts.vault,
        &ctx.accounts.token_mint_a,
        &ctx.accounts.maker,
        token_a_offered_amount,
        &ctx.accounts.token_program,
        None,
    )?;

    ctx.accounts.offer.set_inner(Offer {
        id,
        maker: ctx.accounts.maker.key(),
        token_mint_a: ctx.accounts.token_mint_a.key(),
        token_mint_b: ctx.accounts.token_mint_b.key(),
        offer_amount: token_a_offered_amount,
        ask_amount: token_b_wanted_amount,
        bump: ctx.bumps.offer,
        offer_closed:false
    });

    Ok(())
}
