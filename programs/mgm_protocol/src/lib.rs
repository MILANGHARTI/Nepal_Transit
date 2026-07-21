use anchor_lang::prelude::*;

mod errors;
mod rules;
mod state;

use errors::MgmError;
use rules::*;
use state::*;

declare_id!("5AXn9TTKMhbtwAMGqLDqWYeQKsqvCynY3CCpL3cVVzPg");

#[program]
pub mod mgm_protocol {
    use super::*;

    pub fn initialize_protocol(
        ctx: Context<InitializeProtocol>,
        minimum_verifier_count: u16,
        minimum_verification_weight: u64,
        claim_lifetime: i64,
    ) -> Result<()> {
        let config = new_protocol_config(
            ctx.accounts.authority.key(),
            minimum_verifier_count,
            minimum_verification_weight,
            claim_lifetime,
            ctx.bumps.protocol,
        )?;
        ctx.accounts.protocol.set_inner(config);

        emit!(ProtocolInitialized {
            authority: ctx.accounts.authority.key(),
            minimum_verifier_count,
            minimum_verification_weight,
            claim_lifetime,
        });
        Ok(())
    }

    pub fn set_protocol_paused(ctx: Context<SetProtocolPaused>, paused: bool) -> Result<()> {
        ctx.accounts.protocol.paused = paused;
        emit!(ProtocolPauseChanged { paused });
        Ok(())
    }

    pub fn initialize_profile(ctx: Context<InitializeProfile>) -> Result<()> {
        let wallet = ctx.accounts.wallet.key();
        ctx.accounts
            .profile
            .set_inner(new_profile(wallet, ctx.bumps.profile));
        emit!(ProfileInitialized { wallet });
        Ok(())
    }

    pub fn register_route(
        ctx: Context<RegisterRoute>,
        route_hash: [u8; 32],
        metadata_hash: [u8; 32],
    ) -> Result<()> {
        ctx.accounts
            .route
            .set_inner(new_route(route_hash, metadata_hash, ctx.bumps.route)?);
        emit!(RouteRegistered {
            route: ctx.accounts.route.key(),
            route_hash,
            metadata_hash,
        });
        Ok(())
    }

    pub fn create_claim(
        ctx: Context<CreateClaim>,
        claim_id: u64,
        claim_value: ClaimValue,
        payload_hash: [u8; 32],
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let claim = new_claim(
            &ctx.accounts.protocol,
            ctx.accounts.route.key(),
            ctx.accounts.submitter.key(),
            claim_id,
            claim_value,
            payload_hash,
            now,
            ctx.bumps.claim,
        )?;
        checked_increment(&mut ctx.accounts.submitter_profile.submitted_claim_count)?;
        ctx.accounts.claim.set_inner(claim);

        emit!(ClaimCreated {
            claim: ctx.accounts.claim.key(),
            route: ctx.accounts.route.key(),
            submitter: ctx.accounts.submitter.key(),
            claim_id,
            claim_type: ctx.accounts.claim.claim_type,
            expiry_timestamp: ctx.accounts.claim.expiry_timestamp,
        });
        Ok(())
    }

    pub fn verify_claim(ctx: Context<VerifyClaim>, choice: VerificationChoice) -> Result<()> {
        ensure_protocol_active(&ctx.accounts.protocol)?;
        let now = Clock::get()?.unix_timestamp;
        let weight = verification_weight(ctx.accounts.verifier_profile.reputation_score);
        record_verification(
            &mut ctx.accounts.claim,
            ctx.accounts.verifier.key(),
            choice,
            weight,
            now,
        )?;

        ctx.accounts.verification.set_inner(VerificationAccount {
            claim: ctx.accounts.claim.key(),
            verifier: ctx.accounts.verifier.key(),
            choice,
            verification_weight: weight,
            timestamp: now,
            bump: ctx.bumps.verification,
        });

        emit!(ClaimVerified {
            claim: ctx.accounts.claim.key(),
            verifier: ctx.accounts.verifier.key(),
            choice,
            weight,
            verification_count: ctx.accounts.claim.verification_count,
        });
        Ok(())
    }

