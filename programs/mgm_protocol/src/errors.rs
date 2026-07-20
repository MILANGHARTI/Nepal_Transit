use anchor_lang::prelude::*;

#[error_code]
pub enum MgmError {
    #[msg("The minimum verifier count must be between 3 and 16.")]
    InvalidVerifierCount,
    #[msg("The minimum verification weight must be between 1 and 3,200.")]
    InvalidVerificationWeight,
    #[msg("The claim lifetime must be between 60 seconds and 30 days.")]
    InvalidClaimLifetime,
    #[msg("The protocol is paused.")]
    ProtocolPaused,
    #[msg("A required hash cannot be all zeroes.")]
    InvalidHash,
    #[msg("The claim value is outside the supported range.")]
    InvalidClaimValue,
    #[msg("This claim is no longer pending.")]
    ClaimNotPending,
    #[msg("A submitter cannot verify their own claim.")]
    SelfVerification,
    #[msg("This wallet has already verified the claim.")]
    DuplicateVerification,
    #[msg("This claim has expired.")]
    ClaimExpired,
    #[msg("This claim has reached the verification limit.")]
    VerificationLimitReached,
    #[msg("The claim has not reached its finalization threshold.")]
    FinalizationThresholdNotMet,
    #[msg("A required verifier profile was not supplied.")]
    MissingVerifierProfile,
    #[msg("A verifier profile does not match the recorded verification.")]
    InvalidVerifierProfile,
    #[msg("A verifier profile must be writable during finalization.")]
    ProfileNotWritable,
    #[msg("An account relationship is invalid.")]
    AccountMismatch,
    #[msg("Checked arithmetic failed.")]
    ArithmeticOverflow,
    #[msg("The Native Route payload version is unsupported.")]
    InvalidNativeRoutePayloadVersion,
    #[msg("This Native Route proposal is no longer pending.")]
    NativeRouteNotPending,
    #[msg("This Native Route proposal has expired.")]
    NativeRouteExpired,
    #[msg("This Native Route proposal has reached the verification limit.")]
    NativeRouteVerificationLimitReached,
    #[msg("The Native Route proposal has not reached its finalization threshold.")]
    NativeRouteFinalizationThresholdNotMet,
}
