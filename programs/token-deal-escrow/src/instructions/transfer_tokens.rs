use anchor_lang::prelude::*;
use anchor_spl::token_interface::{
    Mint, TokenAccount, TokenInterface, TransferChecked, transfer_checked,
};
pub fn transfer_tokens<'info>(
    from: &InterfaceAccount<'info, TokenAccount>,
    to: &InterfaceAccount<'info, TokenAccount>,
    mint: &InterfaceAccount<'info, Mint>,
    authority: &AccountInfo<'info>,
    amount: u64,
    token_program: &Interface<'info, TokenInterface>,
    signing_seeds: Option<&[&[u8]]>,
) -> Result<()> {
    let transfer_accounts = TransferChecked {
        from: from.to_account_info(),
        mint: mint.to_account_info(),
        to: to.to_account_info(),
        authority: authority.to_account_info(),
    };
    let signer_seeds = signing_seeds.map(|seed| [seed]);
    transfer_checked(
        if let Some(seeds_arr) = signer_seeds.as_ref() {
            CpiContext::new_with_signer(token_program.key(), transfer_accounts, seeds_arr)
        } else {
            CpiContext::new(token_program.key(), transfer_accounts)
        },
        amount,
        mint.decimals,
    )
}
