"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useEffect, useMemo, useState } from "react";

import { useNativeRouteDemo } from "@/components/providers/native-route-demo-provider.web";
import { shortenWallet } from "@/features/claims/model";
import {
  getNativeRouteViewerReactions,
  sendSignedNativeRouteAction,
} from "@/features/native-routes/gateway.web";
import type { NativeRouteComment } from "@/features/native-routes/model";
import {
  nativeRouteCommentBodySchema,
  type NativeRoutePoint,
  type NativeRouteReaction,
} from "@/features/native-routes/schema";

function scoreLabel(score: number) {
  if (score >= 25) return "Popular context";
  if (score >= 10) return "Well received";
  if (score >= 3) return "Helpful";
  return "New";
}

export function NativeRouteCommentsWeb({
  routeId,
  routePoints,
  initialComments,
  demoMode,
}: {
  routeId: string;
  routePoints: NativeRoutePoint[];
  initialComments: NativeRouteComment[];
  demoMode: boolean;
}) {
  const wallet = useWallet();
  const demo = useNativeRouteDemo();
  const walletAddress = wallet.publicKey?.toBase58() ?? null;
  const [hostedComments, setHostedComments] =
    useState<NativeRouteComment[]>(initialComments);
  const sourceComments = demoMode
    ? demo.comments.filter((comment) => comment.routeId === routeId)
    : hostedComments;
  const [commentBody, setCommentBody] = useState("");
  const [targetPointId, setTargetPointId] = useState("");
  const [commentFilter, setCommentFilter] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useState<NativeRouteComment[] | null>(
    null,
  );
  const comments = optimistic ?? sourceComments;
  const sorted = useMemo(
    () =>
      [...comments].sort((left, right) =>
        right.createdAt.localeCompare(left.createdAt),
      ),
    [comments],
  );
  const visibleComments = useMemo(
    () =>
      sorted.filter((comment) => {
        if (commentFilter === "all") return true;
        if (commentFilter === "route") return comment.targetPointId === null;
        return comment.targetPointId === commentFilter;
      }),
    [commentFilter, sorted],
  );
  const pointLabel = (pointId: string | null) => {
    if (!pointId) return "Entire route";
    const index = routePoints.findIndex((point) => point.id === pointId);
    return index >= 0
      ? `Point ${index + 1}: ${routePoints[index]!.label}`
      : "Unavailable route point";
  };

  useEffect(() => {
    if (demoMode || !walletAddress) return;
    let active = true;
    void getNativeRouteViewerReactions(routeId, walletAddress)
      .then((reactions) => {
        if (!active) return;
        setHostedComments((current) =>
          current.map((comment) => ({
            ...comment,
            viewerReaction: reactions[comment.id] ?? null,
          })),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [demoMode, routeId, walletAddress]);

  const requireWallet = () => {
    if (!wallet.connected || !walletAddress) {
      setError("Connect a compatible Solana wallet to comment or react.");
      return null;
    }
    return walletAddress;
  };

  const postComment = async () => {
    const author = requireWallet();
    if (!author) return;
    const parsed = nativeRouteCommentBodySchema.safeParse(commentBody);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid comment.");
      return;
    }
    setBusy("create");
    setError(null);
    try {
      if (demoMode) {
        const result = demo.comment(
          routeId,
          author,
          parsed.data,
          targetPointId || null,
        );
        if (!result.ok) {
          setError(result.message);
          return;
        }
      } else {
        const comment = await sendSignedNativeRouteAction<NativeRouteComment>({
          wallet,
          action: "comment",
          payload: {
            routeId,
            targetPointId: targetPointId || null,
            body: parsed.data,
          },
        });
        setHostedComments((current) => [comment, ...current]);
      }
      setCommentBody("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The comment could not be posted.",
      );
    } finally {
      setBusy(null);
    }
  };

  const react = async (
    comment: NativeRouteComment,
    desired: NativeRouteReaction,
  ) => {
    const voter = requireWallet();
    if (!voter) return;
    const current = demoMode
      ? demo.reactionFor(comment.id, voter)
      : comment.viewerReaction;
    const next = current === desired ? null : desired;
    setOptimistic(
      comments.map((candidate) => {
        if (candidate.id !== comment.id) return candidate;
        const likeDelta =
          (next === "like" ? 1 : 0) - (current === "like" ? 1 : 0);
        const dislikeDelta =
          (next === "dislike" ? 1 : 0) - (current === "dislike" ? 1 : 0);
        return {
          ...candidate,
          likeCount: Math.max(0, candidate.likeCount + likeDelta),
          dislikeCount: Math.max(0, candidate.dislikeCount + dislikeDelta),
          viewerReaction: next,
        };
      }),
    );
    setBusy(`reaction:${comment.id}`);
    setError(null);
    try {
      if (demoMode) {
        const result = demo.react(comment.id, voter, next);
        if (!result.ok) throw new Error(result.message);
      } else {
        const updated = await sendSignedNativeRouteAction<NativeRouteComment>({
          wallet,
          action: "react",
          payload: { commentId: comment.id, reaction: next },
        });
        setHostedComments((currentComments) =>
          currentComments.map((candidate) =>
            candidate.id === updated.id ? updated : candidate,
          ),
        );
      }
      setOptimistic(null);
    } catch (cause) {
      setOptimistic(null);
      setError(
        cause instanceof Error
          ? cause.message
          : "The reaction could not be saved.",
      );
    } finally {
      setBusy(null);
    }
  };

  const deleteComment = async (comment: NativeRouteComment) => {
    const author = requireWallet();
    if (!author) return;
    setBusy(`delete:${comment.id}`);
    setError(null);
    try {
      if (demoMode) {
        const result = demo.deleteComment(comment.id, author);
        if (!result.ok) throw new Error(result.message);
      } else {
        const updated = await sendSignedNativeRouteAction<NativeRouteComment>({
          wallet,
          action: "delete-comment",
          payload: { commentId: comment.id },
        });
        setHostedComments((current) =>
          current.map((candidate) =>
            candidate.id === updated.id ? updated : candidate,
          ),
        );
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The comment could not be deleted.",
      );
    } finally {
      setBusy(null);
    }
  };

  const reportComment = async (comment: NativeRouteComment) => {
    const reporter = requireWallet();
    if (!reporter) return;
    setBusy(`report:${comment.id}`);
    setError(null);
    try {
      if (demoMode) {
        const result = demo.reportComment(comment.id, reporter);
        if (!result.ok) throw new Error(result.message);
      } else {
        const updated = await sendSignedNativeRouteAction<NativeRouteComment>({
          wallet,
          action: "report-comment",
          payload: { commentId: comment.id },
        });
        setHostedComments((current) =>
          current.map((candidate) =>
            candidate.id === updated.id ? updated : candidate,
          ),
        );
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The report could not be saved.",
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="native-route-comments-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Route comments</p>
          <h2
            id="native-route-comments-heading"
            className="mt-4 text-2xl font-black"
          >
            Local context from pseudonymous wallets
          </h2>
        </div>
        <span className="text-xs font-bold text-[var(--ink-soft)]">
          Comments and reactions stay off-chain
        </span>
      </div>

      <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-5">
        <label className="text-sm font-black">
          Comment on
          <select
            value={targetPointId}
            onChange={(event) => setTargetPointId(event.target.value)}
            className="mt-2 min-h-11 w-full rounded-lg border border-[var(--line)] bg-white px-3 text-sm"
          >
            <option value="">Entire route</option>
            {routePoints.map((point, index) => (
              <option key={point.id} value={point.id}>
                Point {index + 1}: {point.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-black">
          Add a comment
          <textarea
            value={commentBody}
            onChange={(event) => setCommentBody(event.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Share route-specific context without names or personal travel history"
            className="mt-2 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-3 text-sm focus:border-[var(--navy)]"
          />
        </label>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[var(--ink-soft)]">
            <p>
              {commentBody.length}/300 · wallet connection required · short
              cooldown
            </p>
            <p className="mt-1 font-black text-[var(--ink)]">
              Signed target: {pointLabel(targetPointId || null)}
            </p>
          </div>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void postComment()}
            className="min-h-11 rounded-lg bg-[var(--navy)] px-4 text-sm font-black text-white disabled:opacity-45"
          >
            Post comment
          </button>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}

      <label className="mt-6 block text-sm font-black">
        Filter comments
        <select
          value={commentFilter}
          onChange={(event) => setCommentFilter(event.target.value)}
          className="mt-2 min-h-11 w-full rounded-lg border border-[var(--line)] bg-white px-3 sm:max-w-sm"
        >
          <option value="all">All comments</option>
          <option value="route">Entire route</option>
          {routePoints.map((point, index) => (
            <option key={point.id} value={point.id}>
              Point {index + 1}: {point.label}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-6 grid gap-4">
        {visibleComments.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--line)] p-6 text-sm text-[var(--ink-soft)]">
            No comments yet.
          </p>
        ) : (
          visibleComments.map((comment) => {
            const score = comment.likeCount - comment.dislikeCount;
            const currentReaction = walletAddress
              ? demoMode
                ? demo.reactionFor(comment.id, walletAddress)
                : comment.viewerReaction
              : null;
            const collapsed = score <= -3 || comment.reportCount >= 3;
            const content = (
              <div className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-black text-[var(--navy)]">
                    {shortenWallet(comment.authorWallet)} · {scoreLabel(score)}
                  </p>
                  <time className="text-xs text-[var(--ink-soft)]">
                    {new Intl.DateTimeFormat("en-NP", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Asia/Kathmandu",
                    }).format(new Date(comment.createdAt))}
                  </time>
                </div>
                <p className="mt-3 inline-flex rounded-full bg-[var(--canvas)] px-3 py-1 text-xs font-black text-[var(--ink)]">
                  {pointLabel(comment.targetPointId)}
                </p>
                <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
                  {comment.deletedAt
                    ? "Comment deleted by its author."
                    : comment.body}
                </p>
                {!comment.deletedAt ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={currentReaction === "like"}
                      disabled={
                        busy !== null || walletAddress === comment.authorWallet
                      }
                      onClick={() => void react(comment, "like")}
                      className="min-h-10 rounded-lg border border-[var(--line)] px-3 text-xs font-black aria-pressed:border-[var(--green)] aria-pressed:bg-[var(--green-soft)]"
                    >
                      Like {comment.likeCount}
                    </button>
                    <button
                      type="button"
                      aria-pressed={currentReaction === "dislike"}
                      disabled={busy !== null}
                      onClick={() => void react(comment, "dislike")}
                      className="min-h-10 rounded-lg border border-[var(--line)] px-3 text-xs font-black aria-pressed:border-[var(--crimson)] aria-pressed:bg-red-50"
                    >
                      Dislike {comment.dislikeCount}
                    </button>
                    {walletAddress === comment.authorWallet ? (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void deleteComment(comment)}
                        className="min-h-10 rounded-lg border border-[var(--line)] px-3 text-xs font-black"
                      >
                        Delete my comment
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void reportComment(comment)}
                        className="min-h-10 rounded-lg border border-[var(--line)] px-3 text-xs font-black"
                      >
                        Report
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            );

            return collapsed ? (
              <details
                key={comment.id}
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]"
              >
                <summary className="cursor-pointer p-4 text-sm font-black">
                  Comment hidden after community reports or heavy dislikes
                </summary>
                {content}
              </details>
            ) : (
              <article
                key={comment.id}
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)]"
              >
                {content}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
