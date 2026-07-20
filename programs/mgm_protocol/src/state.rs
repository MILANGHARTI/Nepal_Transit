use anchor_lang::prelude::*;

pub const PROTOCOL_SEED: &[u8] = b"protocol";
pub const PROFILE_SEED: &[u8] = b"profile";
pub const ROUTE_SEED: &[u8] = b"route";
pub const CLAIM_SEED: &[u8] = b"claim";
pub const VERIFICATION_SEED: &[u8] = b"verification";
pub const NATIVE_ROUTE_PROPOSAL_SEED: &[u8] = b"native-route-proposal";
pub const NATIVE_ROUTE_VERIFICATION_SEED: &[u8] = b"native-route-verification";

pub const MIN_VERIFIERS: u16 = 3;
pub const MAX_VERIFICATIONS: u16 = 16;
pub const STARTING_REPUTATION: u16 = 100;
pub const MIN_REPUTATION: u16 = 1;
pub const MAX_REPUTATION: u16 = 1_000;
pub const MIN_VERIFICATION_WEIGHT: u64 = 10;
pub const MAX_VERIFICATION_WEIGHT: u64 = 200;
pub const MAX_TOTAL_VERIFICATION_WEIGHT: u64 = MAX_VERIFICATION_WEIGHT * MAX_VERIFICATIONS as u64;
pub const MIN_CLAIM_LIFETIME: i64 = 60;
pub const MAX_CLAIM_LIFETIME: i64 = 30 * 24 * 60 * 60;
pub const MAX_FARE_PAISA: u64 = 10_000_000;
pub const MAX_DELAY_MINUTES: u16 = 1_440;

#[account]
pub struct ProtocolConfig {
    pub authority: Pubkey,
    pub minimum_verifier_count: u16,
    pub minimum_verification_weight: u64,
    pub claim_lifetime: i64,
    pub paused: bool,
    pub bump: u8,
}

impl ProtocolConfig {
    pub const SPACE: usize = 8 + 32 + 2 + 8 + 8 + 1 + 1;
}

#[account]
pub struct RouteAccount {
    pub route_hash: [u8; 32],
    pub metadata_hash: [u8; 32],
    pub accepted_claim_count: u64,
    pub rejected_claim_count: u64,
    pub latest_verified_fare: u64,
    pub route_status: RouteStatus,
    pub confidence: u16,
    pub last_verified_timestamp: i64,
    pub bump: u8,
}

impl RouteAccount {
    pub const SPACE: usize = 8 + 32 + 32 + 8 + 8 + 8 + 1 + 2 + 8 + 1;
}

#[account]
pub struct ContributorProfile {
    pub wallet: Pubkey,
    pub reputation_score: u16,
    pub submitted_claim_count: u64,
    pub accepted_claim_count: u64,
    pub rejected_claim_count: u64,
    pub correct_verification_count: u64,
    pub incorrect_verification_count: u64,
    pub bump: u8,
}

impl ContributorProfile {
    pub const SPACE: usize = 8 + 32 + 2 + (5 * 8) + 1;
}

#[account]
pub struct ClaimAccount {
    pub route: Pubkey,
    pub submitter: Pubkey,
    pub claim_id: u64,
    pub claim_type: ClaimType,
    pub claim_value: ClaimValue,
    pub payload_hash: [u8; 32],
    pub confirmation_weight: u64,
    pub challenge_weight: u64,
    pub verification_count: u16,
    pub status: ClaimStatus,
    pub creation_timestamp: i64,
    pub expiry_timestamp: i64,
    pub verifications: Vec<VerificationRecord>,
    pub bump: u8,
}

impl ClaimAccount {
    // The record vector is bounded to MAX_VERIFICATIONS by program rules.
    pub const SPACE: usize = 1_024;
}

#[account]
pub struct VerificationAccount {
    pub claim: Pubkey,
    pub verifier: Pubkey,
    pub choice: VerificationChoice,
    pub verification_weight: u64,
    pub timestamp: i64,
    pub bump: u8,
}

impl VerificationAccount {
    pub const SPACE: usize = 8 + 32 + 32 + 1 + 8 + 8 + 1;
}

#[account]
pub struct NativeRouteProposal {
    pub submitter: Pubkey,
    pub proposal_id: u64,
    pub route_hash: [u8; 32],
    pub travel_mode: TravelMode,
    pub payload_version: u8,
    pub confirmation_weight: u64,
    pub challenge_weight: u64,
    pub verification_count: u16,
    pub status: NativeRouteProposalStatus,
    pub creation_timestamp: i64,
    pub expiry_timestamp: i64,
    pub verifications: Vec<VerificationRecord>,
    pub bump: u8,
}

