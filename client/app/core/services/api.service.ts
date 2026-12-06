
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Movie,
  MoviesResponse,
  TvSeason,
  TvEpisode,
  SavedEpisode,
} from '../../shared/models/movies.model';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly apiUrl = 'https://project-dionysus.onrender.com/api';

  constructor(private http: HttpClient) {}

  getHealth(): Observable<{
    success: boolean;
    message: string;
  }> {
    return this.http.get<{
      success: boolean;
      message: string;
    }>(`${this.apiUrl}/health`);
  }

  getMovies(): Observable<MoviesResponse> {
    return this.http.get<MoviesResponse>(
      `${this.apiUrl}/movies`
    );
  }

  getMovie(id: string): Observable<{
    success: boolean;
    movie: Movie;
  }> {
    return this.http.get<{
      success: boolean;
      movie: Movie;
    }>(`${this.apiUrl}/movies/${id}`);
  }


  getWatchlist(): Observable<{
    success: boolean;
    watchlist: Movie[];
  }> {
    return this.http.get<{
      success: boolean;
      watchlist: Movie[];
    }>(`${this.apiUrl}/watchlist`);
  }

  addToWatchlist(movieId: string): Observable<unknown> {
    return this.http.post(
      `${this.apiUrl}/watchlist/${movieId}`,
      {}
    );
  }

  removeFromWatchlist(movieId: string): Observable<unknown> {
    return this.http.delete(
      `${this.apiUrl}/watchlist/${movieId}`
    );
  }

  getContinueWatching(): Observable<{
    success: boolean;
    progress: {
      _id: string;
      movie: Movie;
      currentTime: number;
      duration: number;
      completed: boolean;
      lastWatchedAt: string;
    }[];
  }> {
    return this.http.get<{
      success: boolean;
      progress: {
        _id: string;
        movie: Movie;
        currentTime: number;
        duration: number;
        completed: boolean;
        lastWatchedAt: string;
      }[];
    }>(`${this.apiUrl}/progress`);
  }
  
  savePlaybackProgress(
    movieId: string,
    currentTime: number,
    duration: number
  ): Observable<unknown> {
    return this.http.put(
      `${this.apiUrl}/progress/${movieId}`,
      { currentTime, duration }
    );
  }

  removeFromContinueWatching(movieId: string): Observable<unknown> {
    return this.http.delete(
      `${this.apiUrl}/progress/${movieId}`
    );
  }

  getEpisodeProgress(): Observable<{
    success: boolean;
    progress: {
      _id: string;
      episode: SavedEpisode;
      currentTime: number;
      duration: number;
      completed: boolean;
      lastWatchedAt: string;
    }[];
  }> {
    return this.http.get<{
      success: boolean;
      progress: {
        _id: string;
        episode: SavedEpisode;
        currentTime: number;
        duration: number;
        completed: boolean;
        lastWatchedAt: string;
      }[];
    }>(`${this.apiUrl}/progress/episodes`);
  }

  saveEpisodeProgress(
    episodeId: string,
    currentTime: number,
    duration: number
  ): Observable<unknown> {
    return this.http.put(
      `${this.apiUrl}/progress/episodes/${episodeId}`,
      { currentTime, duration }
    );
  }

  removeEpisodeProgress(episodeId: string): Observable<unknown> {
    return this.http.delete(
      `${this.apiUrl}/progress/episodes/${episodeId}`
    );
  }

  getTvSeasons(showId: string): Observable<{
    success: boolean;
    seasons: TvSeason[];
  }> {
    return this.http.get<{
      success: boolean;
      seasons: TvSeason[];
    }>(`${this.apiUrl}/movies/${showId}/seasons`);
  }
  
  getSavedTvSeasonEpisodes(
    showId: string,
    seasonNumber: number
  ): Observable<{
    success: boolean;
    count: number;
    episodes: SavedEpisode[];
  }> {
    return this.http.get<{
      success: boolean;
      count: number;
      episodes: SavedEpisode[];
    }>(
      `${this.apiUrl}/movies/${showId}/seasons/${seasonNumber}/episodes`
    );
  }

  getEpisodeById(
    episodeId: string
  ): Observable<{ success: boolean; episode: SavedEpisode }> {
    return this.http.get<{ success: boolean; episode: SavedEpisode }>(
      `${this.apiUrl}/movies/episodes/${episodeId}`
    );
  }

  updateEpisodeVideo(
    showId: string,
    episodeId: string,
    videoUrl: string
  ): Observable<{
    success: boolean;
    episode: SavedEpisode;
  }> {
    return this.http.patch<{
      success: boolean;
      episode: SavedEpisode;
    }>(
      `${this.apiUrl}/movies/${showId}/episodes/${episodeId}/video`,
      { videoUrl }
    );
  }
  
  getTvSeasonEpisodes(
    showId: string,
    seasonNumber: number
  ): Observable<{
    success: boolean;
    season: TvSeason;
    episodes: TvEpisode[];
  }> {
    return this.http.get<{
      success: boolean;
      season: TvSeason;
      episodes: TvEpisode[];
    }>(
      `${this.apiUrl}/movies/${showId}/seasons/${seasonNumber}`
    );
  }
}