    pub fn finalize_claim<'info>(
        ctx: Context<'_, '_, '_, 'info, FinalizeClaim<'info>>,
    ) -> Result<()> {
        let outcome = determine_outcome(&ctx.accounts.claim, &ctx.accounts.protocol)?;
        let records = ctx.accounts.claim.verifications.clone();
        require!(
            ctx.remaining_accounts.len() == records.len(),
            MgmError::MissingVerifierProfile
        );

        let now = Clock::get()?.unix_timestamp;
        apply_route_result(&mut ctx.accounts.route, &ctx.accounts.claim, outcome, now)?;
        apply_submitter_result(&mut ctx.accounts.submitter_profile, outcome)?;

        for (profile_info, record) in ctx.remaining_accounts.iter().zip(records.iter()) {
            require!(profile_info.is_writable, MgmError::ProfileNotWritable);
            require_keys_eq!(
                *profile_info.owner,
                crate::ID,
                MgmError::InvalidVerifierProfile
            );
            let (expected_profile, _) =
                Pubkey::find_program_address(&[PROFILE_SEED, record.verifier.as_ref()], &crate::ID);
            require_keys_eq!(
                expected_profile,
                *profile_info.key,
                MgmError::InvalidVerifierProfile
            );

            let mut data = profile_info.try_borrow_mut_data()?;
            let mut source: &[u8] = &data;
            let mut profile = ContributorProfile::try_deserialize(&mut source)?;
            require_keys_eq!(
                profile.wallet,
                record.verifier,
                MgmError::InvalidVerifierProfile
            );
            apply_verifier_result(&mut profile, record.choice, outcome)?;
            let mut destination: &mut [u8] = &mut data;
            profile.try_serialize(&mut destination)?;
        }

        ctx.accounts.claim.status = outcome;
        emit!(ClaimFinalized {
            claim: ctx.accounts.claim.key(),
            route: ctx.accounts.route.key(),
            status: outcome,
            confirmation_weight: ctx.accounts.claim.confirmation_weight,
            challenge_weight: ctx.accounts.claim.challenge_weight,
            verification_count: ctx.accounts.claim.verification_count,
        });
        Ok(())
    }

    pub fn propose_native_route(
        ctx: Context<ProposeNativeRoute>,
        proposal_id: u64,
        route_hash: [u8; 32],
        travel_mode: TravelMode,
        payload_version: u8,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let proposal = new_native_route_proposal(
            &ctx.accounts.protocol,
            ctx.accounts.submitter.key(),
            proposal_id,
            route_hash,
            travel_mode,
            payload_version,
            now,
            ctx.bumps.proposal,
        )?;
        checked_increment(&mut ctx.accounts.submitter_profile.submitted_claim_count)?;
        ctx.accounts.proposal.set_inner(proposal);

        emit!(NativeRouteProposed {
            proposal: ctx.accounts.proposal.key(),
            submitter: ctx.accounts.submitter.key(),
            proposal_id,
            route_hash,
            travel_mode,
            payload_version,
            expiry_timestamp: ctx.accounts.proposal.expiry_timestamp,
        });
        Ok(())
    }

    pub fn verify_native_route(
        ctx: Context<VerifyNativeRoute>,
        choice: VerificationChoice,
    ) -> Result<()> {
        ensure_protocol_active(&ctx.accounts.protocol)?;
        let now = Clock::get()?.unix_timestamp;
        let weight = verification_weight(ctx.accounts.verifier_profile.reputation_score);
        record_native_route_verification(
            &mut ctx.accounts.proposal,
            ctx.accounts.verifier.key(),
            choice,
            weight,
            now,
        )?;
        ctx.accounts
            .verification
            .set_inner(NativeRouteVerificationAccount {
                proposal: ctx.accounts.proposal.key(),
                verifier: ctx.accounts.verifier.key(),
                choice,
                verification_weight: weight,
                timestamp: now,
                bump: ctx.bumps.verification,
            });

        emit!(NativeRouteVerified {
            proposal: ctx.accounts.proposal.key(),
            verifier: ctx.accounts.verifier.key(),
            choice,
            weight,
            verification_count: ctx.accounts.proposal.verification_count,
        });
        Ok(())
    }

    pub fn finalize_native_route<'info>(
        ctx: Context<'_, '_, '_, 'info, FinalizeNativeRoute<'info>>,
    ) -> Result<()> {
        let outcome =
            determine_native_route_outcome(&ctx.accounts.proposal, &ctx.accounts.protocol)?;
        let records = ctx.accounts.proposal.verifications.clone();
        require!(
            ctx.remaining_accounts.len() == records.len(),
            MgmError::MissingVerifierProfile
        );
        apply_native_route_submitter_result(&mut ctx.accounts.submitter_profile, outcome)?;

        for (profile_info, record) in ctx.remaining_accounts.iter().zip(records.iter()) {
            require!(profile_info.is_writable, MgmError::ProfileNotWritable);
            require_keys_eq!(
                *profile_info.owner,
                crate::ID,
                MgmError::InvalidVerifierProfile
            );
            let (expected_profile, _) =
                Pubkey::find_program_address(&[PROFILE_SEED, record.verifier.as_ref()], &crate::ID);
            require_keys_eq!(
                expected_profile,
                *profile_info.key,
                MgmError::InvalidVerifierProfile
            );
            let mut data = profile_info.try_borrow_mut_data()?;
            let mut source: &[u8] = &data;
            let mut profile = ContributorProfile::try_deserialize(&mut source)?;
            require_keys_eq!(
                profile.wallet,
                record.verifier,
                MgmError::InvalidVerifierProfile
            );
            apply_native_route_verifier_result(&mut profile, record.choice, outcome)?;
            let mut destination: &mut [u8] = &mut data;
            profile.try_serialize(&mut destination)?;
        }

        ctx.accounts.proposal.status = outcome;
        emit!(NativeRouteFinalized {
            proposal: ctx.accounts.proposal.key(),
            status: outcome,
            confirmation_weight: ctx.accounts.proposal.confirmation_weight,
            challenge_weight: ctx.accounts.proposal.challenge_weight,
            verification_count: ctx.accounts.proposal.verification_count,
        });
        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeProtocol<'info> {
    #[account(
        init,
        payer = authority,
        space = ProtocolConfig::SPACE,
        seeds = [PROTOCOL_SEED],
        bump
    )]
    pub protocol: Account<'info, ProtocolConfig>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SetProtocolPaused<'info> {
    #[account(
        mut,
        seeds = [PROTOCOL_SEED],
        bump = protocol.bump,
        has_one = authority @ MgmError::AccountMismatch
    )]
    pub protocol: Account<'info, ProtocolConfig>,
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct InitializeProfile<'info> {
    #[account(
        init,
        payer = wallet,
        space = ContributorProfile::SPACE,
        seeds = [PROFILE_SEED, wallet.key().as_ref()],
        bump
    )]
    pub profile: Account<'info, ContributorProfile>,
    #[account(mut)]
    pub wallet: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(route_hash: [u8; 32])]
