
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';

import { ApiService } from '../../../../app/core/services/api.service';
import {
    Movie,
    TvSeason,
    SavedEpisode,
  } from '../../../../app/shared/models/movies.model';

@Component({
  selector: 'app-tv-details',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tv-details.component.html',
  styleUrl: './tv-details.component.scss',
})
export class TvDetailsComponent implements OnInit {
  show: Movie | null = null;

  seasons: TvSeason[] = [];
  episodes: SavedEpisode[] = [];

  selectedSeason: TvSeason | null = null;

  isLoading = true;
  isLoadingSeasons = false;
  isLoadingEpisodes = false;
  isUpdatingList = false;

  isInMyList = false;
  errorMessage = '';
  episodeErrorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    const showId = this.route.snapshot.paramMap.get('id');

    if (!showId) {
      this.errorMessage = 'TV show not found.';
      this.isLoading = false;
      return;
    }

    this.loadShow(showId);
    this.loadWatchlist(showId);
  }

  private loadShow(id: string): void {
    this.apiService.getMovie(id).subscribe({
      next: (response) => {
        if (response.movie.type !== 'TV Show') {
          this.errorMessage = 'This title is not a TV show.';
          this.isLoading = false;
          return;
        }

        this.show = response.movie;
        this.isLoading = false;
        this.loadSeasons(id);
      },
      error: (error) => {
        console.error('Failed to load TV show:', error);
        this.errorMessage = 'Unable to load this TV show.';
        this.isLoading = false;
      },
    });
  }

  private loadSeasons(showId: string): void {
    this.isLoadingSeasons = true;

    this.apiService
      .getTvSeasons(showId)
      .pipe(finalize(() => {
        this.isLoadingSeasons = false;
      }))
      .subscribe({
        next: (response) => {
          this.seasons = response.seasons || [];

          // Select the first regular season by default.
          const firstSeason =
            this.seasons.find((season) => season.season_number > 0) ||
            this.seasons[0];

          if (firstSeason) {
            this.selectSeason(firstSeason);
          }
        },
        error: (error) => {
          console.error('Failed to load seasons:', error);
          this.errorMessage = 'Unable to load seasons.';
        },
      });
  }

  selectSeason(season: TvSeason): void {
    if (
      !this.show ||
      this.selectedSeason?.season_number === season.season_number
    ) {
      return;
    }
  
    this.selectedSeason = season;
    this.episodes = [];
    this.episodeErrorMessage = '';
    this.isLoadingEpisodes = true;
  
    this.apiService
      .getSavedTvSeasonEpisodes(this.show._id, season.season_number)
      .pipe(
        finalize(() => {
          this.isLoadingEpisodes = false;
        })
      )
      .subscribe({
        next: (response) => {
          console.log('Saved episodes response:', response);
          this.episodes = response.episodes || [];
        },
        error: (error) => {
          console.error('Failed to load saved episodes:', error);
          this.episodeErrorMessage =
            'Unable to load saved episodes for this season.';
        },
      });
  }

  private loadWatchlist(showId: string): void {
    this.apiService.getWatchlist().subscribe({
      next: (response) => {
        this.isInMyList = response.watchlist.some(
          (item) => item._id === showId
        );
      },
      error: (error) => {
        console.error('Failed to load watchlist:', error);
      },
    });
  }

  toggleMyList(): void {
    if (!this.show || this.isUpdatingList) {
      return;
    }

    this.isUpdatingList = true;

    const request$ = this.isInMyList
      ? this.apiService.removeFromWatchlist(this.show._id)
      : this.apiService.addToWatchlist(this.show._id);

    request$
      .pipe(finalize(() => {
        this.isUpdatingList = false;
      }))
      .subscribe({
        next: () => {
          this.isInMyList = !this.isInMyList;
        },
        error: (error) => {
          console.error('Failed to update watchlist:', error);
          this.errorMessage = 'Could not update My List.';
        },
      });
  }

  getImageUrl(path: string | null, size = 'w500'): string {
    return path
      ? `https://image.tmdb.org/t/p/${size}${path}`
      : '';
  }

  formatRuntime(runtime: number | null): string {
    if (!runtime) {
      return 'Runtime unavailable';
    }

    const hours = Math.floor(runtime / 60);
    const minutes = runtime % 60;

    if (hours === 0) {
      return `${minutes} min`;
    }

    return minutes > 0
      ? `${hours} hr ${minutes} min`
      : `${hours} hr`;
  }

  playEpisode(episode: SavedEpisode): void {
    this.router.navigate(['/watch/episode', episode._id]);
  }
  
  goBack(): void {
    this.router.navigate(['/dashboard']);
  }
}
