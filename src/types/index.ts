export type ShowStatus = "watching" | "completed" | "plan_to_watch" | "stopped";
export type MovieStatus = "watchlist" | "watched";
export type ReactionType = "loved" | "wow" | "funny" | "sad" | "angry";

export interface UserShow {
  id: string;
  user_id: string;
  tmdb_id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  status: ShowStatus;
  total_episodes: number;
  number_of_seasons: number;
  first_air_date: string | null;
  next_episode_date: string | null;
  rating?: number | null;
  reaction?: ReactionType | null;
  notes?: string | null;
  is_favorite?: boolean;
  rewatch_count?: number;
  genres?: string[];
  updated_at: string;
  created_at: string;
}

export interface WatchedEpisode {
  id: string;
  user_id: string;
  tmdb_show_id: number;
  season_number: number;
  episode_number: number;
  runtime_minutes: number;
  rating: number | null;
  reaction?: ReactionType | null;
  notes?: string | null;
  watched_at: string;
}

export interface UserMovie {
  id: string;
  user_id: string;
  tmdb_id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string | null;
  status: MovieStatus;
  runtime_minutes: number;
  rating: number | null;
  reaction?: ReactionType | null;
  notes?: string | null;
  is_favorite?: boolean;
  rewatch_count?: number;
  genres?: string[];
  watched_at: string | null;
  updated_at: string;
  created_at: string;
}

export interface TmdbMediaItem {
  id: number;
  media_type?: "tv" | "movie" | "person";
  title?: string;
  name?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  vote_average: number;
  first_air_date?: string;
  release_date?: string;
}

export interface TmdbEpisode {
  id: number;
  name: string;
  overview: string;
  episode_number: number;
  season_number: number;
  air_date: string | null;
  runtime: number | null;
  still_path: string | null;
  vote_average: number;
}

export interface TmdbSeasonSummary {
  id: number;
  name: string;
  season_number: number;
  episode_count: number;
  air_date: string | null;
  poster_path: string | null;
  overview: string;
}

export interface TmdbSeasonDetail extends TmdbSeasonSummary {
  episodes: TmdbEpisode[];
}

export interface TmdbWatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export interface TmdbCastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

export interface TmdbVideo {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
}

export interface CustomListItem {
  id: string;
  list_id: string;
  user_id: string;
  media_type: "tv" | "movie";
  tmdb_id: number;
  title: string;
  poster_path: string | null;
  added_at: string;
}

export interface CustomList {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  custom_list_items?: CustomListItem[];
}

export interface TmdbShowDetail {
  id: number;
  name: string;
  original_name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string | null;
  last_air_date: string | null;
  status: string;
  vote_average: number;
  number_of_episodes: number;
  number_of_seasons: number;
  episode_run_time: number[];
  genres: { id: number; name: string }[];
  seasons: TmdbSeasonSummary[];
  next_episode_to_air: TmdbEpisode | null;
  last_episode_to_air: TmdbEpisode | null;
  credits?: {
    cast?: TmdbCastMember[];
  };
  videos?: {
    results?: TmdbVideo[];
  };
  recommendations?: {
    results?: TmdbMediaItem[];
  };
  "watch/providers"?: {
    results?: {
      BR?: {
        link?: string;
        flatrate?: TmdbWatchProvider[];
        rent?: TmdbWatchProvider[];
        buy?: TmdbWatchProvider[];
      };
    };
  };
}

export interface TmdbMovieDetail {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string | null;
  runtime: number | null;
  status: string;
  vote_average: number;
  genres: { id: number; name: string }[];
  credits?: {
    cast?: TmdbCastMember[];
  };
  videos?: {
    results?: TmdbVideo[];
  };
  recommendations?: {
    results?: TmdbMediaItem[];
  };
  "watch/providers"?: {
    results?: {
      BR?: {
        link?: string;
        flatrate?: TmdbWatchProvider[];
        rent?: TmdbWatchProvider[];
        buy?: TmdbWatchProvider[];
      };
    };
  };
}

export interface TmdbPersonCredit {
  id: number;
  media_type: "tv" | "movie";
  title?: string;
  name?: string;
  character?: string;
  poster_path: string | null;
  vote_average: number;
  popularity: number;
  first_air_date?: string;
  release_date?: string;
}

export interface TmdbPersonDetail {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  place_of_birth: string | null;
  profile_path: string | null;
  known_for_department: string;
  combined_credits?: {
    cast?: TmdbPersonCredit[];
  };
}

export interface UserProfile {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_color: string;
  created_at: string;
  updated_at: string;
}

export type FriendshipStatus = "pending" | "accepted";

export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at: string;
  requester?: UserProfile;
  addressee?: UserProfile;
}

export type CommentMediaType = "tv" | "movie" | "episode";

export interface MediaComment {
  id: string;
  user_id: string;
  media_type: CommentMediaType;
  tmdb_id: number;
  season_number: number | null;
  episode_number: number | null;
  content: string;
  is_spoiler: boolean;
  created_at: string;
  updated_at: string;
  profile?: UserProfile;
  comment_likes?: { user_id: string }[];
}

export type ReportReason =
  | "spam"
  | "harassment"
  | "hate_speech"
  | "spoiler_abuse"
  | "other";

export interface UserBlock {
  id: string;
  blocker_id: string;
  blocked_id: string;
  created_at: string;
  blocked?: UserProfile;
}

export interface PrivateNote {
  id: string;
  user_id: string;
  media_type: "tv" | "movie" | "episode";
  tmdb_id: number;
  season_number: number;
  episode_number: number;
  notes: string;
  updated_at: string;
}

export type PlanTier = "free" | "pro";
export type SubscriptionStatus = "active" | "canceled" | "past_due" | "trialing";
export type SubscriptionProvider = "stripe" | "mercadopago" | "google_play" | "manual";

export interface UserSubscription {
  user_id: string;
  plan: PlanTier;
  status: SubscriptionStatus;
  provider: SubscriptionProvider | null;
  provider_customer_id: string | null;
  provider_subscription_id: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}
