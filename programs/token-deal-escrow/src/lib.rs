use anchor_lang::prelude::*;

pub mod errors;
pub mod instructions;
pub mod states;

pub use states::*;

declare_id!("3XpRX8FsYXnz9XG2mQwLFandEnDSpgd1CWqGuV9K35ES");

#[program]
pub mod token_deal_escrow {
    use super::*;

    pub fn make_offer(
        ctx: Context<MakeOffer>,
        id: u64,
        token_a_offered_amount: u64,
        token_b_wanted_amount: u64,
    ) -> Result<()> {
        instructions::make_offer::handler(ctx, id, token_a_offered_amount, token_b_wanted_amount)
    }

    pub fn take_offer(ctx: Context<TakeOffer>, id: u64) -> Result<()> {
        instructions::take_offer::handler(ctx, id)
    }
    pub fn refund(ctx: Context<RefundOffer>, id: u64) -> Result<()> {
        instructions::refund::handler(ctx, id)
    }
}
