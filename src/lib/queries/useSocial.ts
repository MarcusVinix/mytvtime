"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { CLIENT_CACHE_MS } from "@/lib/cache";
import type {
  CommentMediaType,
  Friendship,
  MediaComment,
  ReportReason,
  UserBlock,
  UserMovie,
  UserProfile,
  UserShow,
  WatchedEpisode,
} from "@/types";

export const SOCIAL_KEYS = {
  myProfile: ["social", "myProfile"] as const,
  friendships: ["social", "friendships"] as const,
  blocks: ["social", "blocks"] as const,
  searchProfiles: (q: string) => ["social", "search", q] as const,
  profile: (id: string) => ["social", "profile", id] as const,
  friendLibrary: (id: string) => ["social", "friendLibrary", id] as const,
  feed: (ids: string[]) => ["social", "feed", ids.join(",")] as const,
  comments: (
    mediaType: CommentMediaType,
    tmdbId: number,
    seasonNumber?: number | null,
    episodeNumber?: number | null
  ) =>
    ["social", "comments", mediaType, tmdbId, seasonNumber ?? null, episodeNumber ?? null] as const,
};

function sanitizeUsername(base: string, userId: string): string {
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 18);
  const suffix = userId.replace(/-/g, "").slice(0, 4);
  const candidate = `${clean || "user"}_${suffix}`;
  return candidate.length >= 3 ? candidate.slice(0, 24) : `usr_${suffix}`;
}

export function useMyProfile() {
  const supabase = createClient();
  return useQuery({
    queryKey: SOCIAL_KEYS.myProfile,
    staleTime: CLIENT_CACHE_MS.library,
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: existing, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error) throw error;
      if (existing) return existing as UserProfile;

      // Auto-provision profile on first visit
      const emailPrefix = (user.email || "usuario").split("@")[0];
      const username = sanitizeUsername(emailPrefix, user.id);
      const displayName = emailPrefix.slice(0, 40) || "Usuário";

      const { data: created, error: insertErr } = await supabase
        .from("profiles")
        .insert({
          id: user.id,
          username,
          display_name: displayName,
        })
        .select("*")
        .single();

      if (insertErr) throw insertErr;
      return created as UserProfile;
    },
  });
}

export function useUpdateProfile() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (patch: {
      username?: string;
      display_name?: string;
      bio?: string | null;
      avatar_color?: string;
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

      const cleanPatch: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (patch.username !== undefined) {
        const u = patch.username.trim().toLowerCase();
        if (!/^[a-z0-9_]{3,24}$/.test(u)) {
          throw new Error("O @usuário deve ter 3 a 24 caracteres (letras, números e _).");
        }
        cleanPatch.username = u;
      }
      if (patch.display_name !== undefined) {
        const d = patch.display_name.trim();
        if (!d) throw new Error("O nome de exibição não pode ficar vazio.");
        cleanPatch.display_name = d.slice(0, 50);
      }
      if (patch.bio !== undefined) {
        cleanPatch.bio = patch.bio?.trim().slice(0, 200) || null;
      }
      if (patch.avatar_color !== undefined) {
        if (!/^#[0-9A-Fa-f]{6}$/.test(patch.avatar_color)) {
          throw new Error("Cor de avatar inválida.");
        }
        cleanPatch.avatar_color = patch.avatar_color;
      }

      const { data, error } = await supabase
        .from("profiles")
        .update(cleanPatch)
        .eq("id", user.id)
        .select("*")
        .single();

      if (error) {
        if (error.code === "23505") {
          throw new Error("Esse @usuário já está em uso. Escolha outro.");
        }
        throw error;
      }
      return data as UserProfile;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SOCIAL_KEYS.myProfile });
    },
  });
}

export function useSearchProfiles(query: string) {
  const supabase = createClient();
  const safe = query
    .trim()
    .replace(/^@/, "")
    .replace(/[,().%*\\]/g, "")
    .trim();

  return useQuery({
    queryKey: SOCIAL_KEYS.searchProfiles(safe),
    enabled: safe.length >= 2,
    queryFn: async () => {
      const pattern = `%${safe}%`;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .or(`username.ilike.${pattern},display_name.ilike.${pattern}`)
        .limit(20);
      if (error) throw error;
      return (data || []) as UserProfile[];
    },
  });
}

