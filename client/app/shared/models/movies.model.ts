
export interface Movie {
    _id: string;
    title: string;
    description: string;
    releaseYear: number;
    genres: string[];
    posterUrl?: string;
    backdropUrl?: string;
    trailerUrl?: string;
    videoUrl?: string;
    rating: number;
    type?: 'Movie' | 'TV Show';
    tmdbId?: number;
  }
  
  export interface MoviesResponse {
    success: boolean;
    count: number;
    movies: Movie[];
  }

  export interface TvSeason {
    id: number;
    name: string;
    overview: string;
    season_number: number;
    episode_count: number;
    poster_path: string | null;
    air_date: string | null;
  }
  
  export interface TvEpisode {
    id: number;
    name: string;
    overview: string;
    episode_number: number;
    season_number: number;
    still_path: string | null;
    air_date: string | null;
    runtime: number | null;
    vote_average: number;
  }

  export interface SavedEpisode {
    _id: string;
    show: Movie;
    tmdbId: number;
    seasonNumber: number;
    episodeNumber: number;
    title: string;
    description: string;
    airDate: string;
    runtime: number | null;
    stillUrl: string;
    videoUrl: string;
  }
  