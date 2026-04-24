use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct Offer {
    pub id: u64,
    pub token_mint_a: Pubkey,
    pub token_mint_b: Pubkey,
    pub maker: Pubkey,
    pub bump: u8,
    pub offer_amount: u64,
    pub ask_amount: u64,
    pub offer_closed:bool,
}
