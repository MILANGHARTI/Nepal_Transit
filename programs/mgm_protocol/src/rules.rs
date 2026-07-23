use anchor_lang::prelude::*;

use crate::errors::MgmError;
use crate::state::*;

pub fn new_protocol_config(
    authority: Pubkey,
    minimum_verifier_count: u16,
    minimum_verification_weight: u64,
    claim_lifetime: i64,
    bump: u8,
) -> Result<ProtocolConfig> {
    require!(
        (MIN_VERIFIERS..=MAX_VERIFICATIONS).contains(&minimum_verifier_count),
        MgmError::InvalidVerifierCount
    );
    require!(
        (1..=MAX_TOTAL_VERIFICATION_WEIGHT).contains(&minimum_verification_weight),
        MgmError::InvalidVerificationWeight
    );
    require!(
        (MIN_CLAIM_LIFETIME..=MAX_CLAIM_LIFETIME).contains(&claim_lifetime),
        MgmError::InvalidClaimLifetime
    );

    Ok(ProtocolConfig {
        authority,
        minimum_verifier_count,
        minimum_verification_weight,
        claim_lifetime,
        paused: false,
        bump,
    })
}

pub fn new_profile(wallet: Pubkey, bump: u8) -> ContributorProfile {
    ContributorProfile {
        wallet,
        reputation_score: STARTING_REPUTATION,
        submitted_claim_count: 0,
        accepted_claim_count: 0,
        rejected_claim_count: 0,
        correct_verification_count: 0,
        incorrect_verification_count: 0,
        bump,
    }
}

pub fn new_route(route_hash: [u8; 32], metadata_hash: [u8; 32], bump: u8) -> Result<RouteAccount> {
    require_nonzero_hash(&route_hash)?;
    require_nonzero_hash(&metadata_hash)?;

    Ok(RouteAccount {
        route_hash,
        metadata_hash,
        accepted_claim_count: 0,
        rejected_claim_count: 0,
        latest_verified_fare: 0,
        route_status: RouteStatus::Unknown,
        confidence: 0,
        last_verified_timestamp: 0,
        bump,
    })
}

#[allow(clippy::too_many_arguments)]
pub fn new_claim(
    protocol: &ProtocolConfig,
    route: Pubkey,
    submitter: Pubkey,
    claim_id: u64,
    claim_value: ClaimValue,
    payload_hash: [u8; 32],
    now: i64,
    bump: u8,
) -> Result<ClaimAccount> {
    ensure_protocol_active(protocol)?;
    validate_claim_value(&claim_value)?;
    require_nonzero_hash(&payload_hash)?;
    let expiry_timestamp = now
        .checked_add(protocol.claim_lifetime)
        .ok_or(MgmError::ArithmeticOverflow)?;

    Ok(ClaimAccount {
        route,
        submitter,
        claim_id,
        claim_type: claim_value.claim_type(),
        claim_value,
        payload_hash,
        confirmation_weight: 0,
        challenge_weight: 0,
        verification_count: 0,
        status: ClaimStatus::Pending,
        creation_timestamp: now,
        expiry_timestamp,
        verifications: Vec::new(),
        bump,
    })
}

#[allow(clippy::too_many_arguments)]
pub fn new_native_route_proposal(
    protocol: &ProtocolConfig,
    submitter: Pubkey,
    proposal_id: u64,
    route_hash: [u8; 32],
    travel_mode: TravelMode,
    payload_version: u8,
    now: i64,
    bump: u8,
) -> Result<NativeRouteProposal> {
    ensure_protocol_active(protocol)?;
    require_nonzero_hash(&route_hash)?;
    require!(
        matches!(payload_version, 1 | 2),
        MgmError::InvalidNativeRoutePayloadVersion
    );
    let expiry_timestamp = now
        .checked_add(protocol.claim_lifetime)
        .ok_or(MgmError::ArithmeticOverflow)?;

    Ok(NativeRouteProposal {
        submitter,
        proposal_id,
        route_hash,
        travel_mode,
        payload_version,
        confirmation_weight: 0,
        challenge_weight: 0,
        verification_count: 0,
        status: NativeRouteProposalStatus::Pending,
        creation_timestamp: now,
        expiry_timestamp,
        verifications: Vec::new(),
        bump,
    })
}

