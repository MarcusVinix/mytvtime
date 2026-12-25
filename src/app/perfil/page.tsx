"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Ban,
  BarChart3,
  Bell,
  Clock,
  Download,
  ExternalLink,
  Film,
  Heart,
  History,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  Save,
  Shield,
  Tag,
  Trash2,
  Tv,
  Upload,
  User,
} from "lucide-react";
import { getTmdbImageUrl } from "@/lib/tmdb";
import { computeUserBadges } from "@/lib/badges";
import {
  useBlockedUsers,
  useFriendships,
  useMyProfile,
  useUnblockUser,
  useUpdateProfile,
} from "@/lib/queries/useSocial";
import { AppShell } from "@/components/AppShell";
import { SupportCard } from "@/components/SupportCard";
import { createClient } from "@/lib/supabase/client";
import { useMySubscription } from "@/lib/queries/usePlan";
import {
  LIBRARY_KEYS,
  useCurrentUser,
  usePrivateNotes,
  useUserMovies,
  useUserShows,
  useWatchedEpisodes,
} from "@/lib/queries/useLibrary";
import { formatEpisodeCode, formatWatchTime } from "@/lib/dates";
import type { PrivateNote, UserMovie, UserShow, WatchedEpisode } from "@/types";

const NOTIF_ENABLED_KEY = "mytvtime_notif_enabled";

