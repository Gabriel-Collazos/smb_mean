import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  readonly currentTheme = signal<'dark'>('dark');

  constructor() {
    this.enforceDarkTheme();
  }

  private enforceDarkTheme(): void {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('smb_theme', 'dark');
      } catch {}
    }
  }

  setTheme(_theme: 'dark' = 'dark'): void {
    this.enforceDarkTheme();
  }

  toggleTheme(): void {
    this.enforceDarkTheme();
  }
}
