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
  addDemoNativeRoute,
  addDemoNativeRouteComment,
  deleteDemoNativeRouteComment,
  finalizeDemoNativeRoute,
  initialNativeRouteDemoState,
  reportDemoNativeRouteComment,
  setDemoNativeRouteCommentReaction,
  verifyDemoNativeRoute,
  type NativeRouteDemoState,
} from "@/features/native-routes/demo-state";
import type { NativeRoute } from "@/features/native-routes/model";
import type { NativeRouteReaction } from "@/features/native-routes/schema";

type DemoActionResult = { ok: true } | { ok: false; message: string };

interface NativeRouteDemoContextValue extends NativeRouteDemoState {
  submit(route: NativeRoute): DemoActionResult;
  verify(
    routeId: string,
    wallet: string,
    choice: "confirm" | "challenge",
  ): DemoActionResult;
  finalize(routeId: string): DemoActionResult;
  comment(
    routeId: string,
    wallet: string,
    body: string,
    targetPointId: string | null,
  ): DemoActionResult;
  deleteComment(commentId: string, wallet: string): DemoActionResult;
  reportComment(commentId: string, wallet: string): DemoActionResult;
  react(
    commentId: string,
    wallet: string,
    reaction: NativeRouteReaction | null,
  ): DemoActionResult;
  reactionFor(commentId: string, wallet: string): NativeRouteReaction | null;
}

const NativeRouteDemoContext =
  createContext<NativeRouteDemoContextValue | null>(null);

export function NativeRouteDemoProviderWeb({
  children,
}: {
  children: ReactNode;
}) {
  const [state, setState] = useState(initialNativeRouteDemoState);
  const stateRef = useRef(state);
  const apply = useCallback(
    (update: (current: NativeRouteDemoState) => NativeRouteDemoState) => {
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
              : "The local demonstration action could not be completed.",
        } as const;
      }
    },
    [],
  );
  const submit = useCallback(
    (route: NativeRoute) =>
      apply((current) => addDemoNativeRoute(current, route)),
    [apply],
  );
  const verify = useCallback(
    (routeId: string, wallet: string, choice: "confirm" | "challenge") =>
      apply((current) =>
        verifyDemoNativeRoute(current, routeId, wallet, choice),
      ),
    [apply],
  );
  const finalize = useCallback(
    (routeId: string) =>
      apply((current) => finalizeDemoNativeRoute(current, routeId)),
    [apply],
  );
  const comment = useCallback(
    (
      routeId: string,
      wallet: string,
      body: string,
      targetPointId: string | null,
    ) =>
      apply((current) =>
        addDemoNativeRouteComment(
          current,
          routeId,
          wallet,
          body,
          targetPointId,
        ),
      ),
    [apply],
  );
  const deleteComment = useCallback(
    (commentId: string, wallet: string) =>
      apply((current) =>
        deleteDemoNativeRouteComment(current, commentId, wallet),
      ),
    [apply],
  );
  const reportComment = useCallback(
    (commentId: string, wallet: string) =>
      apply((current) =>
        reportDemoNativeRouteComment(current, commentId, wallet),
      ),
    [apply],
  );
  const react = useCallback(
    (commentId: string, wallet: string, reaction: NativeRouteReaction | null) =>
      apply((current) =>
        setDemoNativeRouteCommentReaction(current, commentId, wallet, reaction),
      ),
    [apply],
  );
  const reactionFor = useCallback(
    (commentId: string, wallet: string) =>
      state.reactions.find(
        (reaction) =>
          reaction.commentId === commentId && reaction.wallet === wallet,
      )?.reaction ?? null,
    [state.reactions],
  );
  const value = useMemo(
    () => ({
      ...state,
      submit,
      verify,
      finalize,
      comment,
      deleteComment,
      reportComment,
      react,
      reactionFor,
    }),
    [
      comment,
      deleteComment,
      finalize,
      react,
      reactionFor,
      reportComment,
      state,
      submit,
      verify,
    ],
  );

  return (
    <NativeRouteDemoContext.Provider value={value}>
      {children}
    </NativeRouteDemoContext.Provider>
  );
}

export function useNativeRouteDemo(): NativeRouteDemoContextValue {
  const value = useContext(NativeRouteDemoContext);
  if (!value) {
    throw new Error("useNativeRouteDemo requires NativeRouteDemoProviderWeb.");
  }
  return value;
}