export default function PerfilPage() {
  const router = useRouter();
  const supabase = createClient();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: user } = useCurrentUser();
  const { data: shows = [] } = useUserShows();
  const { data: episodes = [] } = useWatchedEpisodes();
  const { data: movies = [] } = useUserMovies();
  const { data: privateNotes = [] } = usePrivateNotes();
  const { data: myProfile } = useMyProfile();
  const { data: friendships = [] } = useFriendships();
  const { data: blockedUsers = [] } = useBlockedUsers();
  const { isPro, proEnforced } = useMySubscription();
  const unblockUser = useUnblockUser();
  const updateProfile = useUpdateProfile();

  // Public profile editor state
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarColor, setAvatarColor] = useState("#F5C518");
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (myProfile) {
      setDisplayName(myProfile.display_name || "");
      setUsername(myProfile.username || "");
      setBio(myProfile.bio || "");
      setAvatarColor(myProfile.avatar_color || "#F5C518");
    }
  }, [myProfile]);

  const acceptedFriendsCount = useMemo(
    () => friendships.filter((f) => f.status === "accepted").length,
    [friendships]
  );

  const badges = useMemo(
    () =>
      computeUserBadges({
        shows,
        episodes,
        movies,
        friendsCount: acceptedFriendsCount,
      }),
    [shows, episodes, movies, acceptedFriendsCount]
  );

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileFeedback(null);
    try {
      await updateProfile.mutateAsync({
        display_name: displayName,
        username,
        bio,
        avatar_color: avatarColor,
      });
      setProfileFeedback({ type: "ok", text: "Perfil público atualizado!" });
    } catch (err) {
      setProfileFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Erro ao salvar perfil.",
      });
    }
  }

  // Password change state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Import state
  const [importing, setImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Notifications state
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const [syncingGenres, setSyncingGenres] = useState(false);

  const favorites = useMemo(() => {
    const favShows = shows
      .filter((s) => s.is_favorite)
      .map((s) => ({
        key: `tv-${s.tmdb_id}`,
        href: `/series/${s.tmdb_id}`,
        title: s.title,
        posterPath: s.poster_path,
        type: "Série" as const,
      }));
    const favMovies = movies
      .filter((m) => m.is_favorite)
      .map((m) => ({
        key: `mv-${m.tmdb_id}`,
        href: `/filmes/${m.tmdb_id}`,
        title: m.title,
        posterPath: m.poster_path,
        type: "Filme" as const,
      }));
    return [...favShows, ...favMovies];
  }, [shows, movies]);

  const topGenres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of shows) {
      for (const g of s.genres || []) {
        counts.set(g, (counts.get(g) || 0) + 1);
      }
    }
    for (const m of movies) {
      for (const g of m.genres || []) {
        counts.set(g, (counts.get(g) || 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [shows, movies]);

  const missingGenresCount = useMemo(() => {
    const sMissing = shows.filter((s) => !s.genres || s.genres.length === 0).length;
    const mMissing = movies.filter((m) => !m.genres || m.genres.length === 0).length;
    return sMissing + mMissing;
  }, [shows, movies]);

  async function handleSyncGenres() {
    setSyncingGenres(true);
    try {
      for (const s of shows.filter((x) => !x.genres || x.genres.length === 0)) {
        const res = await fetch(`/api/tmdb/tv/${s.tmdb_id}`);
        if (!res.ok) continue;
        const d = (await res.json()) as { genres?: { name: string }[] };
        const genres = (d.genres || []).map((g) => g.name);
        if (genres.length > 0) {
          await supabase.from("user_shows").update({ genres }).eq("tmdb_id", s.tmdb_id);
        }
      }
      for (const m of movies.filter((x) => !x.genres || x.genres.length === 0)) {
        const res = await fetch(`/api/tmdb/movie/${m.tmdb_id}`);
        if (!res.ok) continue;
        const d = (await res.json()) as { genres?: { name: string }[] };
        const genres = (d.genres || []).map((g) => g.name);
        if (genres.length > 0) {
          await supabase.from("user_movies").update({ genres }).eq("tmdb_id", m.tmdb_id);
        }
      }
      queryClient.invalidateQueries({ queryKey: LIBRARY_KEYS.shows });
      queryClient.invalidateQueries({ queryKey: LIBRARY_KEYS.movies });
    } finally {
      setSyncingGenres(false);
    }
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      setNotifEnabled(localStorage.getItem(NOTIF_ENABLED_KEY) === "true");
    }
  }, []);

  const showTitleMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of shows) map.set(s.tmdb_id, s.title);
    return map;
  }, [shows]);

  const stats = useMemo(() => {
    const tvMinutes = episodes.reduce((acc, ep) => acc + (ep.runtime_minutes || 45), 0);
    const watchedMovies = movies.filter((m) => m.status === "watched");
    const movieMinutes = watchedMovies.reduce((acc, m) => acc + (m.runtime_minutes || 110), 0);

    return {
      showsCount: shows.length,
      episodesCount: episodes.length,
      moviesWatchedCount: watchedMovies.length,
      moviesWatchlistCount: movies.filter((m) => m.status === "watchlist").length,
      tvTime: formatWatchTime(tvMinutes),
      movieTime: formatWatchTime(movieMinutes),
      totalTime: formatWatchTime(tvMinutes + movieMinutes),
    };
  }, [shows, episodes, movies]);

  // Last 6 months activity chart
  const monthlyActivity = useMemo(() => {
    const now = new Date();
    const buckets: { key: string; label: string; episodes: number; movies: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = new Intl.DateTimeFormat("pt-BR", { month: "short" })
        .format(d)
        .replace(".", "");
      buckets.push({ key, label, episodes: 0, movies: 0 });
    }
    const bucketMap = new Map(buckets.map((b) => [b.key, b]));

    for (const ep of episodes) {
      const key = (ep.watched_at || "").slice(0, 7);
      const b = bucketMap.get(key);
      if (b) b.episodes++;
    }
    for (const m of movies) {
      if (m.status !== "watched" || !m.watched_at) continue;
      const key = m.watched_at.slice(0, 7);
      const b = bucketMap.get(key);
      if (b) b.movies++;
    }
    return buckets;
  }, [episodes, movies]);

  const maxMonthly = useMemo(
    () => Math.max(1, ...monthlyActivity.map((m) => m.episodes + m.movies)),
    [monthlyActivity]
  );

  // Recent watch history (last 8 items combined)
  const recentHistory = useMemo(() => {
    const items: {
      id: string;
      href: string;
      title: string;
      subtitle: string;
      type: "tv" | "movie";
      at: string;
    }[] = [];

    for (const ep of episodes.slice(0, 12)) {
      items.push({
        id: `ep-${ep.id}`,
        href: `/series/${ep.tmdb_show_id}`,
        title: showTitleMap.get(ep.tmdb_show_id) || `Série #${ep.tmdb_show_id}`,
        subtitle: formatEpisodeCode(ep.season_number, ep.episode_number),
        type: "tv",
        at: ep.watched_at,
      });
    }
    for (const m of movies) {
      if (m.status !== "watched" || !m.watched_at) continue;
      items.push({
        id: `mv-${m.id}`,
        href: `/filmes/${m.tmdb_id}`,
        title: m.title,
        subtitle: "Filme assistido",
        type: "movie",
        at: m.watched_at,
      });
    }

    return items
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, 8);
  }, [episodes, movies, showTitleMap]);

  function handleExportBackup() {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "Watchly",
      shows,
      watchedEpisodes: episodes,
      movies,
      privateNotes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `watchly-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setImporting(true);
    setImportFeedback(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        shows?: Partial<UserShow>[];
        watchedEpisodes?: Partial<WatchedEpisode>[];
        movies?: Partial<UserMovie>[];
        privateNotes?: Partial<PrivateNote>[];
      };

      let showsCount = 0;
      let epsCount = 0;
      let moviesCount = 0;
      const legacyNotes: {
        user_id: string;
        media_type: "tv" | "movie" | "episode";
        tmdb_id: number;
        season_number: number;
        episode_number: number;
        notes: string;
        updated_at: string;
      }[] = [];

      if (Array.isArray(parsed.shows) && parsed.shows.length > 0) {
        const rows = parsed.shows
          .filter((s) => s.tmdb_id && s.title)
          .map((s) => ({
            user_id: user.id,
            tmdb_id: s.tmdb_id!,
            title: s.title!,
            poster_path: s.poster_path ?? null,
            backdrop_path: s.backdrop_path ?? null,
            status: s.status || "watching",
            total_episodes: s.total_episodes || 0,
            number_of_seasons: s.number_of_seasons || 1,
            first_air_date: s.first_air_date ?? null,
            next_episode_date: s.next_episode_date ?? null,
            updated_at: s.updated_at || new Date().toISOString(),
          }));
        if (rows.length > 0) {
          const { error } = await supabase
            .from("user_shows")
            .upsert(rows, { onConflict: "user_id,tmdb_id" });
          if (error) throw error;
          showsCount = rows.length;
        }
        for (const s of parsed.shows) {
          if (s.tmdb_id && s.notes?.trim()) {
            legacyNotes.push({
              user_id: user.id,
              media_type: "tv",
              tmdb_id: s.tmdb_id,
              season_number: 0,
              episode_number: 0,
              notes: s.notes.trim().slice(0, 2000),
              updated_at: s.updated_at || new Date().toISOString(),
            });
          }
        }
      }

      if (Array.isArray(parsed.watchedEpisodes) && parsed.watchedEpisodes.length > 0) {
        const rows = parsed.watchedEpisodes
          .filter((ep) => ep.tmdb_show_id && ep.season_number != null && ep.episode_number != null)
          .map((ep) => ({
            user_id: user.id,
            tmdb_show_id: ep.tmdb_show_id!,
            season_number: ep.season_number!,
            episode_number: ep.episode_number!,
            runtime_minutes: ep.runtime_minutes || 45,
            rating: ep.rating ?? null,
            watched_at: ep.watched_at || new Date().toISOString(),
          }));
        if (rows.length > 0) {
          const { error } = await supabase
            .from("watched_episodes")
            .upsert(rows, { onConflict: "user_id,tmdb_show_id,season_number,episode_number" });
          if (error) throw error;
          epsCount = rows.length;
        }
        for (const ep of parsed.watchedEpisodes) {
          if (
            ep.tmdb_show_id &&
            ep.season_number != null &&
            ep.episode_number != null &&
            ep.notes?.trim()
          ) {
            legacyNotes.push({
              user_id: user.id,
              media_type: "episode",
              tmdb_id: ep.tmdb_show_id,
              season_number: ep.season_number,
              episode_number: ep.episode_number,
              notes: ep.notes.trim().slice(0, 2000),
              updated_at: ep.watched_at || new Date().toISOString(),
            });
          }
        }
      }

      if (Array.isArray(parsed.movies) && parsed.movies.length > 0) {
        const rows = parsed.movies
          .filter((m) => m.tmdb_id && m.title)
          .map((m) => ({
            user_id: user.id,
            tmdb_id: m.tmdb_id!,
            title: m.title!,
            poster_path: m.poster_path ?? null,
            backdrop_path: m.backdrop_path ?? null,
            release_date: m.release_date ?? null,
            status: m.status || "watchlist",
            runtime_minutes: m.runtime_minutes || 110,
            rating: m.rating ?? null,
            watched_at: m.watched_at ?? null,
            updated_at: m.updated_at || new Date().toISOString(),
          }));
        if (rows.length > 0) {
          const { error } = await supabase
            .from("user_movies")
            .upsert(rows, { onConflict: "user_id,tmdb_id" });
          if (error) throw error;
          moviesCount = rows.length;
        }
        for (const m of parsed.movies) {
          if (m.tmdb_id && m.notes?.trim()) {
            legacyNotes.push({
              user_id: user.id,
              media_type: "movie",
              tmdb_id: m.tmdb_id,
              season_number: 0,
              episode_number: 0,
              notes: m.notes.trim().slice(0, 2000),
              updated_at: m.updated_at || new Date().toISOString(),
            });
          }
        }
      }

      const incomingNotes = [
        ...legacyNotes,
        ...(Array.isArray(parsed.privateNotes)
          ? parsed.privateNotes
              .filter((n) => n.media_type && n.tmdb_id && n.notes?.trim())
              .map((n) => ({
                user_id: user.id,
                media_type: n.media_type!,
                tmdb_id: n.tmdb_id!,
                season_number: n.season_number ?? 0,
                episode_number: n.episode_number ?? 0,
                notes: n.notes!.trim().slice(0, 2000),
                updated_at: n.updated_at || new Date().toISOString(),
              }))
          : []),
      ];

      if (incomingNotes.length > 0) {
        const { error: noteErr } = await supabase
          .from("user_private_notes")
          .upsert(incomingNotes, {
            onConflict: "user_id,media_type,tmdb_id,season_number,episode_number",
          });
        if (noteErr) throw noteErr;
      }

      queryClient.invalidateQueries({ queryKey: LIBRARY_KEYS.shows });
      queryClient.invalidateQueries({ queryKey: LIBRARY_KEYS.notes });
      queryClient.invalidateQueries({ queryKey: LIBRARY_KEYS.episodes });
      queryClient.invalidateQueries({ queryKey: LIBRARY_KEYS.movies });
      setImportFeedback(
        `Backup importado: ${showsCount} série(s), ${epsCount} episódio(s) e ${moviesCount} filme(s).`
      );
    } catch (err) {
      setImportFeedback(
        err instanceof Error ? `Erro ao importar: ${err.message}` : "Arquivo JSON inválido."
      );
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleToggleNotifications() {
    setNotifStatus(null);
    if (notifEnabled) {
      localStorage.setItem(NOTIF_ENABLED_KEY, "false");
      setNotifEnabled(false);
      if ("serviceWorker" in navigator) {
        try {
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.getSubscription();
          if (sub) {
            await fetch("/api/push/subscribe", {
              method: "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ endpoint: sub.endpoint }),
            });
            await sub.unsubscribe();
          }
        } catch {
          // Ignore unsubscribe errors
        }
      }
      setNotifStatus("Alertas desativados neste dispositivo.");
      return;
    }

    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifStatus(
        "Este navegador não suporta notificações nativas, mas você continua vendo os alertas no sino do topo."
      );
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      localStorage.setItem(NOTIF_ENABLED_KEY, "true");
      setNotifEnabled(true);

      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (vapidPublicKey && "serviceWorker" in navigator && "PushManager" in window) {
        try {
          const reg = await navigator.serviceWorker.ready;
          const padded = vapidPublicKey + "=".repeat((4 - (vapidPublicKey.length % 4)) % 4);
          const base64 = padded.replace(/-/g, "+").replace(/_/g, "/");
          const raw = window.atob(base64);
          const keyArray = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) keyArray[i] = raw.charCodeAt(i);

          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: keyArray,
          });
          await fetch("/api/push/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sub.toJSON()),
          });
          setNotifStatus(
            "Push em segundo plano ativado! Você receberá alertas mesmo com o app fechado."
          );
          return;
        } catch {
          // Fallback to local notification message below
        }
      }

      setNotifStatus("Alertas ativados! Você será avisado quando houver estreias no dia.");
      try {
        new Notification("Watchly — Alertas ativados", {
          body: "Avisaremos quando um novo episódio ou filme da sua lista estrear!",
          icon: "/icon-192.png",
        });
      } catch {
        // Ignore if OS blocks direct constructor
      }
    } else {
      setNotifStatus("Permissão negada no navegador. Libere nas configurações do site para ativar.");
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdFeedback(null);

    if (newPassword.length < 6) {
      setPwdFeedback({ type: "err", text: "A nova senha precisa ter pelo menos 6 caracteres." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdFeedback({ type: "err", text: "As senhas não coincidem." });
      return;
    }

    setPwdLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword("");
      setConfirmPassword("");
      setPwdFeedback({ type: "ok", text: "Senha alterada com sucesso!" });
    } catch (err) {
      setPwdFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Erro ao alterar senha.",
      });
    } finally {
      setPwdLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <AppShell>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5C518]/15 text-[#F5C518]">
            <User className="h-7 w-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">Meu Perfil</h1>
              {isPro ? (
                <span className="rounded-lg bg-[#F5C518] px-2 py-0.5 text-[11px] font-black text-[#0E0F12]">
                  PRO
                </span>
              ) : !proEnforced ? (
                <span className="rounded-lg border border-[#2E3340] bg-[#16181D] px-2 py-0.5 text-[11px] font-semibold text-zinc-300">
                  Gratuito (Acesso Completo)
                </span>
              ) : (
                <span className="rounded-lg border border-[#2E3340] bg-[#16181D] px-2 py-0.5 text-[11px] font-semibold text-zinc-400">
                  Plano Gratuito
                </span>
              )}
            </div>
            <p className="text-sm text-zinc-400">{user?.email || "Conta local / não autenticado"}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 rounded-xl border border-[#2A2E3A] bg-[#16181D] px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:border-[#F5C518] hover:text-[#F5C518]"
          >
            <Download className="h-4 w-4" />
            Exportar JSON
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportBackup}
            className="hidden"
          />
          <button
            type="button"
            disabled={importing || !user}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#2A2E3A] bg-[#16181D] px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:border-[#F5C518] hover:text-[#F5C518] disabled:opacity-50"
          >
            {importing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Importar JSON
          </button>

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-500/20"
            >
              <LogOut className="h-4 w-4" />
              Sair
            </button>
          )}
        </div>
      </div>

      {importFeedback && (
        <div className="mb-6 rounded-2xl border border-[#F5C518]/40 bg-[#1A1812] px-4 py-3 text-sm text-[#F5C518]">
          {importFeedback}
        </div>
      )}

      {/* Main Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-[#F5C518]/30 bg-gradient-to-br from-[#1C1A12] to-[#16181D] p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F5C518]">
            <Clock className="h-4 w-4" />
            Tempo Total Assistido
          </div>
          <p className="mt-3 text-2xl font-extrabold text-white">{stats.totalTime.label}</p>
          <p className="mt-1 text-xs text-zinc-400">Somando todas as séries e filmes</p>
        </div>

        <div className="rounded-3xl border border-[#232630] bg-[#16181D] p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Tv className="h-4 w-4 text-[#F5C518]" />
            Séries & Episódios
          </div>
          <p className="mt-3 text-2xl font-extrabold text-white">
            {stats.episodesCount}{" "}
            <span className="text-sm font-medium text-zinc-400">episódios</span>
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {stats.showsCount} séries · {stats.tvTime.label}
          </p>
        </div>

        <div className="rounded-3xl border border-[#232630] bg-[#16181D] p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Film className="h-4 w-4 text-[#F5C518]" />
            Filmes
          </div>
          <p className="mt-3 text-2xl font-extrabold text-white">
            {stats.moviesWatchedCount}{" "}
            <span className="text-sm font-medium text-zinc-400">assistidos</span>
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {stats.moviesWatchlistCount} na lista · {stats.movieTime.label}
          </p>
        </div>
      </div>

      {/* Badges / Conquistas */}
      <section className="mt-6 rounded-3xl border border-[#232630] bg-[#16181D] p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#F5C518]" />
            <h2 className="text-base font-bold text-white">Conquistas & Badges</h2>
          </div>
          <span className="text-xs font-semibold text-zinc-400">
            {badges.filter((b) => b.unlocked).length}/{badges.length} desbloqueadas
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-2xl border p-3.5 transition-colors ${
                badge.unlocked
                  ? "border-[#F5C518]/50 bg-[#1A1812]"
                  : "border-[#232630] bg-[#0E0F12]/70 opacity-60"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">{badge.emoji}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                    badge.unlocked
                      ? "bg-[#F5C518] text-[#0E0F12]"
                      : "bg-[#232630] text-zinc-400"
                  }`}
                >
                  {badge.unlocked ? "Conquistado" : badge.progressLabel}
                </span>
              </div>
              <p className="mt-2 text-xs font-bold text-white">{badge.title}</p>
              <p className="mt-0.5 text-[11px] text-zinc-400">{badge.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Public Profile Editor (for Friends & Comments) */}
      {user && (
        <section className="mt-6 rounded-3xl border border-[#232630] bg-[#16181D] p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">Perfil Público (Amigos & Comentários)</h2>
              <p className="text-xs text-zinc-400">
                Seu e-mail nunca é exibido para outras pessoas — apenas seu nome e @usuário.
              </p>
            </div>
            <Link
              href="/amigos"
              className="text-xs font-semibold text-[#F5C518] hover:underline"
            >
              Ver meus amigos ({acceptedFriendsCount}) →
            </Link>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Nome de exibição</label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-[#2A2E3A] bg-[#0E0F12] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#F5C518]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">@usuário</label>
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
                  }
                  placeholder="seu_usuario"
                  className="w-full rounded-xl border border-[#2A2E3A] bg-[#0E0F12] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#F5C518]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Bio (opcional)</label>
              <input
                type="text"
                maxLength={200}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ex: Maratonista de sci-fi e K-dramas"
                className="w-full rounded-xl border border-[#2A2E3A] bg-[#0E0F12] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#F5C518]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400">Cor do avatar:</span>
                {["#F5C518", "#38BDF8", "#34D399", "#FB7185", "#A78BFA", "#FB923C"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarColor(c)}
                    className={`h-6 w-6 rounded-full transition-transform ${
                      avatarColor === c ? "scale-110 ring-2 ring-white" : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={updateProfile.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0E0F12] hover:bg-[#FFD338] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                Salvar perfil
              </button>
            </div>

            {profileFeedback && (
              <p
                className={`text-xs ${
                  profileFeedback.type === "ok" ? "text-emerald-300" : "text-red-300"
                }`}
              >
                {profileFeedback.text}
              </p>
            )}
          </form>
        </section>
      )}

      {/* Favorites + Top Genres */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-[#232630] bg-[#16181D] p-6">
          <div className="mb-4 flex items-center gap-2">
            <Heart className="h-4 w-4 fill-rose-400 text-rose-400" />
            <h2 className="text-base font-bold text-white">Meus Favoritos</h2>
          </div>

          {favorites.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              Clique em <strong>Favoritar</strong> na página de uma série ou filme para destacá-lo
              aqui.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {favorites.map((fav) => (
                <Link
                  key={fav.key}
                  href={fav.href}
                  className="group overflow-hidden rounded-xl border border-[#262A34] bg-[#0E0F12] hover:border-[#F5C518]/60"
                >
                  <div className="aspect-[2/3] w-full bg-[#1E2128]">
                    {fav.posterPath && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getTmdbImageUrl(fav.posterPath, "w185")!}
                        alt={fav.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <p className="line-clamp-1 p-1.5 text-[11px] font-semibold text-zinc-200 group-hover:text-[#F5C518]">
                    {fav.title}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-[#232630] bg-[#16181D] p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-[#F5C518]" />
              <h2 className="text-base font-bold text-white">Gêneros Mais Assistidos</h2>
            </div>

            {missingGenresCount > 0 && (
              <button
                type="button"
                disabled={syncingGenres}
                onClick={handleSyncGenres}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2E3A] bg-[#0E0F12] px-2.5 py-1 text-[11px] font-semibold text-[#F5C518] hover:border-[#F5C518] disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${syncingGenres ? "animate-spin" : ""}`} />
                Sincronizar ({missingGenresCount})
              </button>
            )}
          </div>

          {topGenres.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              {missingGenresCount > 0
                ? 'Clique em "Sincronizar" acima para carregar os gêneros das séries e filmes já salvos.'
                : "Adicione séries e filmes para ver seus gêneros favoritos."}
            </p>
          ) : (
            <div className="space-y-3">
              {topGenres.map(([genreName, count]) => {
                const max = topGenres[0][1] || 1;
                const pct = Math.round((count / max) * 100);
                return (
                  <div key={genreName}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-200">{genreName}</span>
                      <span className="text-zinc-400">{count} título(s)</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#232630]">
                      <div
                        className="h-full rounded-full bg-[#F5C518]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Monthly Chart + Recent History */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-[#232630] bg-[#16181D] p-6">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#F5C518]" />
              <h2 className="text-base font-bold text-white">Atividade nos últimos 6 meses</h2>
            </div>
            <span className="text-xs text-zinc-500">Episódios + Filmes</span>
          </div>

          <div className="flex h-44 items-end gap-3 pt-4">
            {monthlyActivity.map((m) => {
              const total = m.episodes + m.movies;
              const pct = Math.max(6, Math.round((total / maxMonthly) * 100));
              return (
                <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-bold text-zinc-300">{total}</span>
                  <div className="flex h-28 w-full items-end justify-center">
                    <div
                      className="w-full max-w-[40px] rounded-t-xl bg-gradient-to-t from-[#F5C518]/70 to-[#F5C518] transition-all"
                      style={{ height: total === 0 ? "6px" : `${pct}%` }}
                      title={`${m.episodes} episódios, ${m.movies} filmes`}
                    />
                  </div>
                  <span className="text-xs capitalize text-zinc-400">{m.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl border border-[#232630] bg-[#16181D] p-6">
          <div className="mb-4 flex items-center gap-2">
            <History className="h-4 w-4 text-[#F5C518]" />
            <h2 className="text-base font-bold text-white">Histórico Recente</h2>
          </div>

          {recentHistory.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-500">
              Marque episódios ou filmes para ver seu histórico recente aqui.
            </p>
          ) : (
            <div className="space-y-2">
              {recentHistory.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#232630] bg-[#0E0F12] px-3.5 py-2.5 hover:border-[#F5C518]/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-[#F5C518]">{item.subtitle}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-zinc-500">
                    {new Intl.DateTimeFormat("pt-BR", {
                      day: "2-digit",
                      month: "short",
                    }).format(new Date(item.at))}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Notifications + Password Change */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-[#232630] bg-[#16181D] p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#F5C518]" />
                <h2 className="text-base font-bold text-white">Alertas de Lançamento</h2>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                Receba uma notificação no navegador/celular quando um episódio novo ou filme da sua
                lista estrear no dia.
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleNotifications}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                notifEnabled
                  ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                  : "bg-[#F5C518] text-[#0E0F12] hover:bg-[#FFD338]"
              }`}
            >
              {notifEnabled ? "Ativado" : "Ativar alertas"}
            </button>
          </div>

          {notifStatus && <p className="mt-3 text-xs text-zinc-300">{notifStatus}</p>}
        </section>

        {user && (
          <section className="rounded-3xl border border-[#232630] bg-[#16181D] p-6">
            <div className="mb-4 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#F5C518]" />
              <h2 className="text-base font-bold text-white">Trocar Senha</h2>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nova senha (mín. 6)"
                  className="rounded-xl border border-[#2A2E3A] bg-[#0E0F12] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#F5C518]"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirmar nova senha"
                  className="rounded-xl border border-[#2A2E3A] bg-[#0E0F12] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#F5C518]"
                />
              </div>

              {pwdFeedback && (
                <p
                  className={`text-xs ${
                    pwdFeedback.type === "ok" ? "text-emerald-300" : "text-red-300"
                  }`}
                >
                  {pwdFeedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={pwdLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0E0F12] hover:bg-[#FFD338] disabled:opacity-60"
              >
                {pwdLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Atualizar senha
              </button>
            </form>
          </section>
        )}
      </div>

      {/* Blocked Users */}
      {blockedUsers.length > 0 && (
        <section className="mt-6 rounded-3xl border border-[#232630] bg-[#16181D] p-6">
          <div className="mb-4 flex items-center gap-2">
            <Ban className="h-4 w-4 text-red-400" />
            <h2 className="text-base font-bold text-white">
              Usuários Bloqueados ({blockedUsers.length})
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {blockedUsers.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#262A34] bg-[#0E0F12] px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {entry.blocked?.display_name || "Usuário"}
                  </p>
                  <p className="truncate text-xs text-zinc-400">
                    @{entry.blocked?.username || "user"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={unblockUser.isPending}
                  onClick={() => unblockUser.mutate(entry.blocked_id)}
                  className="shrink-0 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                >
                  Desbloquear
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Optional Web Support Card (hidden in Android TWA by default) */}
      <SupportCard />

      {/* Legal, Attribution & Account Deletion */}
      <section className="mt-6 rounded-3xl border border-[#232630] bg-[#16181D] p-6">
        <div className="mb-4 flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#F5C518]" />
          <h2 className="text-base font-bold text-white">Legal, Sobre & Conta</h2>
        </div>

        <div className="flex flex-wrap gap-3 text-xs font-semibold">
          <Link
            href="/privacidade"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2A2E3A] bg-[#0E0F12] px-3.5 py-2 text-zinc-200 hover:border-[#F5C518] hover:text-[#F5C518]"
          >
            Política de Privacidade
            <ExternalLink className="h-3 w-3" />
          </Link>
          <Link
            href="/termos"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2A2E3A] bg-[#0E0F12] px-3.5 py-2 text-zinc-200 hover:border-[#F5C518] hover:text-[#F5C518]"
          >
            Termos de Uso
            <ExternalLink className="h-3 w-3" />
          </Link>
          {user && (
            <Link
              href="/excluir-conta"
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-red-300 hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Excluir minha conta
            </Link>
          )}
        </div>

        <p className="mt-4 border-t border-[#232630] pt-4 text-xs text-zinc-500">
          Este produto usa a API do TMDB, mas não é endossado ou certificado pelo TMDB.
        </p>
      </section>
    </AppShell>
  );
}
