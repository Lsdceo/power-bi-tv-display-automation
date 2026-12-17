export interface Slide {
  id: string;
  name: string;
  url: string;
  duration: number;
  enabled: boolean;
}

export type DisplayMode = 'iframe' | 'window';
export type PreloadMode = 'all' | 'nearby';

export interface AppSettings {
  globalDuration: number;
  refreshInterval: number;
  transition: 'fade' | 'slide' | 'none';
  transitionDuration: number;
  showControls: boolean;
  showProgress: boolean;
  showClock: boolean;
  autoStart: boolean;
  kioskMode: boolean;
  displayMode: DisplayMode;
  hideChrome: boolean;
  tenantId: string;
  sessionRefreshInterval: number;
  sessionCheckInterval: number;
  uiScale: number; // 100 = normal, 150 = 1.5x, 200 = 2x, etc.
  preloadMode: PreloadMode; // all = troca instantânea; nearby = mais leve para TV fraca
  iframeLoadTimeout: number; // seconds before showing recovery actions
}

export const DEFAULT_SETTINGS: AppSettings = {
  globalDuration: 30,
  refreshInterval: 5,
  transition: 'fade',
  transitionDuration: 500,
  showControls: true,
  showProgress: true,
  showClock: true,
  autoStart: false,
  kioskMode: false,
  displayMode: 'window',
  hideChrome: true,
  tenantId: '',
  sessionRefreshInterval: 20,
  sessionCheckInterval: 30,
  uiScale: 100,
  preloadMode: 'all',
  iframeLoadTimeout: 45,
};
