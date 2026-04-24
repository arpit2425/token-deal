use anchor_lang::prelude::*;
use anchor_spl::token_interface::{CloseAccount, close_account};

use crate::{
    errors::EscrowError, instructions::transfer_tokens::transfer_tokens, states::TakeOffer,
};

pub fn handler(ctx: Context<TakeOffer>, id: u64) -> Result<()> {
    require!(!ctx.accounts.offer.offer_closed, EscrowError::OfferClosed);
    transfer_tokens(
        &ctx.accounts.taker_ata_b,
        &ctx.accounts.maker_ata,
        &ctx.accounts.token_mint_b,
        &ctx.accounts.taker.to_account_info(),
        ctx.accounts.offer.ask_amount,
        &ctx.accounts.token_program,
        None,
    )?;
    let offer_id_bytes = id.to_le_bytes();
    let offer_account_seeds: &[&[u8]] = &[
        b"offer",
        &ctx.accounts.maker.key.as_ref(),
        &offer_id_bytes,
        &[ctx.accounts.offer.bump],
    ];
    let signer_seeds: &[&[&[u8]]] = &[offer_account_seeds];

    transfer_tokens(
        &ctx.accounts.vault,
        &ctx.accounts.taker_ata,
        &ctx.accounts.token_mint_a,
        &ctx.accounts.offer.to_account_info(),
        ctx.accounts.offer.offer_amount,
        &ctx.accounts.token_program,
        Some(offer_account_seeds),
    )?;

    close_account(CpiContext::new_with_signer(
        ctx.accounts.token_program.key(),
        CloseAccount {
            account: ctx.accounts.vault.to_account_info(),
            destination: ctx.accounts.maker.to_account_info(),
            authority: ctx.accounts.offer.to_account_info(),
        },
        signer_seeds,
    ))?;

    ctx.accounts.offer.offer_closed = true;
    Ok(())
}