pub fn ensure_protocol_active(protocol: &ProtocolConfig) -> Result<()> {
    require!(!protocol.paused, MgmError::ProtocolPaused);
    Ok(())
}

pub fn validate_claim_value(claim_value: &ClaimValue) -> Result<()> {
    match claim_value {
        ClaimValue::FareChange { amount_paisa } => {
            require!(
                *amount_paisa > 0 && *amount_paisa <= MAX_FARE_PAISA,
                MgmError::InvalidClaimValue
            );
        }
        ClaimValue::StopChange { stop_hash, .. } => require_nonzero_hash(stop_hash)?,
        ClaimValue::DelayEstimate { minutes } => {
            require!(*minutes <= MAX_DELAY_MINUTES, MgmError::InvalidClaimValue);
        }
        ClaimValue::RoadIssue { issue_hash, .. } => require_nonzero_hash(issue_hash)?,
        ClaimValue::RouteStatus { .. } | ClaimValue::CrowdLevel { .. } => {}
    }
    Ok(())
}

pub fn verification_weight(reputation_score: u16) -> u64 {
    u64::from(reputation_score).clamp(MIN_VERIFICATION_WEIGHT, MAX_VERIFICATION_WEIGHT)
}

pub fn record_verification(
    claim: &mut ClaimAccount,
    verifier: Pubkey,
    choice: VerificationChoice,
    weight: u64,
    now: i64,
) -> Result<()> {
    require!(
        claim.status == ClaimStatus::Pending,
        MgmError::ClaimNotPending
    );
    require_keys_neq!(claim.submitter, verifier, MgmError::SelfVerification);
    require!(now <= claim.expiry_timestamp, MgmError::ClaimExpired);
    require!(
        claim.verification_count < MAX_VERIFICATIONS,
        MgmError::VerificationLimitReached
    );
    require!(
        !claim
            .verifications
            .iter()
            .any(|record| record.verifier == verifier),
        MgmError::DuplicateVerification
    );

    match choice {
        VerificationChoice::Confirm => {
            claim.confirmation_weight = claim
                .confirmation_weight
                .checked_add(weight)
                .ok_or(MgmError::ArithmeticOverflow)?;
        }
        VerificationChoice::Challenge => {
            claim.challenge_weight = claim
                .challenge_weight
                .checked_add(weight)
                .ok_or(MgmError::ArithmeticOverflow)?;
        }
    }

    claim.verification_count = claim
        .verification_count
        .checked_add(1)
        .ok_or(MgmError::ArithmeticOverflow)?;
    claim.verifications.push(VerificationRecord {
        verifier,
        choice,
        weight,
    });
    Ok(())
}

pub fn record_native_route_verification(
    proposal: &mut NativeRouteProposal,
    verifier: Pubkey,
    choice: VerificationChoice,
    weight: u64,
    now: i64,
) -> Result<()> {
    require!(
        proposal.status == NativeRouteProposalStatus::Pending,
        MgmError::NativeRouteNotPending
    );
    require_keys_neq!(proposal.submitter, verifier, MgmError::SelfVerification);
    require!(
        now <= proposal.expiry_timestamp,
        MgmError::NativeRouteExpired
    );
    require!(
        proposal.verification_count < MAX_VERIFICATIONS,
        MgmError::NativeRouteVerificationLimitReached
    );
    require!(
        !proposal
            .verifications
            .iter()
            .any(|record| record.verifier == verifier),
        MgmError::DuplicateVerification
    );

    match choice {
        VerificationChoice::Confirm => {
            proposal.confirmation_weight = proposal
                .confirmation_weight
                .checked_add(weight)
                .ok_or(MgmError::ArithmeticOverflow)?;
        }
        VerificationChoice::Challenge => {
            proposal.challenge_weight = proposal
                .challenge_weight
                .checked_add(weight)
                .ok_or(MgmError::ArithmeticOverflow)?;
        }
    }
    proposal.verification_count = proposal
        .verification_count
        .checked_add(1)
        .ok_or(MgmError::ArithmeticOverflow)?;
    proposal.verifications.push(VerificationRecord {
        verifier,
        choice,
        weight,
    });
    Ok(())
}

