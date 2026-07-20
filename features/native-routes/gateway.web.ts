import type { WalletContextState } from "@solana/wallet-adapter-react";
import { Buffer } from "buffer";

import {
  canonicalNativeRouteActionMessage,
  type NativeRouteSignedAction,
} from "./signed-action";

export async function sendSignedNativeRouteAction<T>({
  wallet,
  action,
  payload,
}: {
  wallet: WalletContextState;
  action: NativeRouteSignedAction["action"];
  payload: unknown;
}): Promise<T> {
  if (!wallet.publicKey || !wallet.connected) {
    throw new Error("Connect a compatible Solana wallet to continue.");
  }
  if (!wallet.signMessage) {
    throw new Error(
      "This wallet does not support message signing, which hosted comments require.",
    );
  }
  const request: NativeRouteSignedAction = {
    wallet: wallet.publicKey.toBase58(),
    nonce: crypto.randomUUID(),
    issuedAt: new Date().toISOString(),
    action,
    payload,
  };
  const signature = await wallet.signMessage(
    new TextEncoder().encode(canonicalNativeRouteActionMessage(request)),
  );
  const response = await fetch("/api/native-routes/actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...request,
      signature: Buffer.from(signature).toString("base64"),
    }),
  });
  const result = (await response.json().catch(() => null)) as {
    data?: T;
    error?: string;
  } | null;
  if (!response.ok || !result?.data) {
    throw new Error(
      result?.error ?? "The hosted Native Route action could not be completed.",
    );
  }
  return result.data;
}

export async function getNativeRouteViewerReactions(
  routeId: string,
  wallet: string,
): Promise<Record<string, "like" | "dislike">> {
  const query = new URLSearchParams({ routeId, wallet });
  const response = await fetch(`/api/native-routes/actions?${query}`);
  const result = (await response.json().catch(() => null)) as {
    data?: Record<string, "like" | "dislike">;
  } | null;
  return response.ok && result?.data ? result.data : {};
}

export async function indexConfirmedNativeRoutePublication({
  id,
  slug,
  proposalAddress,
  transactionSignature,
  route,
}: {
  id: string;
  slug: string;
  proposalAddress: string;
  transactionSignature: string;
  route: unknown;
}): Promise<{ id: string; slug: string; indexed: true }> {
  const response = await fetch("/api/native-routes/publish", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      id,
      slug,
      proposalAddress,
      transactionSignature,
      route,
    }),
  });
  const result = (await response.json().catch(() => null)) as {
    data?: { id: string; slug: string; indexed: true };
    error?: string;
  } | null;
  if (!response.ok || !result?.data) {
    throw new Error(
      result?.error ?? "The confirmed proposal could not be indexed yet.",
    );
  }
  return result.data;
}