pub struct RegisterRoute<'info> {
    #[account(
        seeds = [PROTOCOL_SEED],
        bump = protocol.bump,
        has_one = authority @ MgmError::AccountMismatch
    )]
    pub protocol: Account<'info, ProtocolConfig>,
    #[account(
        init,
        payer = authority,
        space = RouteAccount::SPACE,
        seeds = [ROUTE_SEED, route_hash.as_ref()],
        bump
    )]
    pub route: Account<'info, RouteAccount>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(claim_id: u64)]
pub struct CreateClaim<'info> {
    #[account(seeds = [PROTOCOL_SEED], bump = protocol.bump)]
    pub protocol: Account<'info, ProtocolConfig>,
    #[account(seeds = [ROUTE_SEED, route.route_hash.as_ref()], bump = route.bump)]
    pub route: Account<'info, RouteAccount>,
    #[account(
        mut,
        seeds = [PROFILE_SEED, submitter.key().as_ref()],
        bump = submitter_profile.bump,
        constraint = submitter_profile.wallet == submitter.key() @ MgmError::AccountMismatch
    )]
    pub submitter_profile: Account<'info, ContributorProfile>,
    #[account(
        init,
        payer = submitter,
        space = ClaimAccount::SPACE,
        seeds = [
            CLAIM_SEED,
            route.key().as_ref(),
            submitter.key().as_ref(),
            claim_id.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub claim: Account<'info, ClaimAccount>,
    #[account(mut)]
    pub submitter: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct VerifyClaim<'info> {
    #[account(seeds = [PROTOCOL_SEED], bump = protocol.bump)]
    pub protocol: Account<'info, ProtocolConfig>,
    #[account(
        mut,
        seeds = [
            CLAIM_SEED,
            claim.route.as_ref(),
            claim.submitter.as_ref(),
            claim.claim_id.to_le_bytes().as_ref()
        ],
        bump = claim.bump
    )]
    pub claim: Account<'info, ClaimAccount>,
    #[account(
        seeds = [PROFILE_SEED, verifier.key().as_ref()],
        bump = verifier_profile.bump,
        constraint = verifier_profile.wallet == verifier.key() @ MgmError::AccountMismatch
    )]
    pub verifier_profile: Account<'info, ContributorProfile>,
    #[account(
        init,
        payer = verifier,
        space = VerificationAccount::SPACE,
        seeds = [VERIFICATION_SEED, claim.key().as_ref(), verifier.key().as_ref()],
        bump
    )]
    pub verification: Account<'info, VerificationAccount>,
    #[account(mut)]
    pub verifier: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct FinalizeClaim<'info> {
    #[account(seeds = [PROTOCOL_SEED], bump = protocol.bump)]
    pub protocol: Account<'info, ProtocolConfig>,
    #[account(
        mut,
        seeds = [ROUTE_SEED, route.route_hash.as_ref()],
        bump = route.bump,
        constraint = claim.route == route.key() @ MgmError::AccountMismatch
    )]
    pub route: Account<'info, RouteAccount>,
    #[account(
        mut,
        seeds = [
            CLAIM_SEED,
            route.key().as_ref(),
            claim.submitter.as_ref(),
            claim.claim_id.to_le_bytes().as_ref()
        ],
        bump = claim.bump
    )]
    pub claim: Account<'info, ClaimAccount>,
    #[account(
        mut,
        seeds = [PROFILE_SEED, claim.submitter.as_ref()],
        bump = submitter_profile.bump,
        constraint = submitter_profile.wallet == claim.submitter @ MgmError::AccountMismatch
    )]
    pub submitter_profile: Account<'info, ContributorProfile>,
    pub finalizer: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(proposal_id: u64)]