pub fn determine_outcome(claim: &ClaimAccount, protocol: &ProtocolConfig) -> Result<ClaimStatus> {
    require!(
        claim.status == ClaimStatus::Pending,
        MgmError::ClaimNotPending
    );
    let total_weight = claim
        .confirmation_weight
        .checked_add(claim.challenge_weight)
        .ok_or(MgmError::ArithmeticOverflow)?;
    require!(
        claim.verification_count >= protocol.minimum_verifier_count
            && total_weight >= protocol.minimum_verification_weight,
        MgmError::FinalizationThresholdNotMet
    );

    if claim.confirmation_weight > claim.challenge_weight {
        Ok(ClaimStatus::Accepted)
    } else {
        Ok(ClaimStatus::Rejected)
    }
}

pub fn determine_native_route_outcome(
    proposal: &NativeRouteProposal,
    protocol: &ProtocolConfig,
) -> Result<NativeRouteProposalStatus> {
    require!(
        proposal.status == NativeRouteProposalStatus::Pending,
        MgmError::NativeRouteNotPending
    );
    let total_weight = proposal
        .confirmation_weight
        .checked_add(proposal.challenge_weight)
        .ok_or(MgmError::ArithmeticOverflow)?;
    require!(
        proposal.verification_count >= protocol.minimum_verifier_count
            && total_weight >= protocol.minimum_verification_weight,
        MgmError::NativeRouteFinalizationThresholdNotMet
    );

    if proposal.confirmation_weight > proposal.challenge_weight {
        Ok(NativeRouteProposalStatus::Accepted)
    } else {
        Ok(NativeRouteProposalStatus::Rejected)
    }
}

pub fn apply_native_route_submitter_result(
    profile: &mut ContributorProfile,
    outcome: NativeRouteProposalStatus,
) -> Result<()> {
    match outcome {
        NativeRouteProposalStatus::Accepted => {
            adjust_reputation(profile, 10)?;
            checked_increment(&mut profile.accepted_claim_count)?;
        }
        NativeRouteProposalStatus::Rejected => {
            adjust_reputation(profile, -10)?;
            checked_increment(&mut profile.rejected_claim_count)?;
        }
        NativeRouteProposalStatus::Pending => return err!(MgmError::NativeRouteNotPending),
    }
    Ok(())
}

pub fn apply_native_route_verifier_result(
    profile: &mut ContributorProfile,
    choice: VerificationChoice,
    outcome: NativeRouteProposalStatus,
) -> Result<()> {
    let correct = matches!(
        (choice, outcome),
        (
            VerificationChoice::Confirm,
            NativeRouteProposalStatus::Accepted
        ) | (
            VerificationChoice::Challenge,
            NativeRouteProposalStatus::Rejected
        )
    );
    if correct {
        adjust_reputation(profile, 3)?;
        checked_increment(&mut profile.correct_verification_count)?;
    } else {
        adjust_reputation(profile, -2)?;
        checked_increment(&mut profile.incorrect_verification_count)?;
    }
    Ok(())
}

pub fn apply_submitter_result(
    profile: &mut ContributorProfile,
    outcome: ClaimStatus,
) -> Result<()> {
    match outcome {
        ClaimStatus::Accepted => {
            adjust_reputation(profile, 10)?;
            checked_increment(&mut profile.accepted_claim_count)?;
        }
        ClaimStatus::Rejected => {
            adjust_reputation(profile, -10)?;
            checked_increment(&mut profile.rejected_claim_count)?;
        }
        ClaimStatus::Pending => return err!(MgmError::ClaimNotPending),
    }
    Ok(())
}

