import { Slide, AppSettings, DEFAULT_SETTINGS } from './types';



const SLIDES_KEY = 'pbi-slideshow-slides';

const SETTINGS_KEY = 'pbi-slideshow-settings';



export function loadSlides(): Slide[] {

  if (typeof window === 'undefined') return [];

  try {

    const data = localStorage.getItem(SLIDES_KEY);

    return data ? JSON.parse(data) : [];

  } catch {

    return [];

  }

}



export function saveSlides(slides: Slide[]) {

  if (typeof window === 'undefined') return;

  localStorage.setItem(SLIDES_KEY, JSON.stringify(slides));

}



export function loadSettings(): AppSettings {

  if (typeof window === 'undefined') return DEFAULT_SETTINGS;

  try {

    const data = localStorage.getItem(SETTINGS_KEY);

    return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;

  } catch {

    return DEFAULT_SETTINGS;

  }

}



export function saveSettings(settings: AppSettings) {

  if (typeof window === 'undefined') return;

  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

}



export function generateId(): string {

  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);

}