export function useFriendships() {
  const supabase = createClient();
  return useQuery({
    queryKey: SOCIAL_KEYS.friendships,
    staleTime: CLIENT_CACHE_MS.library,
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [] as Friendship[];

      const { data, error } = await supabase
        .from("friendships")
        .select(
          "*, requester:profiles!friendships_requester_id_fkey(*), addressee:profiles!friendships_addressee_id_fkey(*)"
        )
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
        .order("updated_at", { ascending: false });

      if (error) throw error;
      return (data || []) as Friendship[];
    },
  });
}

export function useSendFriendRequest() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (addresseeId: string) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");
      if (user.id === addresseeId) throw new Error("Você não pode adicionar a si mesmo.");

      const { error } = await supabase.from("friendships").insert({
        requester_id: user.id,
        addressee_id: addresseeId,
        status: "pending",
      });
      if (error) {
        if (error.code === "23505") {
          throw new Error("Já existe um pedido ou amizade com esta pessoa.");
        }
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SOCIAL_KEYS.friendships });
    },
  });
}

export function useAcceptFriendRequest() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (friendshipId: string) => {
      const { error } = await supabase
        .from("friendships")
        .update({ status: "accepted", updated_at: new Date().toISOString() })
        .eq("id", friendshipId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SOCIAL_KEYS.friendships });
    },
  });
}

export function useDeleteFriendship() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (friendshipId: string) => {
      const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SOCIAL_KEYS.friendships });
    },
  });
}

export function useFriendProfileAndLibrary(userId: string) {
  const supabase = createClient();

  const profileQuery = useQuery({
    queryKey: SOCIAL_KEYS.profile(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      return data as UserProfile | null;
    },
  });

  const libraryQuery = useQuery({
    queryKey: SOCIAL_KEYS.friendLibrary(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      const [showsRes, episodesRes, moviesRes] = await Promise.all([
        supabase
          .from("user_shows")
          .select(
            "id, user_id, tmdb_id, title, poster_path, backdrop_path, status, total_episodes, number_of_seasons, rating, reaction, is_favorite, rewatch_count, genres, updated_at, created_at"
          )
          .eq("user_id", userId)
          .order("updated_at", { ascending: false }),
        supabase
          .from("watched_episodes")
          .select(
            "id, user_id, tmdb_show_id, season_number, episode_number, runtime_minutes, rating, reaction, watched_at"
          )
          .eq("user_id", userId)
          .order("watched_at", { ascending: false })
          .limit(200),
        supabase
          .from("user_movies")
          .select(
            "id, user_id, tmdb_id, title, poster_path, backdrop_path, release_date, status, runtime_minutes, rating, reaction, is_favorite, rewatch_count, genres, watched_at, updated_at, created_at"
          )
          .eq("user_id", userId)
          .order("updated_at", { ascending: false }),
      ]);

      return {
        shows: (showsRes.data || []) as UserShow[],
        episodes: (episodesRes.data || []) as WatchedEpisode[],
        movies: (moviesRes.data || []) as UserMovie[],
      };
    },
  });

  return { profileQuery, libraryQuery };
}

export interface FeedActivityItem {
  id: string;
  userId: string;
  type: "episode" | "movie" | "comment";
  title: string;
  subtitle: string;
  href: string;
  rating?: number | null;
  reaction?: string | null;
  isSpoiler?: boolean;
  at: string;
}