pub fn apply_verifier_result(
    profile: &mut ContributorProfile,
    choice: VerificationChoice,
    outcome: ClaimStatus,
) -> Result<()> {
    let correct = matches!(
        (choice, outcome),
        (VerificationChoice::Confirm, ClaimStatus::Accepted)
            | (VerificationChoice::Challenge, ClaimStatus::Rejected)
    );

    if correct {
        adjust_reputation(profile, 3)?;
        checked_increment(&mut profile.correct_verification_count)?;
    } else {
        adjust_reputation(profile, -2)?;
        checked_increment(&mut profile.incorrect_verification_count)?;
    }
    Ok(())
}

pub fn apply_route_result(
    route: &mut RouteAccount,
    claim: &ClaimAccount,
    outcome: ClaimStatus,
    now: i64,
) -> Result<()> {
    let total_weight = claim
        .confirmation_weight
        .checked_add(claim.challenge_weight)
        .ok_or(MgmError::ArithmeticOverflow)?;
    let winning_weight = match outcome {
        ClaimStatus::Accepted => claim.confirmation_weight,
        ClaimStatus::Rejected => claim.challenge_weight,
        ClaimStatus::Pending => return err!(MgmError::ClaimNotPending),
    };
    let confidence = winning_weight
        .checked_mul(100)
        .ok_or(MgmError::ArithmeticOverflow)?
        .checked_div(total_weight)
        .ok_or(MgmError::ArithmeticOverflow)?;
    route.confidence = u16::try_from(confidence).map_err(|_| MgmError::ArithmeticOverflow)?;
    route.last_verified_timestamp = now;

    match outcome {
        ClaimStatus::Accepted => {
            checked_increment(&mut route.accepted_claim_count)?;
            match claim.claim_value {
                ClaimValue::FareChange { amount_paisa } => {
                    route.latest_verified_fare = amount_paisa;
                }
                ClaimValue::RouteStatus { status } => {
                    route.route_status = status;
                }
                _ => {}
            }
        }
        ClaimStatus::Rejected => checked_increment(&mut route.rejected_claim_count)?,
        ClaimStatus::Pending => return err!(MgmError::ClaimNotPending),
    }
    Ok(())
}

pub fn checked_increment(value: &mut u64) -> Result<()> {
    *value = value.checked_add(1).ok_or(MgmError::ArithmeticOverflow)?;
    Ok(())
}

fn adjust_reputation(profile: &mut ContributorProfile, delta: i16) -> Result<()> {
    let current = i32::from(profile.reputation_score);
    let updated = current
        .checked_add(i32::from(delta))
        .ok_or(MgmError::ArithmeticOverflow)?
        .clamp(i32::from(MIN_REPUTATION), i32::from(MAX_REPUTATION));
    profile.reputation_score = u16::try_from(updated).map_err(|_| MgmError::ArithmeticOverflow)?;
    Ok(())
}

