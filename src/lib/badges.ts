import type { UserMovie, UserShow, WatchedEpisode } from "@/types";

export interface BadgeItem {
  id: string;
  emoji: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
}

export function computeUserBadges({
  shows,
  episodes,
  movies,
  friendsCount = 0,
}: {
  shows: UserShow[];
  episodes: WatchedEpisode[];
  movies: UserMovie[];
  friendsCount?: number;
}): BadgeItem[] {
  const watchedMovies = movies.filter((m) => m.status === "watched");
  const totalMinutes =
    episodes.reduce((acc, e) => acc + (e.runtime_minutes || 45), 0) +
    watchedMovies.reduce((acc, m) => acc + (m.runtime_minutes || 110), 0);
  const totalHours = Math.floor(totalMinutes / 60);

  const ratedCount =
    shows.filter((s) => Boolean(s.rating)).length +
    watchedMovies.filter((m) => Boolean(m.rating)).length +
    episodes.filter((e) => Boolean(e.rating)).length;

  const rewatchTotal =
    shows.reduce((acc, s) => acc + (s.rewatch_count || 0), 0) +
    movies.reduce((acc, m) => acc + (m.rewatch_count || 0), 0);

  const dramaCount =
    shows.filter((s) => (s.genres || []).some((g) => g.toLowerCase().includes("drama"))).length +
    movies.filter((m) => (m.genres || []).some((g) => g.toLowerCase().includes("drama"))).length;

  return [
    {
      id: "first_steps",
      emoji: "🎬",
      title: "Primeira Maratona",
      description: "Assistir 10 episódios de séries",
      unlocked: episodes.length >= 10,
      progressLabel: `${Math.min(episodes.length, 10)}/10 eps`,
    },
    {
      id: "century_eps",
      emoji: "🏆",
      title: "Centurião",
      description: "Assistir 100 episódios",
      unlocked: episodes.length >= 100,
      progressLabel: `${Math.min(episodes.length, 100)}/100 eps`,
    },
    {
      id: "cinephile",
      emoji: "🍿",
      title: "Cinéfilo",
      description: "Assistir 10 filmes",
      unlocked: watchedMovies.length >= 10,
      progressLabel: `${Math.min(watchedMovies.length, 10)}/10 filmes`,
    },
    {
      id: "marathoner",
      emoji: "⏱️",
      title: "Maratonista 24h",
      description: "Acumular 24 horas assistidas",
      unlocked: totalHours >= 24,
      progressLabel: `${Math.min(totalHours, 24)}/24h`,
    },
    {
      id: "drama_lover",
      emoji: "🎭",
      title: "Fã de Drama / Dorameiro",
      description: "Acompanhar 5 títulos de Drama",
      unlocked: dramaCount >= 5,
      progressLabel: `${Math.min(dramaCount, 5)}/5 dramas`,
    },
    {
      id: "critic",
      emoji: "⭐",
      title: "Crítico",
      description: "Avaliar 5 séries, filmes ou episódios",
      unlocked: ratedCount >= 5,
      progressLabel: `${Math.min(ratedCount, 5)}/5 notas`,
    },
    {
      id: "nostalgic",
      emoji: "🔁",
      title: "Nostálgico",
      description: "Usar o modo Reassistir pelo menos 1 vez",
      unlocked: rewatchTotal >= 1,
      progressLabel: `${Math.min(rewatchTotal, 1)}/1 rewatch`,
    },
    {
      id: "social",
      emoji: "🤝",
      title: "Conectado",
      description: "Adicionar seu primeiro amigo no MyTVTime",
      unlocked: friendsCount >= 1,
      progressLabel: `${Math.min(friendsCount, 1)}/1 amigo`,
    },
  ];
}
