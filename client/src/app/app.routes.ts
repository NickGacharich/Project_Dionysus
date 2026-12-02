
import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { VideoPlayerComponent } from './features/video-player/video-player.component';
import { MovieDetailsComponent } from './features/movie-details/movie-details.component';
import { authGuard } from './core/guards/auth.guard';
import { ProfileComponent } from './features/profile/profile.component';
import { TvDetailsComponent } from './features/tv-details/tv-details.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard],
  },
  {
    path: 'movie/:id',
    component: MovieDetailsComponent,
    canActivate: [authGuard],
  },
  {
    path: 'tv/:id',
    component: TvDetailsComponent,
    canActivate: [authGuard],
  },
  {
    path: 'watch/episode/:episodeId',
    component: VideoPlayerComponent,
    canActivate: [authGuard],
  },
  {
    path: 'watch/:id',
    component: VideoPlayerComponent,
    canActivate: [authGuard],
  },
  {
    path: 'profile',
    component: ProfileComponent,
    canActivate: [authGuard],
  },
  {
    path: 'account-settings',
    component: ProfileComponent,
    canActivate: [authGuard],
  },
  
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'dashboard' },
];
