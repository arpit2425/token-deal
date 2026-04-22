use anchor_lang::prelude::*;

pub mod errors;
pub mod instructions;
pub mod states;

pub use states::make_offer::*;

declare_id!("GLbB9MWbeiVQn6hVkQB9ekh4aWUv3ULLcuB6weS9zxqB");

#[program]
pub mod token_deal_escrow {
    use super::*;
    use crate::instructions::make_offer::handler;
    use crate::states::make_offer::MakeOffer;

    pub fn make_offer(
        ctx: Context<MakeOffer>,
        id: u64,
        token_a_offered_amount: u64,
        token_b_wanted_amount: u64,
    ) -> Result<()> {
        handler(ctx, id, token_a_offered_amount, token_b_wanted_amount)
    }
}