export function useFriendsActivityFeed(friendIds: string[]) {
  const supabase = createClient();

  return useQuery({
    queryKey: SOCIAL_KEYS.feed(friendIds),
    enabled: friendIds.length > 0,
    staleTime: CLIENT_CACHE_MS.library,
    queryFn: async () => {
      const [showsRes, episodesRes, moviesRes, commentsRes] = await Promise.all([
        supabase
          .from("user_shows")
          .select("user_id, tmdb_id, title")
          .in("user_id", friendIds),
        supabase
          .from("watched_episodes")
          .select(
            "id, user_id, tmdb_show_id, season_number, episode_number, rating, reaction, watched_at"
          )
          .in("user_id", friendIds)
          .order("watched_at", { ascending: false })
          .limit(30),
        supabase
          .from("user_movies")
          .select("id, user_id, tmdb_id, title, rating, reaction, watched_at")
          .in("user_id", friendIds)
          .eq("status", "watched")
          .not("watched_at", "is", null)
          .order("watched_at", { ascending: false })
          .limit(20),
        supabase
          .from("comments")
          .select(
            "id, user_id, media_type, tmdb_id, season_number, episode_number, content, is_spoiler, created_at"
          )
          .in("user_id", friendIds)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

      const showTitles = new Map<string, string>();
      for (const s of showsRes.data || []) {
        showTitles.set(`${s.user_id}-${s.tmdb_id}`, s.title);
        if (!showTitles.has(`any-${s.tmdb_id}`)) {
          showTitles.set(`any-${s.tmdb_id}`, s.title);
        }
      }

      const items: FeedActivityItem[] = [];

      for (const ep of episodesRes.data || []) {
        const showName =
          showTitles.get(`${ep.user_id}-${ep.tmdb_show_id}`) ||
          showTitles.get(`any-${ep.tmdb_show_id}`) ||
          `Série #${ep.tmdb_show_id}`;
        const code = `T${String(ep.season_number).padStart(2, "0")}E${String(
          ep.episode_number
        ).padStart(2, "0")}`;
        items.push({
          id: `ep-${ep.id}`,
          userId: ep.user_id,
          type: "episode",
          title: showName,
          subtitle: `Assistiu ${code}`,
          href: `/series/${ep.tmdb_show_id}`,
          rating: ep.rating,
          reaction: ep.reaction,
          at: ep.watched_at,
        });
      }

      for (const m of moviesRes.data || []) {
        if (!m.watched_at) continue;
        items.push({
          id: `mv-${m.id}`,
          userId: m.user_id,
          type: "movie",
          title: m.title,
          subtitle: "Assistiu ao filme",
          href: `/filmes/${m.tmdb_id}`,
          rating: m.rating,
          reaction: m.reaction,
          at: m.watched_at,
        });
      }

      for (const c of commentsRes.data || []) {
        const href = c.media_type === "movie" ? `/filmes/${c.tmdb_id}` : `/series/${c.tmdb_id}`;
        const label =
          c.media_type === "episode" && c.season_number != null && c.episode_number != null
            ? `${showTitles.get(`any-${c.tmdb_id}`) || `Série #${c.tmdb_id}`} (T${String(
                c.season_number
              ).padStart(2, "0")}E${String(c.episode_number).padStart(2, "0")})`
            : c.media_type === "tv"
            ? showTitles.get(`any-${c.tmdb_id}`) || `Série #${c.tmdb_id}`
            : `Filme #${c.tmdb_id}`;

        items.push({
          id: `cm-${c.id}`,
          userId: c.user_id,
          type: "comment",
          title: label,
          subtitle: c.is_spoiler ? "Comentou (contém spoiler)" : `“${c.content}”`,
          href,
          isSpoiler: c.is_spoiler,
          at: c.created_at,
        });
      }

      return items
        .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
        .slice(0, 35);
    },
  });
}

export function useComments(
  mediaType: CommentMediaType,
  tmdbId: number,
  seasonNumber?: number | null,
  episodeNumber?: number | null
) {
  const supabase = createClient();

  return useQuery({
    queryKey: SOCIAL_KEYS.comments(mediaType, tmdbId, seasonNumber, episodeNumber),
    enabled: Boolean(tmdbId),
    queryFn: async () => {
      let query = supabase
        .from("comments")
        .select("*, profile:profiles!comments_user_id_fkey(*), comment_likes(user_id)")
        .eq("media_type", mediaType)
        .eq("tmdb_id", tmdbId)
        .order("created_at", { ascending: false })
        .limit(100);

      if (mediaType === "episode") {
        query = query
          .eq("season_number", seasonNumber ?? 0)
          .eq("episode_number", episodeNumber ?? 0);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as MediaComment[];
    },
  });
}

export function useAddComment() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      mediaType,
      tmdbId,
      seasonNumber = null,
      episodeNumber = null,
      content,
      isSpoiler = false,
    }: {
      mediaType: CommentMediaType;
      tmdbId: number;
      seasonNumber?: number | null;
      episodeNumber?: number | null;
      content: string;
      isSpoiler?: boolean;
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

      const clean = content.trim();
      if (!clean) throw new Error("Escreva um comentário antes de enviar.");

      // Guarantee profile exists before commenting
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (!existingProfile) {
        const emailPrefix = (user.email || "usuario").split("@")[0];
        await supabase.from("profiles").insert({
          id: user.id,
          username: sanitizeUsername(emailPrefix, user.id),
          display_name: emailPrefix.slice(0, 40) || "Usuário",
        });
      }

      const { error } = await supabase.from("comments").insert({
        user_id: user.id,
        media_type: mediaType,
        tmdb_id: tmdbId,
        season_number: mediaType === "episode" ? seasonNumber : null,
        episode_number: mediaType === "episode" ? episodeNumber : null,
        content: clean.slice(0, 1000),
        is_spoiler: isSpoiler,
      });
      if (error) throw error;
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: SOCIAL_KEYS.comments(
          vars.mediaType,
          vars.tmdbId,
          vars.seasonNumber,
          vars.episodeNumber
        ),
      });
    },
  });
}

