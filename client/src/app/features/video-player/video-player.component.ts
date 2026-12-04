
import {
  Component,
  ElementRef,
  OnInit,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../../../app/core/services/api.service';
import { Movie, SavedEpisode } from '../../../../app/shared/models/movies.model';

@Component({
  selector: 'app-video-player',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './video-player.component.html',
  styleUrl: './video-player.component.scss',
})
export class VideoPlayerComponent implements OnInit, OnDestroy {
  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;

  movie: Movie | null = null;
  episode: SavedEpisode | null = null;
  isEpisodeMode = false;
  loading = true;
  errorMessage = '';
  isPlaying = false;
  isMuted = false;
  savedPosition = 0;
  showResumePrompt = false;
  private lastSavedTime = 0;
  private resumePosition = 0;
  currentTime = 0;
  duration = 0;
  volume = 1;
  playbackRate = 1;
  nextEpisode: SavedEpisode | null = null;
  showNextEpisodePrompt = false;
  nextEpisodeCountdown = 10;
  showReplayPrompt = false;
  private nextEpisodeTimer: ReturnType<typeof setInterval> | null = null;
  private readonly videoBaseUrl = 'https://project-dionysus.onrender.com';

  private readonly onKeyDown = (event: KeyboardEvent) => {
    if (
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLSelectElement
    ) {
      return;
    }

    const video = this.videoElement?.nativeElement;
    if (!video) return;

    switch (event.key.toLowerCase()) {
      case ' ':
      case 'k':
        event.preventDefault();
        this.togglePlay();
        break;
      case 'arrowleft':
        this.skip(-10);
        break;
      case 'arrowright':
        this.skip(10);
        break;
      case 'm':
        this.toggleMute();
        break;
      case 'f':
        this.toggleFullscreen();
        break;
    }
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    window.addEventListener('keydown', this.onKeyDown);

  this.route.paramMap.subscribe((params) => {
    const episodeId = params.get('episodeId');
    const movieId = params.get('id');

    // Reset player state when the route changes.
    this.movie = null;
    this.episode = null;
    this.loading = true;
    this.errorMessage = '';
    this.showResumePrompt = false;
    this.showNextEpisodePrompt = false;
    this.showReplayPrompt = false;
    this.resumePosition = 0;
    this.savedPosition = 0;
    this.currentTime = 0;
    this.duration = 0;
    this.nextEpisode = null;
    this.clearNextEpisodeCountdown();
  
  // Keep the existing episode/movie loading logic below.
 
  
    // TV episode playback
    if (episodeId) {
      this.isEpisodeMode = true;
  
      this.apiService.getEpisodeById(episodeId).subscribe({
        next: (response) => {
          this.episode = response.episode;
        
          this.apiService.getEpisodeProgress().subscribe({
            next: (progressResponse) => {
              const savedProgress = progressResponse.progress.find(
                (item) =>
                  item.episode?._id === episodeId && !item.completed
              );
        
              if (savedProgress && savedProgress.currentTime > 1) {
                this.resumePosition = savedProgress.currentTime;
                this.savedPosition = savedProgress.currentTime;
                this.showResumePrompt = true;
              }
            },
            error: (error) => {
              console.error('Failed to load episode progress:', error);
            },
          });
        
          this.loading = false;
        
          if (!this.episode.videoUrl) {
            this.errorMessage = 'No video is available for this episode yet.';
          }
        },
        error: (error) => {
          console.error('Failed to load episode:', error);
          this.errorMessage = 'Unable to load this episode.';
          this.loading = false;
        },
      });
  
      return;
    }
  
    // Movie playback (existing behavior)
    if (!movieId) {
      this.errorMessage = 'No movie was specified.';
      this.loading = false;
      return;
    }
  
    this.apiService.getMovie(movieId).subscribe({
      next: (response) => {
        this.movie = response.movie;
  
        this.apiService.getContinueWatching().subscribe({
          next: (progressResponse) => {
            const savedProgress = progressResponse.progress.find(
              (item) => item.movie?._id === movieId && !item.completed
            );
  
            if (savedProgress && savedProgress.currentTime > 1) {
              this.resumePosition = savedProgress.currentTime;
              this.savedPosition = savedProgress.currentTime;
              this.showResumePrompt = true;
            }
          },
          error: (error) => {
            console.error('Failed to load playback progress:', error);
          },
        });
  
        this.loading = false;
  
        if (!this.movie.videoUrl) {
          this.errorMessage = 'No video is available for this title yet.';
        }
      },
      error: () => {
        this.errorMessage = 'Unable to load this video.';
        this.loading = false;
      },
    });
    })
  }

  ngOnDestroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    this.clearNextEpisodeCountdown();
    this.saveProgress();
  }

  togglePlay(): void {
    const video = this.videoElement?.nativeElement;
    if (!video) return;

    if (video.paused) {
      video.play().catch(() => {
        this.errorMessage = 'Playback failed. Please try again.';
      });
    } else {
      video.pause();
    }
  }

  onPlay(): void {
    this.isPlaying = true;
    this.errorMessage = '';
  }

  onPause(): void {
    this.isPlaying = false;
    this.saveProgress();
  }

  onTimeUpdate(): void {
    const video = this.videoElement.nativeElement;
    this.currentTime = video.currentTime;
  
    if (Math.abs(video.currentTime - this.lastSavedTime) >= 10) {
      this.saveProgress();
    }
  }

  onLoadedMetadata(): void {
  const video = this.videoElement.nativeElement;

  this.duration = video.duration;
  video.volume = this.volume;

  if (
    this.resumePosition > 0 &&
    this.resumePosition < video.duration
  ) {
    this.showResumePrompt = true;
  }
}

  onVideoError(): void {
    this.errorMessage = 'The video could not be loaded.';
  }

  seek(value: number | string): void {
    const video = this.videoElement?.nativeElement;
    if (!video) return;

    video.currentTime = Number(value);
    this.currentTime = video.currentTime;
  }

  skip(seconds: number): void {
    const video = this.videoElement?.nativeElement;
    if (!video) return;

    video.currentTime = Math.max(
      0,
      Math.min(video.duration || 0, video.currentTime + seconds)
    );
  }

  changeVolume(value: number | string): void {
    this.volume = Number(value);
    const video = this.videoElement?.nativeElement;

    if (video) {
      video.volume = this.volume;
      video.muted = this.volume === 0;
      this.isMuted = video.muted;
    }
  }

  toggleMute(): void {
    const video = this.videoElement?.nativeElement;
    if (!video) return;

    video.muted = !video.muted;
    this.isMuted = video.muted;
  }

  changeSpeed(value: number | string): void {
    this.playbackRate = Number(value);

    if (this.videoElement) {
      this.videoElement.nativeElement.playbackRate = this.playbackRate;
    }
  }

  resumeWatching(): void {
    const video = this.videoElement?.nativeElement;
    if (!video || !this.resumePosition) return;
  
    video.currentTime = this.resumePosition;
    this.currentTime = this.resumePosition;
    this.showResumePrompt = false;
    this.resumePosition = 0;
  
    video.play().catch(() => {
      this.errorMessage = 'Playback failed. Press Play to try again.';
    });
  }
  
  startFromBeginning(): void {
    const video = this.videoElement?.nativeElement;
    if (!video) return;
  
    video.currentTime = 0;
    this.currentTime = 0;
    this.resumePosition = 0;
    this.showResumePrompt = false;
  }
  
  private saveProgress(force = false): void {
    if ((!this.movie && !this.episode) || !this.videoElement) return;
  
    const video = this.videoElement.nativeElement;
  
    if (
      !Number.isFinite(video.currentTime) ||
      !Number.isFinite(video.duration) ||
      video.duration <= 0 ||
      video.currentTime < 0
    ) {
      return;
    }
  
    if (!force && Math.abs(video.currentTime - this.lastSavedTime) < 1) {
      return;
    }
  
    this.lastSavedTime = video.currentTime;
  
    const saveRequest = this.movie
      ? this.apiService.savePlaybackProgress(
          this.movie._id,
          video.currentTime,
          video.duration
        )
      : this.apiService.saveEpisodeProgress(
          this.episode!._id,
          video.currentTime,
          video.duration
        );
  
    saveRequest.subscribe({
      error: (error) => {
        console.error('Failed to save playback progress:', error);
        this.lastSavedTime = 0;
      },
    });
  }

  private loadNextEpisode(): void {
    if (!this.episode) {
      return;
    }
  
    const showId = this.episode.show._id;
    const seasonNumber = this.episode.seasonNumber;
  
    this.apiService
      .getSavedTvSeasonEpisodes(showId, seasonNumber)
      .subscribe({
        next: (response) => {
          const episodes = response.episodes.sort(
            (a, b) => a.episodeNumber - b.episodeNumber
          );
  
          const currentIndex = episodes.findIndex(
            (episode) => episode._id === this.episode?._id
          );
  
          this.nextEpisode =
            currentIndex >= 0
              ? episodes[currentIndex + 1] ?? null
              : null;
  
          // Start the countdown only after the next episode is loaded.
          if (this.nextEpisode) {
            this.showReplayPrompt = false;
            this.showNextEpisodePrompt = true;
            this.nextEpisodeCountdown = 10;
            this.startNextEpisodeCountdown();
          } else {
            this.showNextEpisodePrompt = false;
            this.showReplayPrompt = true;
          }
        },
        error: (error) => {
          console.error('Failed to load next episode:', error);
          this.nextEpisode = null;
        },
      });
  }

  private startNextEpisodeCountdown(): void {
    this.clearNextEpisodeCountdown();
  
    this.nextEpisodeTimer = setInterval(() => {
      if (!this.showNextEpisodePrompt) {
        this.clearNextEpisodeCountdown();
        return;
      }
  
      this.nextEpisodeCountdown--;
  
      if (this.nextEpisodeCountdown <= 0) {
        this.clearNextEpisodeCountdown();
        this.playNextEpisode();
      }
    }, 1000);
  }
  
  private clearNextEpisodeCountdown(): void {
    if (this.nextEpisodeTimer) {
      clearInterval(this.nextEpisodeTimer);
      this.nextEpisodeTimer = null;
    }
  }

  playNextEpisode(): void {
    if (!this.nextEpisode) {
      return;
    }
  
    this.clearNextEpisodeCountdown();
    this.showNextEpisodePrompt = false;
  
    this.router.navigate([
      '/watch/episode',
      this.nextEpisode._id,
    ]);
  }

  replayEpisode(): void {
    if (!this.videoElement) {
      return;
    }
  
    this.showReplayPrompt = false;
    this.videoElement.nativeElement.currentTime = 0;
    this.currentTime = 0;
  
    this.videoElement.nativeElement.play().catch((error) => {
      console.error('Could not replay episode:', error);
    });
  }

  cancelNextEpisode(): void {
    this.clearNextEpisodeCountdown();
    this.showNextEpisodePrompt = false;
  }
  
  playNextEpisodeNow(): void {
    this.playNextEpisode();
  }

  onVideoEnded(): void {
    const video = this.videoElement?.nativeElement;
    if (!video || (!this.movie && !this.episode)) return;
  
    this.currentTime = video.duration;
    this.duration = video.duration;
  
    this.saveProgress(true);

    if (this.isEpisodeMode) {
      this.loadNextEpisode();
    }
  
    this.isPlaying = false;
    this.showResumePrompt = false;
    this.resumePosition = 0;
    this.savedPosition = 0;
  
    console.log(
      'Video completed:',
      this.movie?.title || this.episode?.title
    );
  }

  toggleFullscreen(): void {
    const video = this.videoElement?.nativeElement;
    if (!video) return;

    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      video.requestFullscreen();
    }
  }

  formatTime(seconds: number): string {
    if (!Number.isFinite(seconds)) return '0:00';

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  goBack(): void {
    if (this.movie) {
      this.router.navigate(['/movie', this.movie._id]);
    } else {
      this.router.navigate(['/dashboard']);
    }
  }

  getVideoUrl(videoUrl: string | undefined): string {
    if (!videoUrl) {
      return '';
    }
  
    if (videoUrl.startsWith('http')) {
      return videoUrl;
    }
  
    return `${this.videoBaseUrl}${videoUrl}`;
  }
}