impl NativeRouteProposal {
    // The record vector is bounded to MAX_VERIFICATIONS by program rules.
    pub const SPACE: usize = 1_024;
}

#[account]
pub struct NativeRouteVerificationAccount {
    pub proposal: Pubkey,
    pub verifier: Pubkey,
    pub choice: VerificationChoice,
    pub verification_weight: u64,
    pub timestamp: i64,
    pub bump: u8,
}

impl NativeRouteVerificationAccount {
    pub const SPACE: usize = 8 + 32 + 32 + 1 + 8 + 8 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum RouteStatus {
    Unknown,
    Active,
    Inactive,
    Delayed,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum TravelMode {
    Walking,
    Bicycle,
    Motorbike,
    Car,
    Bus,
    Microbus,
    Tempo,
    Mixed,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum ClaimType {
    FareChange,
    RouteStatus,
    StopChange,
    DelayEstimate,
    CrowdLevel,
    RoadIssue,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum StopChangeAction {
    Added,
    Missing,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum CrowdLevel {
    Low,
    Moderate,
    High,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum ClaimValue {
    FareChange {
        amount_paisa: u64,
    },
    RouteStatus {
        status: RouteStatus,
    },
    StopChange {
        stop_hash: [u8; 32],
        action: StopChangeAction,
    },
    DelayEstimate {
        minutes: u16,
    },
    CrowdLevel {
        level: CrowdLevel,
    },
    RoadIssue {
        issue_hash: [u8; 32],
        active: bool,
    },
}

impl ClaimValue {
    pub fn claim_type(&self) -> ClaimType {
        match self {
            Self::FareChange { .. } => ClaimType::FareChange,
            Self::RouteStatus { .. } => ClaimType::RouteStatus,
            Self::StopChange { .. } => ClaimType::StopChange,
            Self::DelayEstimate { .. } => ClaimType::DelayEstimate,
            Self::CrowdLevel { .. } => ClaimType::CrowdLevel,
            Self::RoadIssue { .. } => ClaimType::RoadIssue,
        }
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum VerificationChoice {
    Confirm,
    Challenge,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum ClaimStatus {
    Pending,
    Accepted,
    Rejected,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum NativeRouteProposalStatus {
    Pending,
    Accepted,
    Rejected,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub struct VerificationRecord {
    pub verifier: Pubkey,
    pub choice: VerificationChoice,
    pub weight: u64,
}

#[event]
pub struct ProtocolInitialized {
    pub authority: Pubkey,
    pub minimum_verifier_count: u16,
    pub minimum_verification_weight: u64,
    pub claim_lifetime: i64,
}

#[event]
pub struct ProtocolPauseChanged {
    pub paused: bool,
}

#[event]
pub struct ProfileInitialized {
    pub wallet: Pubkey,
}

#[event]
pub struct RouteRegistered {
    pub route: Pubkey,
    pub route_hash: [u8; 32],
    pub metadata_hash: [u8; 32],
}

#[event]
pub struct ClaimCreated {
    pub claim: Pubkey,
    pub route: Pubkey,
    pub submitter: Pubkey,
    pub claim_id: u64,
    pub claim_type: ClaimType,
    pub expiry_timestamp: i64,
}

#[event]
pub struct ClaimVerified {
    pub claim: Pubkey,
    pub verifier: Pubkey,
    pub choice: VerificationChoice,
    pub weight: u64,
    pub verification_count: u16,
}

#[event]
pub struct ClaimFinalized {
    pub claim: Pubkey,
    pub route: Pubkey,
    pub status: ClaimStatus,
    pub confirmation_weight: u64,
    pub challenge_weight: u64,
    pub verification_count: u16,
}

#[event]
pub struct NativeRouteProposed {
    pub proposal: Pubkey,
    pub submitter: Pubkey,
    pub proposal_id: u64,
    pub route_hash: [u8; 32],
    pub travel_mode: TravelMode,
    pub payload_version: u8,
    pub expiry_timestamp: i64,
}

#[event]
pub struct NativeRouteVerified {
    pub proposal: Pubkey,
    pub verifier: Pubkey,
    pub choice: VerificationChoice,
    pub weight: u64,
    pub verification_count: u16,
}

#[event]
pub struct NativeRouteFinalized {
    pub proposal: Pubkey,
    pub status: NativeRouteProposalStatus,
    pub confirmation_weight: u64,
    pub challenge_weight: u64,
    pub verification_count: u16,
}