pub struct ProposeNativeRoute<'info> {
    #[account(seeds = [PROTOCOL_SEED], bump = protocol.bump)]
    pub protocol: Account<'info, ProtocolConfig>,
    #[account(
        mut,
        seeds = [PROFILE_SEED, submitter.key().as_ref()],
        bump = submitter_profile.bump,
        constraint = submitter_profile.wallet == submitter.key() @ MgmError::AccountMismatch
    )]
    pub submitter_profile: Account<'info, ContributorProfile>,
    #[account(
        init,
        payer = submitter,
        space = NativeRouteProposal::SPACE,
        seeds = [
            NATIVE_ROUTE_PROPOSAL_SEED,
            submitter.key().as_ref(),
            proposal_id.to_le_bytes().as_ref()
        ],
        bump
    )]
    pub proposal: Account<'info, NativeRouteProposal>,
    #[account(mut)]
    pub submitter: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct VerifyNativeRoute<'info> {
    #[account(seeds = [PROTOCOL_SEED], bump = protocol.bump)]
    pub protocol: Account<'info, ProtocolConfig>,
    #[account(
        mut,
        seeds = [
            NATIVE_ROUTE_PROPOSAL_SEED,
            proposal.submitter.as_ref(),
            proposal.proposal_id.to_le_bytes().as_ref()
        ],
        bump = proposal.bump
    )]
    pub proposal: Account<'info, NativeRouteProposal>,
    #[account(
        seeds = [PROFILE_SEED, verifier.key().as_ref()],
        bump = verifier_profile.bump,
        constraint = verifier_profile.wallet == verifier.key() @ MgmError::AccountMismatch
    )]
    pub verifier_profile: Account<'info, ContributorProfile>,
    #[account(
        init,
        payer = verifier,
        space = NativeRouteVerificationAccount::SPACE,
        seeds = [
            NATIVE_ROUTE_VERIFICATION_SEED,
            proposal.key().as_ref(),
            verifier.key().as_ref()
        ],
        bump
    )]
    pub verification: Account<'info, NativeRouteVerificationAccount>,
    #[account(mut)]
    pub verifier: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct FinalizeNativeRoute<'info> {
    #[account(seeds = [PROTOCOL_SEED], bump = protocol.bump)]
    pub protocol: Account<'info, ProtocolConfig>,
    #[account(
        mut,
        seeds = [
            NATIVE_ROUTE_PROPOSAL_SEED,
            proposal.submitter.as_ref(),
            proposal.proposal_id.to_le_bytes().as_ref()
        ],
        bump = proposal.bump
    )]
    pub proposal: Account<'info, NativeRouteProposal>,
    #[account(
        mut,
        seeds = [PROFILE_SEED, proposal.submitter.as_ref()],
        bump = submitter_profile.bump,
        constraint = submitter_profile.wallet == proposal.submitter @ MgmError::AccountMismatch
    )]
    pub submitter_profile: Account<'info, ContributorProfile>,
    pub finalizer: Signer<'info>,
}
