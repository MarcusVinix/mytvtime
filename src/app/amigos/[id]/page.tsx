"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Ban,
  Check,
  Clock,
  Film,
  Flag,
  Heart,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Tv,
  UserCheck,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { MediaCard } from "@/components/MediaCard";
import { ReportModal } from "@/components/ReportModal";
import { useCurrentUser, useUserShows } from "@/lib/queries/useLibrary";
import {
  useAcceptFriendRequest,
  useBlockedUsers,
  useBlockUser,
  useDeleteFriendship,
  useFriendProfileAndLibrary,
  useFriendships,
  useSendFriendRequest,
  useUnblockUser,
} from "@/lib/queries/useSocial";
import { computeUserBadges } from "@/lib/badges";
import { formatWatchTime } from "@/lib/dates";

function getInitials(name?: string | null): string {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export default function AmigoProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [reportOpen, setReportOpen] = useState(false);

  const { data: currentUser } = useCurrentUser();
  const { data: myShows = [] } = useUserShows();
  const { data: friendships = [] } = useFriendships();
  const { data: blockedUsers = [] } = useBlockedUsers();
  const { profileQuery, libraryQuery } = useFriendProfileAndLibrary(id);

  const sendRequest = useSendFriendRequest();
  const acceptRequest = useAcceptFriendRequest();
  const deleteFriendship = useDeleteFriendship();
  const blockUser = useBlockUser();
  const unblockUser = useUnblockUser();

  const isSelf = currentUser?.id === id;
  const isBlocked = useMemo(
    () => blockedUsers.some((b) => b.blocked_id === id),
    [blockedUsers, id]
  );

  const relation = useMemo(() => {
    if (!currentUser || isSelf) return null;
    return (
      friendships.find(
        (f) =>
          (f.requester_id === currentUser.id && f.addressee_id === id) ||
          (f.addressee_id === currentUser.id && f.requester_id === id)
      ) || null
    );
  }, [friendships, currentUser, id, isSelf]);

  const isFriend = isSelf || relation?.status === "accepted";

  const friendShows = libraryQuery.data?.shows || [];
  const friendEpisodes = libraryQuery.data?.episodes || [];
  const friendMovies = libraryQuery.data?.movies || [];

  const commonShows = useMemo(() => {
    if (isSelf || !isFriend) return [];
    const mySet = new Set(myShows.map((s) => s.tmdb_id));
    return friendShows.filter((s) => mySet.has(s.tmdb_id));
  }, [myShows, friendShows, isSelf, isFriend]);

  const compatibilityPct = useMemo(() => {
    if (isSelf || !isFriend || friendShows.length === 0 || myShows.length === 0) return null;
    const denom = Math.min(myShows.length, friendShows.length);
    return Math.min(100, Math.round((commonShows.length / denom) * 100));
  }, [isSelf, isFriend, friendShows.length, myShows.length, commonShows.length]);

  const stats = useMemo(() => {
    const tvMinutes = friendEpisodes.reduce((acc, e) => acc + (e.runtime_minutes || 45), 0);
    const watchedMovies = friendMovies.filter((m) => m.status === "watched");
    const mvMinutes = watchedMovies.reduce((acc, m) => acc + (m.runtime_minutes || 110), 0);
    return {
      totalTime: formatWatchTime(tvMinutes + mvMinutes),
      episodesCount: friendEpisodes.length,
      moviesCount: watchedMovies.length,
    };
  }, [friendEpisodes, friendMovies]);

  const badges = useMemo(
    () =>
      computeUserBadges({
        shows: friendShows,
        episodes: friendEpisodes,
        movies: friendMovies,
        friendsCount: isFriend ? 1 : 0,
      }).filter((b) => b.unlocked),
    [friendShows, friendEpisodes, friendMovies, isFriend]
  );

  const favoriteShows = useMemo(
    () => friendShows.filter((s) => s.is_favorite).slice(0, 10),
    [friendShows]
  );

  const profile = profileQuery.data;

  return (
    <AppShell>
      <button
        type="button"
        onClick={() => router.back()}
        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      {profileQuery.isLoading ? (
        <div className="flex items-center justify-center py-24 text-zinc-400">
          <Loader2 className="mr-2 h-6 w-6 animate-spin text-[#F5C518]" />
          Carregando perfil...
        </div>
      ) : !profile ? (
        <div className="rounded-2xl border border-[#232630] bg-[#16181D] p-8 text-center text-sm text-zinc-400">
          Perfil não encontrado.
        </div>
      ) : (
        <div className="space-y-8">
          {/* Header */}
          <div className="flex flex-col gap-5 rounded-3xl border border-[#232630] bg-[#16181D] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-xl font-black text-[#0E0F12]"
                style={{ backgroundColor: profile.avatar_color || "#F5C518" }}
              >
                {getInitials(profile.display_name)}
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-white">{profile.display_name}</h1>
                <p className="text-sm font-medium text-[#F5C518]">@{profile.username}</p>
                {profile.bio && <p className="mt-1 text-sm text-zinc-300">{profile.bio}</p>}
              </div>
            </div>

            {!isSelf && (
              <div className="flex flex-wrap gap-2">
                {isBlocked ? (
                  <button
                    type="button"
                    disabled={unblockUser.isPending}
                    onClick={() => unblockUser.mutate(profile.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Desbloquear
                  </button>
                ) : (
                  <>
                    {relation?.status === "accepted" ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300">
                          <UserCheck className="h-4 w-4" />
                          Amigos
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Remover ${profile.display_name} dos amigos?`)) {
                              deleteFriendship.mutate(relation.id);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                        >
                          <UserMinus className="h-4 w-4" />
                          Desfazer
                        </button>
                      </>
                    ) : relation?.status === "pending" &&
                      relation.requester_id === currentUser?.id ? (
                      <button
                        type="button"
                        onClick={() => deleteFriendship.mutate(relation.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#2E3340] px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-red-300"
                      >
                        <Clock className="h-4 w-4" />
                        Pedido enviado (Cancelar)
                      </button>
                    ) : relation?.status === "pending" ? (
                      <button
                        type="button"
                        onClick={() => acceptRequest.mutate(relation.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0E0F12] hover:bg-[#FFD338]"
                      >
                        <Check className="h-4 w-4" strokeWidth={3} />
                        Aceitar solicitação
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={sendRequest.isPending}
                        onClick={() => sendRequest.mutate(profile.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C518] px-4 py-2.5 text-sm font-bold text-[#0E0F12] hover:bg-[#FFD338]"
                      >
                        <UserPlus className="h-4 w-4" />
                        Adicionar amigo
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setReportOpen(true)}
                      title="Denunciar usuário"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#2E3340] bg-[#0E0F12] px-3 py-2 text-xs font-semibold text-zinc-400 hover:border-amber-500/50 hover:text-amber-300"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Denunciar
                    </button>

                    <button
                      type="button"
                      disabled={blockUser.isPending}
                      onClick={() => {
                        if (
                          confirm(
                            `Bloquear ${profile.display_name}? A amizade será desfeita e os comentários dele ficarão ocultos para você.`
                          )
                        ) {
                          blockUser.mutate(profile.id);
                        }
                      }}
                      title="Bloquear usuário"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Bloquear
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {isBlocked ? (
            <div className="rounded-3xl border border-red-500/30 bg-[#16181D] px-6 py-16 text-center">
              <Ban className="mx-auto mb-3 h-10 w-10 text-red-400" />
              <h2 className="text-base font-bold text-white">Você bloqueou este usuário</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-zinc-400">
                Os comentários, atividades e biblioteca de {profile.display_name} estão
                ocultos para você.
              </p>
              <button
                type="button"
                disabled={unblockUser.isPending}
                onClick={() => unblockUser.mutate(profile.id)}
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
              >
                <ShieldCheck className="h-4 w-4" />
                Desbloquear usuário
              </button>
            </div>
          ) : !isFriend ? (
            <div className="rounded-3xl border border-[#232630] bg-[#16181D] px-6 py-16 text-center">
              <Lock className="mx-auto mb-3 h-10 w-10 text-zinc-500" />
              <h2 className="text-base font-bold text-white">Biblioteca privada para amigos</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-zinc-400">
                Envie uma solicitação de amizade para ver as séries, filmes, conquistas e
                compatibilidade com {profile.display_name}.
              </p>
            </div>
          ) : (
            <>
              {/* Stats */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#232630] bg-[#16181D] p-5">
                  <p className="text-xs font-semibold uppercase text-zinc-400">Tempo assistido</p>
                  <p className="mt-2 text-xl font-extrabold text-white">{stats.totalTime.label}</p>
                </div>
                <div className="rounded-2xl border border-[#232630] bg-[#16181D] p-5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-zinc-400">
                    <Tv className="h-3.5 w-3.5 text-[#F5C518]" /> Séries & Episódios
                  </p>
                  <p className="mt-2 text-xl font-extrabold text-white">
                    {friendShows.length} séries · {stats.episodesCount} eps
                  </p>
                </div>
                <div className="rounded-2xl border border-[#232630] bg-[#16181D] p-5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-zinc-400">
                    <Film className="h-3.5 w-3.5 text-[#F5C518]" /> Filmes Assistidos
                  </p>
                  <p className="mt-2 text-xl font-extrabold text-white">{stats.moviesCount}</p>
                </div>
              </div>

              {/* Common Shows */}
              {!isSelf && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#F5C518]" />
                      <h2 className="text-lg font-bold text-white">
                        Séries em Comum ({commonShows.length})
                      </h2>
                    </div>
                    {compatibilityPct !== null && (
                      <span className="rounded-xl bg-[#F5C518]/15 px-3 py-1 text-xs font-bold text-[#F5C518]">
                        {compatibilityPct}% de compatibilidade
                      </span>
                    )}
                  </div>

                  {commonShows.length === 0 ? (
                    <p className="rounded-2xl border border-[#232630] bg-[#16181D] py-8 text-center text-sm text-zinc-500">
                      Vocês ainda não têm séries em comum na biblioteca.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                      {commonShows.slice(0, 10).map((s) => (
                        <MediaCard
                          key={s.tmdb_id}
                          id={s.tmdb_id}
                          type="tv"
                          title={s.title}
                          posterPath={s.poster_path}
                          rating={s.rating ?? undefined}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Unlocked Badges */}
              {badges.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#F5C518]" />
                    <h2 className="text-lg font-bold text-white">Conquistas Desbloqueadas</h2>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {badges.map((b) => (
                      <div
                        key={b.id}
                        className="inline-flex items-center gap-2 rounded-2xl border border-[#F5C518]/40 bg-[#1A1812] px-3.5 py-2 text-xs font-bold text-[#F5C518]"
                      >
                        <span className="text-base">{b.emoji}</span>
                        <span>{b.title}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Favorites */}
              {favoriteShows.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 fill-rose-400 text-rose-400" />
                    <h2 className="text-lg font-bold text-white">Séries Favoritas</h2>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                    {favoriteShows.map((s) => (
                      <MediaCard
                        key={s.tmdb_id}
                        id={s.tmdb_id}
                        type="tv"
                        title={s.title}
                        posterPath={s.poster_path}
                        rating={s.rating ?? undefined}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Recent Shows */}
              {friendShows.length > 0 && (
                <section className="space-y-4">
                  <h2 className="text-lg font-bold text-white">Séries de {profile.display_name}</h2>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                    {friendShows.slice(0, 15).map((s) => (
                      <MediaCard
                        key={s.tmdb_id}
                        id={s.tmdb_id}
                        type="tv"
                        title={s.title}
                        posterPath={s.poster_path}
                        rating={s.rating ?? undefined}
                      />
                    ))}
                  </div>
                </section>
              )}

              {isSelf && (
                <div className="text-center">
                  <Link href="/perfil" className="text-xs font-semibold text-[#F5C518] hover:underline">
                    Editar meu perfil completo →
                  </Link>
                </div>
              )}
            </>
          )}

          <ReportModal
            open={reportOpen}
            onClose={() => setReportOpen(false)}
            targetType="user"
            targetUserId={profile.id}
            targetLabel={`${profile.display_name} (@${profile.username})`}
          />
        </div>
      )}
    </AppShell>
  );
}
