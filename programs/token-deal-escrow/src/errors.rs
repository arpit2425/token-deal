use anchor_lang::prelude::*;

#[error_code]
pub enum EscrowError {
    #[msg("Offered amount must be greater than zero")]
    ZeroOfferedAmount,
    #[msg("Wanted amount must be greater than zero")]
    ZeroWantedAmount,
    #[msg("Offered mint and wanted mint must differ")]
    SameMint,
    #[msg("Offered closed")]
    OfferClosed,
}
