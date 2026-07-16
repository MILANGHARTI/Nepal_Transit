"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  addDemoClaim,
  addDemoVerification,
  finalizeDemoClaim,
  initialDemoProtocolState,
  type DemoProtocolState,
} from "@/features/claims/demo-protocol";
import type { IndexedClaim } from "@/features/claims/model";
import type { VerificationChoice } from "@/features/claims/schema";

type DemoActionResult = { ok: true } | { ok: false; message: string };

interface DemoProtocolContextValue extends DemoProtocolState {
  submit(claim: IndexedClaim): DemoActionResult;
  verify(
    claimId: string,
    wallet: string,
    choice: VerificationChoice,
  ): DemoActionResult;
  finalize(claimId: string): DemoActionResult;
}

const DemoProtocolContext = createContext<DemoProtocolContextValue | null>(
  null,
);

export function DemoProtocolProviderWeb({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialDemoProtocolState);
  const stateRef = useRef(state);
  const apply = useCallback(
    (update: (current: DemoProtocolState) => DemoProtocolState) => {
      try {
        const next = update(stateRef.current);
        stateRef.current = next;
        setState(next);
        return { ok: true } as const;
      } catch (cause) {
        return {
          ok: false,
          message:
            cause instanceof Error
              ? cause.message
              : "The demonstration action could not be completed.",
        } as const;
      }
    },
    [],
  );
  const submit = useCallback(
    (claim: IndexedClaim) => {
      return apply((current) => addDemoClaim(current, claim));
    },
    [apply],
  );
  const verify = useCallback(
    (claimId: string, wallet: string, choice: VerificationChoice) => {
      return apply((current) =>
        addDemoVerification(current, claimId, wallet, choice),
      );
    },
    [apply],
  );
  const finalize = useCallback(
    (claimId: string) => {
      return apply((current) => finalizeDemoClaim(current, claimId));
    },
    [apply],
  );
  const value = useMemo(
    () => ({ ...state, submit, verify, finalize }),
    [finalize, state, submit, verify],
  );
  return (
    <DemoProtocolContext.Provider value={value}>
      {children}
    </DemoProtocolContext.Provider>
  );
}

export function useDemoProtocol(): DemoProtocolContextValue {
  const value = useContext(DemoProtocolContext);
  if (!value) {
    throw new Error("useDemoProtocol requires DemoProtocolProviderWeb.");
  }
  return value;
}
