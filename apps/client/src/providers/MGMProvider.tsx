import {
  claimReward as applyReward,
  finalizeClaim as applyFinalize,
  submitClaim as applySubmit,
  verifyClaim as applyVerification,
  type ClaimType,
  type ContributorProfile,
  type MGMState,
  type VerificationChoice,
} from "@mgm/shared-types";
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";

import { INITIAL_DEMO_STATE } from "@/data/demo";
import { useWallet } from "@/providers/WalletProvider";

const STORAGE_KEY = "mgm-demo-state-v1";

interface SubmitInput {
  routeId: string;
  type: ClaimType;
  value: string;
  note: string;
}

interface MGMContextValue {
  state: MGMState;
  currentProfile: ContributorProfile | null;
  submit(input: SubmitInput): Promise<string>;
  verify(claimId: string, choice: VerificationChoice): void;
  finalize(claimId: string): void;
  claimReward(): void;
  reset(): void;
}

const MGMContext = createContext<MGMContextValue | null>(null);

function restoreState(): MGMState {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as MGMState) : INITIAL_DEMO_STATE;
  } catch {
    return INITIAL_DEMO_STATE;
  }
}

function createProfile(wallet: string): ContributorProfile {
  return {
    wallet,
    label: "Connected wallet",
    reputationScore: 100,
    submittedClaims: 0,
    acceptedClaims: 0,
    rejectedClaims: 0,
    correctVerifications: 0,
    incorrectVerifications: 0,
    rewardPoints: 0,
    claimableLamports: 0,
  };
}

function ensureProfile(state: MGMState, wallet: string): MGMState {
  return state.profiles.some((profile) => profile.wallet === wallet)
    ? state
    : { ...state, profiles: [...state.profiles, createProfile(wallet)] };
}

async function hashPayload(payload: string): Promise<string> {
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  let value = 2166136261;
  for (const character of payload) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  return `simulation-${(value >>> 0).toString(16).padStart(8, "0")}`;
}

export function MGMProvider({ children }: PropsWithChildren) {
  const wallet = useWallet();
  const [state, setState] = useState<MGMState>(restoreState);

  useEffect(() => {
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Persistence is best-effort; the in-memory demo still works.
    }
  }, [state]);

  const currentProfile = wallet.publicKey
    ? (state.profiles.find((profile) => profile.wallet === wallet.publicKey) ?? createProfile(wallet.publicKey))
    : null;

  async function submit(input: SubmitInput): Promise<string> {
    if (!wallet.publicKey) throw new Error("Connect a wallet before submitting a claim.");
    const now = new Date().toISOString();
    const id = `claim-${Date.now().toString(36)}`;
    const normalized = JSON.stringify({ version: 1, ...input, submitter: wallet.publicKey, createdAt: now });
    const payloadHash = await hashPayload(normalized);
    setState((current) =>
      applySubmit(ensureProfile(current, wallet.publicKey!), {
        id,
        ...input,
        submitterWallet: wallet.publicKey!,
        payloadHash,
        createdAt: now,
        simulated: true,
      }),
    );
    return id;
  }

  function verify(claimId: string, choice: VerificationChoice) {
    if (!wallet.publicKey) throw new Error("Connect a wallet before verifying a claim.");
    setState((current) =>
      applyVerification(ensureProfile(current, wallet.publicKey!), claimId, wallet.publicKey!, choice, new Date().toISOString()),
    );
  }

  function finalize(claimId: string) {
    setState((current) => applyFinalize(current, claimId, new Date().toISOString()));
  }

  function claimReward() {
    if (!wallet.publicKey) throw new Error("Connect a wallet before claiming a reward.");
    setState((current) =>
      applyReward(
        current,
        wallet.publicKey!,
        `reward-${Date.now().toString(36)}`,
        new Date().toISOString(),
      ),
    );
  }

  function reset() {
    setState(INITIAL_DEMO_STATE);
    globalThis.localStorage?.removeItem(STORAGE_KEY);
  }

  const value: MGMContextValue = { state, currentProfile, submit, verify, finalize, claimReward, reset };

  return <MGMContext.Provider value={value}>{children}</MGMContext.Provider>;
}

export function useMGM(): MGMContextValue {
  const value = useContext(MGMContext);
  if (!value) throw new Error("useMGM must be used inside MGMProvider.");
  return value;
}