fn require_nonzero_hash(hash: &[u8; 32]) -> Result<()> {
    require!(hash.iter().any(|byte| *byte != 0), MgmError::InvalidHash);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn key(value: u8) -> Pubkey {
        Pubkey::new_from_array([value; 32])
    }

    fn protocol() -> ProtocolConfig {
        new_protocol_config(key(1), 3, 30, 3_600, 254).unwrap()
    }

    fn route() -> RouteAccount {
        new_route([2; 32], [3; 32], 253).unwrap()
    }

    fn claim(protocol: &ProtocolConfig) -> ClaimAccount {
        new_claim(
            protocol,
            key(4),
            key(5),
            7,
            ClaimValue::FareChange {
                amount_paisa: 4_500,
            },
            [6; 32],
            1_000,
            252,
        )
        .unwrap()
    }

    fn native_route_proposal(protocol: &ProtocolConfig) -> NativeRouteProposal {
        new_native_route_proposal(
            protocol,
            key(5),
            8,
            [7; 32],
            TravelMode::Microbus,
            1,
            1_000,
            251,
        )
        .unwrap()
    }

    #[test]
    fn initializes_protocol_with_safe_thresholds() {
        let config = protocol();
        assert_eq!(config.minimum_verifier_count, 3);
        assert_eq!(config.minimum_verification_weight, 30);
        assert!(!config.paused);
        assert!(new_protocol_config(key(1), 2, 30, 3_600, 1).is_err());
        assert!(new_protocol_config(key(1), 3, 3_201, 3_600, 1).is_err());
    }

    #[test]
    fn initializes_profile_at_starting_reputation() {
        let profile = new_profile(key(9), 1);
        assert_eq!(profile.wallet, key(9));
        assert_eq!(profile.reputation_score, 100);
        assert_eq!(profile.submitted_claim_count, 0);
    }

    #[test]
    fn registers_route_with_no_finalized_history() {
        let route = route();
        assert_eq!(route.route_hash, [2; 32]);
        assert_eq!(route.route_status, RouteStatus::Unknown);
        assert_eq!(route.accepted_claim_count, 0);
    }

    #[test]
    fn creates_typed_claim_with_expiry() {
        let config = protocol();
        let claim = claim(&config);
        assert_eq!(claim.claim_type, ClaimType::FareChange);
        assert_eq!(claim.expiry_timestamp, 4_600);
        assert_eq!(claim.status, ClaimStatus::Pending);
    }

    #[test]
    fn creates_bounded_native_route_proposal() {
        let config = protocol();
        let proposal = native_route_proposal(&config);
        assert_eq!(proposal.route_hash, [7; 32]);
        assert_eq!(proposal.travel_mode, TravelMode::Microbus);
        assert_eq!(proposal.payload_version, 1);
        assert_eq!(proposal.expiry_timestamp, 4_600);
        assert!(new_native_route_proposal(
            &config,
            key(5),
            9,
            [7; 32],
            TravelMode::Walking,
            2,
            1_000,
            1,
        )
        .is_ok());
        assert!(new_native_route_proposal(
            &config,
            key(5),
            9,
            [0; 32],
            TravelMode::Walking,
            1,
            1_000,
            1,
        )
        .is_err());
        assert!(new_native_route_proposal(
            &config,
            key(5),
            9,
            [7; 32],
            TravelMode::Walking,
            3,
            1_000,
            1,
        )
        .is_err());
    }

    #[test]
    fn native_route_self_duplicate_expired_and_finalized_verification_fail() {
        let config = protocol();
        let mut proposal = native_route_proposal(&config);
        let submitter = proposal.submitter;
        assert!(record_native_route_verification(
            &mut proposal,
            submitter,
            VerificationChoice::Confirm,
            100,
            1_001,
        )
        .is_err());
        record_native_route_verification(
            &mut proposal,
            key(10),
            VerificationChoice::Confirm,
            100,
            1_001,
        )
        .unwrap();
        assert!(record_native_route_verification(
            &mut proposal,
            key(10),
            VerificationChoice::Challenge,
            100,
            1_002,
        )
        .is_err());

        let mut expired = native_route_proposal(&config);
        let after_expiry = expired.expiry_timestamp + 1;
        assert!(record_native_route_verification(
            &mut expired,
            key(11),
            VerificationChoice::Confirm,
            100,
            after_expiry,
        )
        .is_err());

        let mut finalized = native_route_proposal(&config);
        finalized.status = NativeRouteProposalStatus::Accepted;
        assert!(record_native_route_verification(
            &mut finalized,
            key(11),
            VerificationChoice::Confirm,
            100,
            1_001,
        )
        .is_err());
    }

    #[test]
    fn native_route_finalization_enforces_threshold_and_updates_reputation() {
        let config = protocol();
        let mut proposal = native_route_proposal(&config);
        assert!(determine_native_route_outcome(&proposal, &config).is_err());
        for verifier in [10, 11, 12] {
            record_native_route_verification(
                &mut proposal,
                key(verifier),
                VerificationChoice::Confirm,
                100,
                1_001,
            )
            .unwrap();
        }
        let outcome = determine_native_route_outcome(&proposal, &config).unwrap();
        assert_eq!(outcome, NativeRouteProposalStatus::Accepted);
        let mut submitter = new_profile(proposal.submitter, 1);
        let mut verifier = new_profile(key(10), 1);
        apply_native_route_submitter_result(&mut submitter, outcome).unwrap();
        apply_native_route_verifier_result(&mut verifier, VerificationChoice::Confirm, outcome)
            .unwrap();
        assert_eq!(submitter.reputation_score, 110);
        assert_eq!(verifier.reputation_score, 103);
        proposal.status = outcome;
        assert!(determine_native_route_outcome(&proposal, &config).is_err());
    }

    #[test]
    fn maximum_native_route_proposal_serialization_fits_account() {
        let config = protocol();
        let mut proposal = native_route_proposal(&config);
        for verifier in 10..26 {
            record_native_route_verification(
                &mut proposal,
                key(verifier),
                VerificationChoice::Confirm,
                MAX_VERIFICATION_WEIGHT,
                1_001,
            )
            .unwrap();
        }
        let serialized = proposal.try_to_vec().unwrap();
        assert_eq!(proposal.verification_count, MAX_VERIFICATIONS);
        assert!(8 + serialized.len() <= NativeRouteProposal::SPACE);
    }

    #[test]
    fn self_verification_fails() {
        let config = protocol();
        let mut claim = claim(&config);
        let submitter = claim.submitter;
        assert!(record_verification(
            &mut claim,
            submitter,
            VerificationChoice::Confirm,
            100,
            1_001
        )
        .is_err());
    }

    #[test]
    fn duplicate_verification_fails() {
        let config = protocol();
        let mut claim = claim(&config);
        record_verification(&mut claim, key(10), VerificationChoice::Confirm, 100, 1_001).unwrap();
        assert!(record_verification(
            &mut claim,
            key(10),
            VerificationChoice::Challenge,
            100,
            1_002
        )
        .is_err());
    }

    #[test]
    fn expired_and_finalized_claims_reject_verification() {
        let config = protocol();
        let mut expired = claim(&config);
        let after_expiry = expired.expiry_timestamp + 1;
        assert!(record_verification(
            &mut expired,
            key(10),
            VerificationChoice::Confirm,
            100,
            after_expiry,
        )
        .is_err());

        let mut finalized = claim(&config);
        finalized.status = ClaimStatus::Accepted;
        assert!(record_verification(
            &mut finalized,
            key(10),
            VerificationChoice::Confirm,
            100,
            1_001,
        )
        .is_err());
    }

    #[test]
    fn three_independent_verifications_accept_claim() {
        let config = protocol();
        let mut claim = claim(&config);
        for verifier in [10, 11, 12] {
            record_verification(
                &mut claim,
                key(verifier),
                VerificationChoice::Confirm,
                100,
                1_001,
            )
            .unwrap();
        }
        assert_eq!(
            determine_outcome(&claim, &config).unwrap(),
            ClaimStatus::Accepted
        );
    }

    #[test]
    fn premature_finalization_fails() {
        let config = protocol();
        let mut claim = claim(&config);
        for verifier in [10, 11] {
            record_verification(
                &mut claim,
                key(verifier),
                VerificationChoice::Confirm,
                100,
                1_001,
            )
            .unwrap();
        }
        assert!(determine_outcome(&claim, &config).is_err());
    }

    #[test]
    fn repeated_finalization_fails() {
        let config = protocol();
        let mut claim = claim(&config);
        for verifier in [10, 11, 12] {
            record_verification(
                &mut claim,
                key(verifier),
                VerificationChoice::Confirm,
                100,
                1_001,
            )
            .unwrap();
        }
        claim.status = determine_outcome(&claim, &config).unwrap();
        assert!(determine_outcome(&claim, &config).is_err());
    }

    #[test]
    fn invalid_values_and_zero_hashes_fail() {
        let config = protocol();
        assert!(new_route([0; 32], [3; 32], 1).is_err());
        assert!(new_route([2; 32], [0; 32], 1).is_err());
        assert!(new_claim(
            &config,
            key(4),
            key(5),
            8,
            ClaimValue::FareChange { amount_paisa: 0 },
            [6; 32],
            1_000,
            1,
        )
        .is_err());
        assert!(new_claim(
            &config,
            key(4),
            key(5),
            9,
            ClaimValue::RoadIssue {
                issue_hash: [0; 32],
                active: true,
            },
            [6; 32],
            1_000,
            1,
        )
        .is_err());
        assert!(new_claim(
            &config,
            key(4),
            key(5),
            10,
            ClaimValue::CrowdLevel {
                level: CrowdLevel::High,
            },
            [0; 32],
            1_000,
            1,
        )
        .is_err());
    }

    #[test]
    fn accepted_claim_updates_route_and_reputation() {
        let config = protocol();
        let mut claim = claim(&config);
        let mut route = route();
        let mut submitter = new_profile(claim.submitter, 1);
        let mut verifiers = [
            new_profile(key(10), 1),
            new_profile(key(11), 1),
            new_profile(key(12), 1),
        ];
        for profile in &verifiers {
            record_verification(
                &mut claim,
                profile.wallet,
                VerificationChoice::Confirm,
                verification_weight(profile.reputation_score),
                1_001,
            )
            .unwrap();
        }

        let outcome = determine_outcome(&claim, &config).unwrap();
        apply_route_result(&mut route, &claim, outcome, 1_100).unwrap();
        apply_submitter_result(&mut submitter, outcome).unwrap();
        for (profile, record) in verifiers.iter_mut().zip(&claim.verifications) {
            apply_verifier_result(profile, record.choice, outcome).unwrap();
        }

        claim.status = outcome;
        assert_eq!(route.latest_verified_fare, 4_500);
        assert_eq!(route.accepted_claim_count, 1);
        assert_eq!(submitter.reputation_score, 110);
        assert!(verifiers
            .iter()
            .all(|profile| profile.reputation_score == 103));
    }

    #[test]
    fn rejected_claim_updates_reputation_and_bounds_scores() {
        let config = protocol();
        let mut claim = claim(&config);
        let mut submitter = new_profile(claim.submitter, 1);
        submitter.reputation_score = 5;
        let mut challenger = new_profile(key(10), 1);
        challenger.reputation_score = 999;
        let mut confirmer = new_profile(key(11), 1);
        confirmer.reputation_score = 1;

        for verifier in [10, 12, 13] {
            record_verification(
                &mut claim,
                key(verifier),
                VerificationChoice::Challenge,
                100,
                1_001,
            )
            .unwrap();
        }
        let outcome = determine_outcome(&claim, &config).unwrap();
        apply_submitter_result(&mut submitter, outcome).unwrap();
        apply_verifier_result(&mut challenger, VerificationChoice::Challenge, outcome).unwrap();
        apply_verifier_result(&mut confirmer, VerificationChoice::Confirm, outcome).unwrap();

        assert_eq!(outcome, ClaimStatus::Rejected);
        assert_eq!(submitter.reputation_score, MIN_REPUTATION);
        assert_eq!(challenger.reputation_score, MAX_REPUTATION);
        assert_eq!(confirmer.reputation_score, MIN_REPUTATION);
    }

    #[test]
    fn paused_protocol_blocks_new_claims() {
        let mut config = protocol();
        config.paused = true;
        assert!(ensure_protocol_active(&config).is_err());
        assert!(new_claim(
            &config,
            key(4),
            key(5),
            7,
            ClaimValue::CrowdLevel {
                level: CrowdLevel::High
            },
            [6; 32],
            1_000,
            1,
        )
        .is_err());
    }

    #[test]
    fn maximum_claim_serialization_fits_allocated_account() {
        let config = protocol();
        let mut claim = claim(&config);
        for verifier in 10..26 {
            record_verification(
                &mut claim,
                key(verifier),
                VerificationChoice::Confirm,
                MAX_VERIFICATION_WEIGHT,
                1_001,
            )
            .unwrap();
        }

        let serialized = claim.try_to_vec().unwrap();
        assert_eq!(claim.verification_count, MAX_VERIFICATIONS);
        assert!(8 + serialized.len() <= ClaimAccount::SPACE);
    }
}