export function useDeleteComment() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      commentId,
    }: {
      commentId: string;
      mediaType: CommentMediaType;
      tmdbId: number;
      seasonNumber?: number | null;
      episodeNumber?: number | null;
    }) => {
      const { error } = await supabase.from("comments").delete().eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: SOCIAL_KEYS.comments(
          vars.mediaType,
          vars.tmdbId,
          vars.seasonNumber,
          vars.episodeNumber
        ),
      });
    },
  });
}

export function useToggleCommentLike() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      commentId,
      liked,
    }: {
      commentId: string;
      liked: boolean;
      mediaType: CommentMediaType;
      tmdbId: number;
      seasonNumber?: number | null;
      episodeNumber?: number | null;
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

      if (liked) {
        const { error } = await supabase
          .from("comment_likes")
          .delete()
          .eq("comment_id", commentId)
          .eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("comment_likes").upsert(
          { comment_id: commentId, user_id: user.id },
          { onConflict: "comment_id,user_id" }
        );
        if (error) throw error;
      }
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({
        queryKey: SOCIAL_KEYS.comments(
          vars.mediaType,
          vars.tmdbId,
          vars.seasonNumber,
          vars.episodeNumber
        ),
      });
    },
  });
}

export function useBlockedUsers() {
  const supabase = createClient();
  return useQuery({
    queryKey: SOCIAL_KEYS.blocks,
    staleTime: CLIENT_CACHE_MS.library,
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [] as UserBlock[];

      const { data, error } = await supabase
        .from("user_blocks")
        .select("*, blocked:profiles!user_blocks_blocked_id_fkey(*)")
        .eq("blocker_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as UserBlock[];
    },
  });
}

export function useBlockUser() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (blockedId: string) => {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(blockedId)) {
        throw new Error("ID de usuário inválido.");
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");
      if (user.id === blockedId) throw new Error("Você não pode bloquear a si mesmo.");

      const { error } = await supabase.from("user_blocks").upsert(
        {
          blocker_id: user.id,
          blocked_id: blockedId,
        },
        { onConflict: "blocker_id,blocked_id" }
      );
      if (error) throw error;

      // Also remove any friendship or pending request between the two users
      await supabase
        .from("friendships")
        .delete()
        .or(
          `and(requester_id.eq.${user.id},addressee_id.eq.${blockedId}),and(requester_id.eq.${blockedId},addressee_id.eq.${user.id})`
        );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SOCIAL_KEYS.blocks });
      queryClient.invalidateQueries({ queryKey: SOCIAL_KEYS.friendships });
      queryClient.invalidateQueries({ queryKey: ["social", "feed"] });
    },
  });
}

export function useUnblockUser() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (blockedId: string) => {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(blockedId)) {
        throw new Error("ID de usuário inválido.");
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

      const { error } = await supabase
        .from("user_blocks")
        .delete()
        .eq("blocker_id", user.id)
        .eq("blocked_id", blockedId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SOCIAL_KEYS.blocks });
      queryClient.invalidateQueries({ queryKey: ["social", "feed"] });
    },
  });
}

export function useReportContent() {
  const supabase = createClient();

  return useMutation({
    mutationFn: async ({
      targetType,
      targetCommentId = null,
      targetUserId = null,
      reason,
      details = null,
    }: {
      targetType: "comment" | "user";
      targetCommentId?: string | null;
      targetUserId?: string | null;
      reason: ReportReason;
      details?: string | null;
    }) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

      const { error } = await supabase.from("content_reports").insert({
        reporter_id: user.id,
        target_type: targetType,
        target_comment_id: targetCommentId,
        target_user_id: targetUserId,
        reason,
        details: details?.trim().slice(0, 500) || null,
        status: "open",
      });
      if (error) throw error;
    },
  });
}
