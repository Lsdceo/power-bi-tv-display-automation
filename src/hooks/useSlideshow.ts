'use client';

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { Slide, AppSettings, DEFAULT_SETTINGS } from '@/lib/types';
import { loadSlides, saveSlides, loadSettings, saveSettings, generateId } from '@/lib/storage';
import { extractTenantId, normalizePowerBiUrl, storeTenantId } from '@/lib/urlHelper';

function normalizeSlide(slide: Partial<Slide>, fallbackIndex = 0): Slide {
  return {
    id: slide.id || generateId(),
    name: slide.name?.trim() || `Slide ${fallbackIndex + 1}`,
    url: slide.url?.trim() || '',
    duration: typeof slide.duration === 'number' ? slide.duration : 0,
    enabled: typeof slide.enabled === 'boolean' ? slide.enabled : true,
  };
}

function debounce<T extends (...args: never[]) => void>(fn: T, delay: number): T {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return ((...args: never[]) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  }) as T;
}

const debouncedSaveSlides = debounce(saveSlides, 300);
const debouncedSaveSettings = debounce(saveSettings, 300);

export function useSlideshow() {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [settings, setSettingsState] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setSlides(loadSlides());
    setSettingsState(loadSettings());
    setMounted(true);
  }, []);

  const activeSlides = useMemo(() => slides.filter((s) => s.enabled), [slides]);

  useEffect(() => {
    if (mounted) debouncedSaveSlides(slides);
  }, [slides, mounted]);

  useEffect(() => {
    if (mounted) debouncedSaveSettings(settings);
  }, [settings, mounted]);

  const rememberTenant = useCallback((url: string) => {
    const ctid = extractTenantId(url);
    if (!ctid) return;
    storeTenantId(ctid);
    setSettingsState((prev) => (prev.tenantId ? prev : { ...prev, tenantId: ctid }));
  }, []);

  const addSlide = useCallback((name: string, url: string) => {
    const normalizedUrl = normalizePowerBiUrl(url, { hideChrome: false });
    rememberTenant(normalizedUrl);

    setSlides((prev) => {
      const slide: Slide = {
        id: generateId(),
        name: name.trim() || `Slide ${prev.length + 1}`,
        url: normalizedUrl,
        duration: 0,
        enabled: true,
      };
      return [...prev, slide];
    });
  }, [rememberTenant]);

  const setAllSlides = useCallback((incoming: Partial<Slide>[]) => {
    const normalized = incoming
      .map((slide, index) => normalizeSlide({ ...slide, url: slide.url ? normalizePowerBiUrl(slide.url) : '' }, index))
      .filter((slide) => slide.url.trim());

    normalized.forEach((slide) => rememberTenant(slide.url));
    setSlides(normalized);
  }, [rememberTenant]);

  const appendSlides = useCallback((incoming: Partial<Slide>[]) => {
    const normalized = incoming
      .map((slide) => normalizeSlide({ ...slide, url: slide.url ? normalizePowerBiUrl(slide.url) : '' }, 0))
      .filter((slide) => slide.url.trim());

    normalized.forEach((slide) => rememberTenant(slide.url));
    setSlides((prev) => [...prev, ...normalized]);
  }, [rememberTenant]);

  const clearSlides = useCallback(() => {
    setSlides([]);
  }, []);

  const removeSlide = useCallback((id: string) => {
    setSlides((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const updateSlide = useCallback((id: string, updates: Partial<Slide>) => {
    setSlides((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const normalizedUpdates = updates.url ? { ...updates, url: normalizePowerBiUrl(updates.url) } : updates;
        if (normalizedUpdates.url) rememberTenant(normalizedUpdates.url);
        return { ...s, ...normalizedUpdates };
      })
    );
  }, [rememberTenant]);

  const moveSlide = useCallback((fromIndex: number, toIndex: number) => {
    setSlides((prev) => {
      const clampedTo = Math.max(0, Math.min(toIndex, prev.length - 1));
      if (fromIndex < 0 || fromIndex >= prev.length) return prev;
      const newSlides = [...prev];
      const [removed] = newSlides.splice(fromIndex, 1);
      newSlides.splice(clampedTo, 0, removed);
      return newSlides;
    });
  }, []);

  const updateSettings = useCallback((updates: Partial<AppSettings>) => {
    setSettingsState((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetSettings = useCallback(() => setSettingsState(DEFAULT_SETTINGS), []);

  const duplicateSlide = useCallback((id: string) => {
    setSlides((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx === -1) return prev;
      const original = prev[idx];
      const copy: Slide = { ...original, id: generateId(), name: original.name + ' (cópia)' };
      const newSlides = [...prev];
      newSlides.splice(idx + 1, 0, copy);
      return newSlides;
    });
  }, []);

  return {
    slides,
    activeSlides,
    settings,
    mounted,
    addSlide,
    appendSlides,
    setAllSlides,
    clearSlides,
    removeSlide,
    updateSlide,
    moveSlide,
    duplicateSlide,
    updateSettings,
    resetSettings,
  };
}
