"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Check,
  Clock,
  Film,
  Loader2,
  MessageCircle,
  Search,
  Star,
  Tv,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useCurrentUser } from "@/lib/queries/useLibrary";
import {
  useAcceptFriendRequest,
  useBlockedUsers,
  useDeleteFriendship,
  useFriendsActivityFeed,
  useFriendships,
  useMyProfile,
  useSearchProfiles,
  useSendFriendRequest,
} from "@/lib/queries/useSocial";
import type { Friendship, UserProfile } from "@/types";

type FriendsTab = "feed" | "friends" | "search";

function getInitials(name?: string | null): string {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

function formatAgo(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "agora";
  if (mins < 60) return `há ${mins}min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `há ${hrs}h`;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(
    new Date(iso)
  );
}

export default function AmigosPage() {
  const [tab, setTab] = useState<FriendsTab>("feed");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data: user } = useCurrentUser();
  const { data: myProfile } = useMyProfile();
  const { data: friendships = [], isLoading: loadingFriends } = useFriendships();
  const { data: blockedUsers = [] } = useBlockedUsers();
  const { data: searchResults = [], isLoading: loadingSearch } =
    useSearchProfiles(debouncedSearch);

  const blockedIdSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.blocked_id)),
    [blockedUsers]
  );

  const sendRequest = useSendFriendRequest();
  const acceptRequest = useAcceptFriendRequest();
  const deleteFriendship = useDeleteFriendship();

  const { acceptedFriends, incomingRequests, outgoingRequests, friendshipByUserId } =
    useMemo(() => {
      const accepted: { friendship: Friendship; profile: UserProfile }[] = [];
      const incoming: { friendship: Friendship; profile: UserProfile }[] = [];
      const outgoing: { friendship: Friendship; profile: UserProfile }[] = [];
      const map = new Map<string, Friendship>();

      if (!user) {
        return {
          acceptedFriends: accepted,
          incomingRequests: incoming,
          outgoingRequests: outgoing,
          friendshipByUserId: map,
        };
      }

      for (const f of friendships) {
        const isRequester = f.requester_id === user.id;
        const otherId = isRequester ? f.addressee_id : f.requester_id;
        const otherProfile = isRequester ? f.addressee : f.requester;
        map.set(otherId, f);
        if (!otherProfile) continue;

        if (f.status === "accepted") {
          accepted.push({ friendship: f, profile: otherProfile });
        } else if (isRequester) {
          outgoing.push({ friendship: f, profile: otherProfile });
        } else {
          incoming.push({ friendship: f, profile: otherProfile });
        }
      }

      return {
        acceptedFriends: accepted,
        incomingRequests: incoming,
        outgoingRequests: outgoing,
        friendshipByUserId: map,
      };
    }, [friendships, user]);

  const friendProfileMap = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const item of acceptedFriends) {
      map.set(item.profile.id, item.profile);
    }
    return map;
  }, [acceptedFriends]);

  const friendIds = useMemo(
    () => acceptedFriends.map((item) => item.profile.id),
    [acceptedFriends]
  );

  const { data: rawFeed = [], isLoading: loadingFeed } = useFriendsActivityFeed(friendIds);
  const feed = useMemo(
    () => rawFeed.filter((item) => !blockedIdSet.has(item.userId)),
    [rawFeed, blockedIdSet]
  );

  async function handleSendRequest(targetId: string) {
    setFeedback(null);
    try {
      await sendRequest.mutateAsync(targetId);
      setFeedback("Solicitação de amizade enviada!");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Erro ao enviar solicitação.");
    }
  }

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Amigos & Comunidade
          </h1>
          <p className="text-sm text-zinc-400">
            Acompanhe o que seus amigos estão assistindo e descubra novas pessoas
            {myProfile ? (
              <>
                {" "}
                · Seu perfil:{" "}
                <span className="font-semibold text-[#F5C518]">@{myProfile.username}</span>
              </>
            ) : null}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setTab("search")}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5C518] px-4 py-2.5 text-sm font-bold text-[#0E0F12] hover:bg-[#FFD338]"
        >
          <UserPlus className="h-4 w-4" />
          Encontrar pessoas
        </button>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {[
          { id: "feed" as const, label: "Feed dos Amigos", count: feed.length },
          {
            id: "friends" as const,
            label: "Meus Amigos",
            count: acceptedFriends.length + incomingRequests.length,
          },
          { id: "search" as const, label: "Pesquisar Pessoas", count: null },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab === t.id
                ? "bg-[#F5C518] text-[#0E0F12]"
                : "border border-[#232630] bg-[#16181D] text-zinc-300 hover:text-white"
            }`}
          >
            {t.label}
            {t.count !== null && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${
                  tab === t.id ? "bg-black/15 text-[#0E0F12]" : "bg-[#232630] text-zinc-400"
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="mb-5 rounded-2xl border border-[#F5C518]/40 bg-[#1A1812] px-4 py-3 text-xs text-[#F5C518]">
          {feedback}
        </div>
      )}

      {/* Incoming friend requests banner even when on Feed tab */}
      {tab === "feed" && incomingRequests.length > 0 && (
        <div className="mb-6 rounded-2xl border border-[#F5C518]/40 bg-[#1A1812] p-4">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#F5C518]">
            Solicitações de amizade pendentes ({incomingRequests.length})
          </p>
          <div className="space-y-2">
            {incomingRequests.map(({ friendship, profile }) => (
              <div
                key={friendship.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#121419] px-3.5 py-2.5"
              >
                <Link href={`/amigos/${profile.id}`} className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-[#0E0F12]"
                    style={{ backgroundColor: profile.avatar_color || "#F5C518" }}
                  >
                    {getInitials(profile.display_name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{profile.display_name}</p>
                    <p className="truncate text-xs text-zinc-400">@{profile.username}</p>
                  </div>
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => acceptRequest.mutate(friendship.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#F5C518] px-3 py-1.5 text-xs font-bold text-[#0E0F12] hover:bg-[#FFD338]"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    Aceitar
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFriendship.mutate(friendship.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#2E3340] px-2.5 py-1.5 text-xs font-semibold text-zinc-400 hover:text-red-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "feed" ? (
        loadingFriends || loadingFeed ? (
          <div className="flex items-center justify-center py-20 text-zinc-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#F5C518]" />
            Carregando feed dos amigos...
          </div>
        ) : acceptedFriends.length === 0 ? (
          <div className="rounded-3xl border border-[#232630] bg-[#16181D] px-6 py-16 text-center">
            <Users className="mx-auto mb-4 h-12 w-12 text-[#F5C518]" />
            <h2 className="text-lg font-bold text-white">Seu feed ainda está vazio</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
              Pesquise amigos pelo nome ou @usuário e envie uma solicitação para acompanhar o que
              eles estão assistindo e comentando.
            </p>
            <button
              type="button"
              onClick={() => setTab("search")}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F5C518] px-5 py-3 text-sm font-bold text-[#0E0F12] hover:bg-[#FFD338]"
            >
              <Search className="h-4 w-4" />
              Pesquisar pessoas
            </button>
          </div>
        ) : feed.length === 0 ? (
          <div className="rounded-3xl border border-[#232630] bg-[#16181D] px-6 py-14 text-center">
            <Activity className="mx-auto mb-3 h-10 w-10 text-zinc-500" />
            <p className="text-sm text-zinc-400">
              Seus amigos ainda não registraram atividades recentes.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {feed.map((item) => {
              const friend = friendProfileMap.get(item.userId);
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3.5 rounded-2xl border border-[#232630] bg-[#16181D] p-4 transition-colors hover:border-[#F5C518]/40"
                >
                  <Link href={`/amigos/${item.userId}`} className="shrink-0">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold text-[#0E0F12]"
                      style={{ backgroundColor: friend?.avatar_color || "#F5C518" }}
                    >
                      {getInitials(friend?.display_name)}
                    </div>
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm text-zinc-300">
                        <Link
                          href={`/amigos/${item.userId}`}
                          className="font-bold text-white hover:text-[#F5C518]"
                        >
                          {friend?.display_name || "Amigo"}
                        </Link>{" "}
                        <span className="text-zinc-400">
                          {item.type === "comment" ? "comentou em" : "em"}
                        </span>{" "}
                        <Link
                          href={item.href}
                          className="font-bold text-[#F5C518] hover:underline"
                        >
                          {item.title}
                        </Link>
                      </p>
                      <span className="text-[11px] text-zinc-500">{formatAgo(item.at)}</span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                      {item.type === "episode" && <Tv className="h-3.5 w-3.5 text-[#F5C518]" />}
                      {item.type === "movie" && <Film className="h-3.5 w-3.5 text-sky-400" />}
                      {item.type === "comment" && (
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                      <span className="line-clamp-2">{item.subtitle}</span>
                      {item.rating ? (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#F5C518]/15 px-1.5 py-0.5 font-bold text-[#F5C518]">
                          <Star className="h-3 w-3 fill-[#F5C518]" />
                          {item.rating}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : tab === "friends" ? (
        <div className="space-y-6">
          {/* Incoming */}
          {incomingRequests.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5C518]">
                Solicitações Recebidas ({incomingRequests.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {incomingRequests.map(({ friendship, profile }) => (
                  <div
                    key={friendship.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#F5C518]/40 bg-[#16181D] p-4"
                  >
                    <Link href={`/amigos/${profile.id}`} className="flex items-center gap-3 min-w-0">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-[#0E0F12]"
                        style={{ backgroundColor: profile.avatar_color || "#F5C518" }}
                      >
                        {getInitials(profile.display_name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-white">{profile.display_name}</p>
                        <p className="truncate text-xs text-zinc-400">@{profile.username}</p>
                      </div>
                    </Link>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => acceptRequest.mutate(friendship.id)}
                        className="rounded-xl bg-[#F5C518] px-3 py-2 text-xs font-bold text-[#0E0F12] hover:bg-[#FFD338]"
                      >
                        Aceitar
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteFriendship.mutate(friendship.id)}
                        className="rounded-xl border border-[#2E3340] px-2.5 py-2 text-xs text-zinc-400 hover:text-red-300"
                      >
                        Recusar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Accepted Friends */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
              Amigos ({acceptedFriends.length})
            </h2>
            {acceptedFriends.length === 0 ? (
              <p className="rounded-2xl border border-[#232630] bg-[#16181D] py-10 text-center text-sm text-zinc-500">
                Você ainda não tem amigos adicionados.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {acceptedFriends.map(({ friendship, profile }) => (
                  <div
                    key={friendship.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#232630] bg-[#16181D] p-4 hover:border-[#F5C518]/50"
                  >
                    <Link href={`/amigos/${profile.id}`} className="flex items-center gap-3 min-w-0">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-[#0E0F12]"
                        style={{ backgroundColor: profile.avatar_color || "#F5C518" }}
                      >
                        {getInitials(profile.display_name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-white hover:text-[#F5C518]">
                          {profile.display_name}
                        </p>
                        <p className="truncate text-xs text-zinc-400">@{profile.username}</p>
                        {profile.bio && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">{profile.bio}</p>
                        )}
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Remover ${profile.display_name} dos seus amigos?`)) {
                          deleteFriendship.mutate(friendship.id);
                        }
                      }}
                      title="Remover amigo"
                      className="rounded-xl p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Outgoing */}
          {outgoingRequests.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                Pedidos Enviados ({outgoingRequests.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {outgoingRequests.map(({ friendship, profile }) => (
                  <div
                    key={friendship.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#232630] bg-[#16181D] p-4"
                  >
                    <Link href={`/amigos/${profile.id}`} className="flex items-center gap-3 min-w-0">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-[#0E0F12]"
                        style={{ backgroundColor: profile.avatar_color || "#F5C518" }}
                      >
                        {getInitials(profile.display_name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                          {profile.display_name}
                        </p>
                        <p className="truncate text-xs text-zinc-400">@{profile.username}</p>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() => deleteFriendship.mutate(friendship.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#2E3340] px-3 py-1.5 text-xs font-semibold text-zinc-400 hover:text-red-300"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Cancelar
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Search People Tab */
        <div className="space-y-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar pessoas por nome ou @usuario (mínimo 2 letras)..."
              className="w-full rounded-2xl border border-[#2A2E3A] bg-[#16181D] py-3.5 pl-12 pr-11 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#F5C518]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {debouncedSearch.length < 2 ? (
            <div className="rounded-3xl border border-[#232630] bg-[#16181D] px-6 py-12 text-center text-sm text-zinc-400">
              Digite o nome ou <strong>@usuário</strong> de quem você quer adicionar no Watchly.
            </div>
          ) : loadingSearch ? (
            <div className="flex items-center justify-center py-12 text-zinc-400">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#F5C518]" />
              Buscando pessoas...
            </div>
          ) : searchResults.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500">
              Nenhuma pessoa encontrada com &ldquo;{debouncedSearch}&rdquo;.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {searchResults
                .filter((p) => p.id !== user?.id && !blockedIdSet.has(p.id))
                .map((profile) => {
                  const existing = friendshipByUserId.get(profile.id);
                  const isAccepted = existing?.status === "accepted";
                  const isPendingSent =
                    existing?.status === "pending" && existing.requester_id === user?.id;
                  const isPendingReceived =
                    existing?.status === "pending" && existing.addressee_id === user?.id;

                  return (
                    <div
                      key={profile.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#232630] bg-[#16181D] p-4"
                    >
                      <Link href={`/amigos/${profile.id}`} className="flex items-center gap-3 min-w-0">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-[#0E0F12]"
                          style={{ backgroundColor: profile.avatar_color || "#F5C518" }}
                        >
                          {getInitials(profile.display_name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-white hover:text-[#F5C518]">
                            {profile.display_name}
                          </p>
                          <p className="truncate text-xs text-zinc-400">@{profile.username}</p>
                        </div>
                      </Link>

                      {isAccepted ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
                          <UserCheck className="h-3.5 w-3.5" />
                          Amigos
                        </span>
                      ) : isPendingSent ? (
                        <button
                          type="button"
                          onClick={() => deleteFriendship.mutate(existing!.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#2E3340] px-3 py-1.5 text-xs font-semibold text-zinc-400 hover:text-red-300"
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Pendente
                        </button>
                      ) : isPendingReceived ? (
                        <button
                          type="button"
                          onClick={() => acceptRequest.mutate(existing!.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#F5C518] px-3 py-1.5 text-xs font-bold text-[#0E0F12] hover:bg-[#FFD338]"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          Aceitar
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={sendRequest.isPending}
                          onClick={() => handleSendRequest(profile.id)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#F5C518] px-3.5 py-2 text-xs font-bold text-[#0E0F12] hover:bg-[#FFD338] disabled:opacity-50"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Adicionar
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
