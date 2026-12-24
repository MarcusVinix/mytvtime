"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Ban,
  Eye,
  Flag,
  Heart,
  Loader2,
  MessageCircle,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useCurrentUser } from "@/lib/queries/useLibrary";
import {
  useAddComment,
  useBlockedUsers,
  useBlockUser,
  useComments,
  useDeleteComment,
  useFriendships,
  useToggleCommentLike,
} from "@/lib/queries/useSocial";
import { ReportModal } from "@/components/ReportModal";
import type { CommentMediaType } from "@/types";

function getInitials(name?: string | null): string {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "agora";
  if (mins < 60) return `há ${mins}min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `há ${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `há ${days}d`;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(
    new Date(iso)
  );
}

interface CommentsSectionProps {
  mediaType: CommentMediaType;
  tmdbId: number;
  seasonNumber?: number | null;
  episodeNumber?: number | null;
  title?: string;
  compact?: boolean;
}

export function CommentsSection({
  mediaType,
  tmdbId,
  seasonNumber = null,
  episodeNumber = null,
  title = "Comentários da Comunidade",
  compact = false,
}: CommentsSectionProps) {
  const [content, setContent] = useState("");
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [filter, setFilter] = useState<"all" | "friends">("all");
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    commentId: string;
    userId: string;
    label: string;
  } | null>(null);

  const { data: user } = useCurrentUser();
  const { data: friendships = [] } = useFriendships();
  const { data: blockedUsers = [] } = useBlockedUsers();
  const { data: comments = [], isLoading } = useComments(
    mediaType,
    tmdbId,
    seasonNumber,
    episodeNumber
  );

  const addComment = useAddComment();
  const deleteComment = useDeleteComment();
  const toggleLike = useToggleCommentLike();
  const blockUser = useBlockUser();

  const blockedIdSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.blocked_id)),
    [blockedUsers]
  );

  const friendIdSet = useMemo(() => {
    const set = new Set<string>();
    if (!user) return set;
    set.add(user.id);
    for (const f of friendships) {
      if (f.status !== "accepted") continue;
      set.add(f.requester_id === user.id ? f.addressee_id : f.requester_id);
    }
    return set;
  }, [friendships, user]);

  const visibleComments = useMemo(() => {
    const unblocked = comments.filter((c) => !blockedIdSet.has(c.user_id));
    if (filter === "all") return unblocked;
    return unblocked.filter((c) => friendIdSet.has(c.user_id));
  }, [comments, filter, friendIdSet, blockedIdSet]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!content.trim()) return;
    try {
      await addComment.mutateAsync({
        mediaType,
        tmdbId,
        seasonNumber,
        episodeNumber,
        content,
        isSpoiler,
      });
      setContent("");
      setIsSpoiler(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao publicar comentário.");
    }
  }

  function revealSpoiler(id: string) {
    setRevealedSpoilers((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }

  return (
    <section
      className={
        compact
          ? "space-y-4"
          : "rounded-3xl border border-[#232630] bg-[#16181D] p-5 sm:p-6 space-y-5"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-[#F5C518]" />
          <h2 className="text-base font-bold text-white">{title}</h2>
          <span className="rounded-lg bg-[#232630] px-2 py-0.5 text-xs font-bold text-zinc-300">
            {comments.length}
          </span>
        </div>

        <div className="flex rounded-xl border border-[#262A34] bg-[#0E0F12] p-0.5">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
              filter === "all"
                ? "bg-[#F5C518] text-[#0E0F12]"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => setFilter("friends")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
              filter === "friends"
                ? "bg-[#F5C518] text-[#0E0F12]"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Users className="h-3 w-3" />
            Amigos
          </button>
        </div>
      </div>

      {/* New Comment Form */}
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <textarea
          rows={2}
          maxLength={1000}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Compartilhe sua opinião, teoria ou reação..."
          className="w-full rounded-2xl border border-[#2A2E3A] bg-[#0E0F12] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#F5C518]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsSpoiler((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              isSpoiler
                ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
                : "border-[#2A2E3A] bg-[#0E0F12] text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {isSpoiler ? "Marcado como Spoiler" : "Marcar Spoiler"}
          </button>

          <button
            type="submit"
            disabled={addComment.isPending || !content.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0E0F12] hover:bg-[#FFD338] disabled:opacity-50"
          >
            {addComment.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Comentar
          </button>
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}
      </form>

      {/* Comments List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-8 text-xs text-zinc-400">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#F5C518]" />
          Carregando comentários...
        </div>
      ) : visibleComments.length === 0 ? (
        <p className="py-8 text-center text-sm text-zinc-500">
          {filter === "friends"
            ? "Nenhum comentário dos seus amigos aqui ainda."
            : "Seja o primeiro a comentar!"}
        </p>
      ) : (
        <div className="space-y-3">
          {visibleComments.map((comment) => {
            const likes = comment.comment_likes || [];
            const likedByMe = Boolean(user && likes.some((l) => l.user_id === user.id));
            const isOwn = user?.id === comment.user_id;
            const spoilerHidden = comment.is_spoiler && !revealedSpoilers.has(comment.id);
            const author = comment.profile;

            return (
              <div
                key={comment.id}
                className="rounded-2xl border border-[#232630] bg-[#0E0F12] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/amigos/${comment.user_id}`}
                    className="flex items-center gap-2.5 group"
                  >
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-[#0E0F12]"
                      style={{ backgroundColor: author?.avatar_color || "#F5C518" }}
                    >
                      {getInitials(author?.display_name || author?.username)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white group-hover:text-[#F5C518]">
                        {author?.display_name || "Usuário"}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        @{author?.username || "user"} · {formatRelative(comment.created_at)}
                      </p>
                    </div>
                  </Link>

                  <div className="flex items-center gap-1.5">
                    {comment.is_spoiler && (
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                        Spoiler
                      </span>
                    )}
                    {isOwn ? (
                      <button
                        type="button"
                        onClick={() =>
                          deleteComment.mutate({
                            commentId: comment.id,
                            mediaType,
                            tmdbId,
                            seasonNumber,
                            episodeNumber,
                          })
                        }
                        title="Excluir comentário"
                        className="rounded-lg p-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : user ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setReportTarget({
                              commentId: comment.id,
                              userId: comment.user_id,
                              label: `Comentário de @${author?.username || "user"}`,
                            })
                          }
                          title="Denunciar comentário"
                          className="rounded-lg p-1 text-zinc-500 hover:bg-amber-500/10 hover:text-amber-300"
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={blockUser.isPending}
                          onClick={() => {
                            if (
                              confirm(
                                `Bloquear ${author?.display_name || "este usuário"}? Os comentários e atividades dele deixarão de aparecer para você.`
                              )
                            ) {
                              blockUser.mutate(comment.user_id);
                            }
                          }}
                          title="Bloquear usuário"
                          className="rounded-lg p-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3">
                  {spoilerHidden ? (
                    <button
                      type="button"
                      onClick={() => revealSpoiler(comment.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs font-semibold text-amber-300 hover:bg-amber-500/10"
                    >
                      <Eye className="h-4 w-4" />
                      Este comentário contém spoiler — clique para revelar
                    </button>
                  ) : (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
                      {comment.content}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    disabled={toggleLike.isPending}
                    onClick={() =>
                      toggleLike.mutate({
                        commentId: comment.id,
                        liked: likedByMe,
                        mediaType,
                        tmdbId,
                        seasonNumber,
                        episodeNumber,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                      likedByMe
                        ? "bg-rose-500/15 text-rose-400"
                        : "text-zinc-400 hover:bg-white/5 hover:text-rose-300"
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${likedByMe ? "fill-rose-400" : ""}`} />
                    <span>{likes.length}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ReportModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="comment"
        targetCommentId={reportTarget?.commentId}
        targetUserId={reportTarget?.userId}
        targetLabel={reportTarget?.label || ""}
      />
    </section>
  );
}

export function EpisodeCommentsButton({
  tmdbShowId,
  seasonNumber,
  episodeNumber,
  episodeLabel,
}: {
  tmdbShowId: number;
  seasonNumber: number;
  episodeNumber: number;
  episodeLabel: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Comentários do episódio"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2E3340] bg-[#0E0F12] text-zinc-400 transition-colors hover:border-[#F5C518] hover:text-[#F5C518]"
      >
        <MessageCircle className="h-4 w-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#2A2E3A] bg-[#16181D] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#232630] px-5 py-4">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-white">Discussão do Episódio</h3>
                <p className="truncate text-xs text-[#F5C518]">{episodeLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <CommentsSection
                mediaType="episode"
                tmdbId={tmdbShowId}
                seasonNumber={seasonNumber}
                episodeNumber={episodeNumber}
                title="Comentários"
                compact
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
