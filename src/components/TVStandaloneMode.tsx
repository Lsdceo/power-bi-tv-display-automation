'use client';

import { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Slide, AppSettings } from '@/lib/types';
import { normalizePowerBiUrl, isSafeUrl } from '@/lib/urlHelper';

interface Props {
  slides: Slide[];
  settings: AppSettings;
  onExit: () => void;
}

export default function TVStandaloneMode({ slides, settings, onExit }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [clock, setClock] = useState(new Date());
  const [showOverlay, setShowOverlay] = useState(false);
  const [loadedSlides, setLoadedSlides] = useState<Set<number>>(new Set());
  const [timedOutSlides, setTimedOutSlides] = useState<Set<number>>(new Set());
  const [reportActiveSlides, setReportActiveSlides] = useState<Set<number>>(new Set());
  const [isPlaying, setIsPlaying] = useState(settings.autoStart || settings.kioskMode);
  const [iframeKeys, setIframeKeys] = useState<number[]>(() => slides.map(() => 0));
  const [refreshCounts, setRefreshCounts] = useState<number[]>(() => slides.map(() => 0));
  const [showDebug, setShowDebug] = useState(false);
  const [debugLog, setDebugLog] = useState<string[]>([]);
  const initialLoadDoneRef = useRef(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const overlayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentWatchdogRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const loadTimeoutRefs = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const lastRefreshTime = useRef<number[]>(slides.map(() => 0));
  const loadedAtRef = useRef<number[]>(slides.map(() => 0));
  const lastReportActivityRef = useRef<number[]>(slides.map(() => 0));
  const hasSeenPowerBiMessagesRef = useRef(false);
  const iframeRefs = useRef<(HTMLIFrameElement | null)[]>(slides.map(() => null));

  const currentSlide = slides[currentIndex];
  const duration = currentSlide ? (currentSlide.duration > 0 ? currentSlide.duration : settings.globalDuration) * 1000 : settings.globalDuration * 1000;
  const preloadMode = settings.preloadMode || 'all';
  const loadTimeoutSeconds = settings.iframeLoadTimeout || 45;

  const requiredIndexes = useMemo(() => {
    if (slides.length === 0) return [];
    if (preloadMode === 'all' || slides.length <= 3) return slides.map((_, i) => i);
    return Array.from(new Set([
      (currentIndex - 1 + slides.length) % slides.length,
      currentIndex,
      (currentIndex + 1) % slides.length,
    ])).sort((a, b) => a - b);
  }, [currentIndex, preloadMode, slides]);

  const readyIndexes = useMemo(() => requiredIndexes.filter((i) => loadedSlides.has(i) || timedOutSlides.has(i)), [loadedSlides, requiredIndexes, timedOutSlides]);
  const allReady = requiredIndexes.length > 0 && readyIndexes.length >= requiredIndexes.length;
  if (allReady) initialLoadDoneRef.current = true;
  const showLoading = !initialLoadDoneRef.current && !allReady;
  const currentTimedOut = timedOutSlides.has(currentIndex) && !loadedSlides.has(currentIndex);

  const getSlideUrl = useCallback((slide: Slide) => normalizePowerBiUrl(slide.url, { hideChrome: settings.hideChrome, tenantId: settings.tenantId || undefined }), [settings.hideChrome, settings.tenantId]);

  const addLog = useCallback((msg: string) => {
    const timestamp = new Date().toLocaleTimeString('pt-BR');
    console.log(`[PBI Slideshow] ${msg}`);
    setDebugLog((prev) => [...prev.slice(-70), `[${timestamp}] ${msg}`]);
  }, []);

  const clearLoadTimer = useCallback((index: number) => {
    const timer = loadTimeoutRefs.current[index];
    if (timer) clearTimeout(timer);
    delete loadTimeoutRefs.current[index];
  }, []);

  const scheduleLoadTimer = useCallback((index: number) => {
    clearLoadTimer(index);
    loadTimeoutRefs.current[index] = setTimeout(() => {
      addLog(`⏱️ Iframe ${index} demorou mais de ${loadTimeoutSeconds}s`);
      setTimedOutSlides((prev) => new Set(prev).add(index));
    }, loadTimeoutSeconds * 1000);
  }, [addLog, clearLoadTimer, loadTimeoutSeconds]);

  const refreshIframe = useCallback((index: number, force = false) => {
    const now = Date.now();
    const lastRefresh = lastRefreshTime.current[index] || 0;
    if (!force && now - lastRefresh < 30000) {
      addLog(`⏳ Iframe ${index + 1} não renovado: muito recente`);
      return;
    }

    lastRefreshTime.current[index] = now;
    clearLoadTimer(index);
    setLoadedSlides((prev) => { const next = new Set(prev); next.delete(index); return next; });
    setTimedOutSlides((prev) => { const next = new Set(prev); next.delete(index); return next; });
    setReportActiveSlides((prev) => { const next = new Set(prev); next.delete(index); return next; });
    loadedAtRef.current[index] = 0;
    lastReportActivityRef.current[index] = 0;
    setIframeKeys((prev) => { const next = [...prev]; next[index] = (next[index] || 0) + 1; return next; });
    setRefreshCounts((prev) => { const next = [...prev]; next[index] = (next[index] || 0) + 1; return next; });
    addLog(`🔄 Renovando iframe ${index + 1} (${slides[index]?.name})`);
  }, [addLog, clearLoadTimer, slides]);

  const goToSlide = useCallback((nextIndex: number) => {
    setCurrentIndex((prev) => {
      if (prev === nextIndex || slides.length <= 1) return prev;
      // Recarrega o slide que está saindo e os vizinhos (anterior e seguinte)
      // para manter a sessão ativa quando o slideshow voltar a eles.
      const prevNeighbor = (prev - 1 + slides.length) % slides.length;
      const nextNeighbor = (prev + 1) % slides.length;
      refreshIframe(prev, true);
      if (prevNeighbor !== prev && prevNeighbor !== nextIndex) refreshIframe(prevNeighbor, true);
      if (nextNeighbor !== prev && nextNeighbor !== nextIndex) refreshIframe(nextNeighbor, true);
      return nextIndex;
    });
  }, [refreshIframe, slides.length]);

  const refreshAll = useCallback(() => {
    addLog('🔄 Renovando todos os iframes');
    Object.keys(loadTimeoutRefs.current).forEach((key) => clearLoadTimer(Number(key)));
    setLoadedSlides(new Set());
    setTimedOutSlides(new Set());
    setReportActiveSlides(new Set());
    loadedAtRef.current = slides.map(() => 0);
    lastReportActivityRef.current = slides.map(() => 0);
    setIsPlaying(false);
    setIframeKeys((prev) => prev.map((k) => k + 1));
    lastRefreshTime.current = slides.map(() => Date.now());
  }, [addLog, clearLoadTimer, slides]);

  const handleIframeLoad = useCallback((index: number) => {
    clearLoadTimer(index);
    addLog(`✅ Iframe ${index + 1} carregado (${slides[index]?.name})`);
    loadedAtRef.current[index] = Date.now();
    setLoadedSlides((prev) => new Set(prev).add(index));
    setTimedOutSlides((prev) => { const next = new Set(prev); next.delete(index); return next; });
    setRefreshCounts((prev) => { const next = [...prev]; next[index] = 0; return next; });
  }, [addLog, clearLoadTimer, slides]);

  const handleIframeError = useCallback((index: number) => {
    addLog(`❌ Iframe ${index + 1} indicou erro`);
    setTimedOutSlides((prev) => new Set(prev).add(index));
    setTimeout(() => {
      if ((refreshCounts[index] || 0) < 5) refreshIframe(index, true);
      else addLog(`⚠️ Iframe ${index + 1} excedeu tentativas automáticas`);
    }, 10000);
  }, [addLog, refreshCounts, refreshIframe]);

  useEffect(() => {
    if (allReady && !isPlaying && (settings.autoStart || settings.kioskMode)) setIsPlaying(true);
  }, [allReady, isPlaying, settings.autoStart, settings.kioskMode]);

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!isPlaying || !allReady || slides.length <= 1) return;
    timerRef.current = setTimeout(() => goToSlide((currentIndex + 1) % slides.length), duration);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [allReady, currentIndex, duration, goToSlide, isPlaying, slides.length]);

  useEffect(() => {
    if (progressRef.current) clearInterval(progressRef.current);
    setProgress(0);
    if (!isPlaying || !allReady || slides.length <= 1) return;
    const start = Date.now();
    progressRef.current = setInterval(() => setProgress(Math.min(((Date.now() - start) / duration) * 100, 100)), 100);
    return () => { if (progressRef.current) clearInterval(progressRef.current); };
  }, [allReady, currentIndex, duration, isPlaying, slides.length]);

  // Recebe mensagens postMessage do Power BI.
  // Isso ajuda a diferenciar um relatório realmente renderizado de uma página de login
  // carregada dentro do iframe. Não é 100% garantido, mas é o melhor sinal disponível
  // sem Azure/Power BI Embedded API.
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (!String(event.origin).includes('powerbi.com')) return;
      const index = iframeRefs.current.findIndex((iframe) => iframe?.contentWindow === event.source);
      if (index === -1) return;

      hasSeenPowerBiMessagesRef.current = true;
      lastReportActivityRef.current[index] = Date.now();
      setReportActiveSlides((prev) => new Set(prev).add(index));
      setTimedOutSlides((prev) => { const next = new Set(prev); next.delete(index); return next; });
    };

    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  // Watchdog do slide atual.
  // Antes havia um refresh preventivo em intervalos fixos; isso reiniciava dashboards
  // mesmo quando estavam normais. Agora o app só age quando o slide atual está
  // sem load, marcado como timeout ou parece ter carregado uma página de login
  // após já termos visto mensagens reais do Power BI na sessão.
  useEffect(() => {
    if (currentWatchdogRef.current) clearInterval(currentWatchdogRef.current);
    if (slides.length === 0) return;

    currentWatchdogRef.current = setInterval(() => {
      const now = Date.now();
      const idx = currentIndex;
      const slide = slides[idx];
      const isPowerBi = !!slide?.url && (slide.url.includes('powerbi.com') || slide.url.includes('powerbigov.us'));
      const lastRefresh = lastRefreshTime.current[idx] || 0;
      const loadedAt = loadedAtRef.current[idx] || 0;
      const loaded = loadedSlides.has(idx);
      const timedOut = timedOutSlides.has(idx);
      const reportActive = reportActiveSlides.has(idx);

      if (!loaded && now - lastRefresh > loadTimeoutSeconds * 1000) {
        addLog(`⏱️ Slide atual ${idx + 1} não terminou load; tentando recuperar`);
        setTimedOutSlides((prev) => new Set(prev).add(idx));
        if ((refreshCounts[idx] || 0) < 3) refreshIframe(idx, true);
        else if (slides.length > 1) goToSlide((idx + 1) % slides.length);
        return;
      }

      if (timedOut) {
        if ((refreshCounts[idx] || 0) < 3 && now - lastRefresh > 45000) refreshIframe(idx, true);
        else if (slides.length > 1 && (refreshCounts[idx] || 0) >= 3) goToSlide((idx + 1) % slides.length);
        return;
      }

      if (
        isPowerBi &&
        loaded &&
        loadedAt > 0 &&
        hasSeenPowerBiMessagesRef.current &&
        !reportActive &&
        now - loadedAt > Math.max(60000, loadTimeoutSeconds * 1000)
      ) {
        addLog(`⚠️ Slide ${idx + 1} carregou sem sinal do Power BI; possível tela de login`);
        setTimedOutSlides((prev) => new Set(prev).add(idx));
        hasSeenPowerBiMessagesRef.current = false;
        refreshIframe(idx, true);
      }
    }, 10000);

    return () => { if (currentWatchdogRef.current) clearInterval(currentWatchdogRef.current); };
  }, [addLog, currentIndex, goToSlide, loadTimeoutSeconds, loadedSlides, refreshCounts, refreshIframe, reportActiveSlides, slides, timedOutSlides]);

  useEffect(() => {
    const show = () => {
      if (!settings.showControls) return;
      setShowOverlay(true);
      if (overlayRef.current) clearTimeout(overlayRef.current);
      overlayRef.current = setTimeout(() => setShowOverlay(false), settings.kioskMode ? 2500 : 5000);
    };
    window.addEventListener('mousemove', show);
    window.addEventListener('touchstart', show);
    return () => {
      window.removeEventListener('mousemove', show);
      window.removeEventListener('touchstart', show);
      if (overlayRef.current) clearTimeout(overlayRef.current);
    };
  }, [settings.kioskMode, settings.showControls]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (slides.length === 0) return;
      switch (e.key) {
        case 'ArrowRight': goToSlide((currentIndex + 1) % slides.length); break;
        case 'ArrowLeft': goToSlide((currentIndex - 1 + slides.length) % slides.length); break;
        case ' ': e.preventDefault(); setIsPlaying((p) => !p); break;
        case 'Escape': onExit(); break;
        case 'f': case 'F':
          if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
          else document.exitFullscreen().catch(() => {});
          break;
        case 'r': case 'R': refreshAll(); break;
        case 'd': case 'D': setShowDebug((p) => !p); break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentIndex, goToSlide, onExit, refreshAll, slides.length]);

  useEffect(() => {
    const tryFs = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    };
    const handler = () => { tryFs(); document.removeEventListener('click', handler); };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  useEffect(() => () => {
    Object.values(loadTimeoutRefs.current).forEach(clearTimeout);
  }, []);

  // Renova o iframe do slide atual periodicamente para evitar sessão expirada.
  useEffect(() => {
    if (settings.sessionRefreshInterval <= 0 || slides.length === 0) return;
    const interval = setInterval(() => {
      addLog(`🔄 Renovação programada de sessão (${settings.sessionRefreshInterval}min) — slide atual ${currentIndex + 1}`);
      refreshIframe(currentIndex, true);
    }, settings.sessionRefreshInterval * 60 * 1000);
    return () => clearInterval(interval);
  }, [addLog, currentIndex, refreshIframe, settings.sessionRefreshInterval, slides.length]);

  const getContainerStyle = (index: number): CSSProperties => {
    const isCurrent = index === currentIndex;
    const durationMs = settings.transition === 'none' ? 0 : settings.transitionDuration;
    if (settings.transition === 'slide') {
      const offset = ((index - currentIndex + slides.length) % slides.length);
      const translate = isCurrent ? '0%' : offset <= slides.length / 2 ? '100%' : '-100%';
      return {
        transform: `translateX(${translate})`,
        opacity: isCurrent ? 1 : 0,
        zIndex: isCurrent ? 2 : 1,
        pointerEvents: isCurrent ? 'auto' : 'none',
        transition: `transform ${durationMs}ms ease, opacity ${durationMs}ms ease`,
      };
    }
    return {
      opacity: isCurrent ? 1 : 0,
      zIndex: isCurrent ? 2 : 1,
      pointerEvents: isCurrent ? 'auto' : 'none',
      transition: `opacity ${durationMs}ms ease`,
    };
  };

  if (slides.length === 0) return null;

  return (
    <div className={`fixed inset-0 bg-black z-50 ${settings.kioskMode ? 'cursor-none' : ''}`}>
      {slides.map((slide, index) => {
        const shouldRender = requiredIndexes.includes(index);
        return (
          <div key={slide.id} className="absolute inset-0 overflow-hidden" style={getContainerStyle(index)}>
            {shouldRender && isSafeUrl(getSlideUrl(slide)) && (
              <iframe
                key={`${slide.id}-${iframeKeys[index] || 0}`}
                ref={(el) => { iframeRefs.current[index] = el; if (el && !loadedSlides.has(index)) scheduleLoadTimer(index); }}
                src={getSlideUrl(slide)}
                className="w-full h-full border-0"
                title={slide.name}
                allowFullScreen
                allow="fullscreen"
                onLoad={() => handleIframeLoad(index)}
                onError={() => handleIframeError(index)}
              />
            )}
          </div>
        );
      })}

      {showLoading && (
        <div className="absolute inset-0 bg-gray-950 flex items-center justify-center z-30">
          <div className="text-center space-y-6 max-w-md px-8">
            <div className="w-16 h-16 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <div>
              <h2 className="text-lg font-bold text-white mb-2">Preparando apresentação...</h2>
              <p className="text-sm text-gray-500">{preloadMode === 'all' ? `Pré-carregando ${slides.length} telas para troca instantânea` : 'Pré-carregando slide atual e vizinhos para economizar memória'}</p>
            </div>
            <div className="space-y-2 text-left">
              {requiredIndexes.map((i) => (
                <div key={slides[i].id} className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full shrink-0 transition-colors ${loadedSlides.has(i) ? 'bg-green-500' : timedOutSlides.has(i) ? 'bg-orange-500' : 'bg-gray-700 animate-pulse'}`} />
                  <span className={`text-xs truncate ${loadedSlides.has(i) ? 'text-green-400' : timedOutSlides.has(i) ? 'text-orange-400' : 'text-gray-500'}`}>{slides[i].name}{loadedSlides.has(i) ? ' ✓' : timedOutSlides.has(i) ? ' demorou' : ' ...'}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-600">{readyIndexes.length} / {requiredIndexes.length} prontos</p>
          </div>
        </div>
      )}

      {currentTimedOut && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="pointer-events-auto bg-gray-950/90 border border-orange-700/40 rounded-2xl p-6 max-w-md text-center shadow-2xl">
            <div className="text-4xl mb-3">⚠️</div>
            <h3 className="text-white font-bold text-lg mb-2">Dashboard demorou para carregar</h3>
            <p className="text-gray-400 text-sm mb-5">O Power BI pode estar pedindo login, bloqueado ou lento. Você pode recarregar, abrir em nova aba ou pular este slide.</p>
            <div className="flex flex-wrap gap-2 justify-center">
              <button onClick={() => refreshIframe(currentIndex, true)} className="px-4 py-2 rounded-lg bg-yellow-500 text-black text-sm font-semibold">Recarregar</button>
              <a href={getSlideUrl(currentSlide)} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-lg bg-gray-800 text-gray-200 text-sm">Abrir</a>
              {slides.length > 1 && <button onClick={() => goToSlide((currentIndex + 1) % slides.length)} className="px-4 py-2 rounded-lg bg-gray-800 text-gray-200 text-sm">Pular</button>}
            </div>
          </div>
        </div>
      )}

      {allReady && loadedSlides.size < requiredIndexes.length && (
        <div className="absolute top-2 right-2 z-30 bg-yellow-500/90 text-black text-xs px-3 py-1.5 rounded-full font-medium animate-pulse">🔄 Renovando sessão...</div>
      )}

      {settings.showProgress && allReady && slides.length > 1 && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-gray-900/50 z-20"><div className="h-full bg-yellow-500 transition-none" style={{ width: `${progress}%` }} /></div>
      )}

      {settings.showControls && allReady && (
        <div className={`absolute inset-x-0 bottom-0 z-20 transition-all duration-500 ${showOverlay ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'}`}>
          <div className="bg-gradient-to-t from-black/90 to-transparent pt-16 pb-6 px-8">
            <div className="max-w-3xl mx-auto flex items-center justify-between">
              <div>
                <p className="text-white text-sm font-medium">{currentSlide?.name}</p>
                <p className="text-gray-500 text-xs">{currentIndex + 1} / {slides.length}{settings.showClock && <> • {clock.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</>}{!isPlaying && <span className="text-yellow-400 ml-2">⏸ Pausado</span>}</p>
              </div>
              <div className="flex items-center gap-4">
                {slides.length > 1 && (
                  <div className="flex items-center gap-1">
                    {(() => {
                      const maxDots = 4;
                      if (slides.length <= maxDots) {
                        return slides.map((_, i) => (
                          <button key={i} onClick={() => goToSlide(i)} className={`rounded-full transition-all ${i === currentIndex ? 'w-8 h-2.5 bg-yellow-500' : loadedSlides.has(i) ? 'w-2.5 h-2.5 bg-gray-600 hover:bg-gray-400' : 'w-2.5 h-2.5 bg-orange-600 animate-pulse'}`} />
                        ));
                      }

                      const half = Math.floor(maxDots / 2);
                      let start = Math.max(0, currentIndex - half);
                      const end = Math.min(slides.length - 1, start + maxDots - 1);
                      start = Math.max(0, end - maxDots + 1);
                      const dots: number[] = [];
                      for (let i = start; i <= end; i++) dots.push(i);
                      const showLeftEllipsis = start > 0;
                      const showRightEllipsis = end < slides.length - 1;

                      return (
                        <>
                          {showLeftEllipsis && (
                            <button onClick={() => goToSlide(Math.max(0, start - 1))} className="text-gray-500 hover:text-gray-300 text-xs px-0.5 transition-colors shrink-0">‹</button>
                          )}
                          {dots.map((i) => (
                            <button key={i} onClick={() => goToSlide(i)} className={`rounded-full transition-all shrink-0 ${i === currentIndex ? 'w-8 h-2.5 bg-yellow-500' : loadedSlides.has(i) ? 'w-2.5 h-2.5 bg-gray-600 hover:bg-gray-400' : 'w-2.5 h-2.5 bg-orange-600 animate-pulse'}`} />
                          ))}
                          {showRightEllipsis && (
                            <button onClick={() => goToSlide(Math.min(slides.length - 1, end + 1))} className="text-gray-500 hover:text-gray-300 text-xs px-0.5 transition-colors shrink-0">›</button>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}
                <button onClick={refreshAll} className="text-xs text-gray-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors">🔄 Refresh</button>
                <button onClick={() => setIsPlaying((p) => !p)} className="text-xs text-gray-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors">{isPlaying ? '⏸ Pausar' : '▶️ Continuar'}</button>
                <button onClick={onExit} className="text-xs text-gray-500 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors">Sair</button>
                <button onClick={() => setShowDebug((p) => !p)} className="text-xs text-blue-400 hover:text-blue-300 px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors">🐛 Debug</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {settings.showClock && allReady && !settings.showControls && (
        <div className="absolute bottom-4 right-5 z-20 text-white/50 text-sm font-mono">{clock.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
      )}

      {showDebug && (
        <div className="absolute top-4 left-4 z-50 w-96 max-h-[80vh] bg-gray-900/95 backdrop-blur border border-gray-700 rounded-xl shadow-2xl overflow-hidden">
          <div className="p-3 border-b border-gray-700 flex items-center justify-between"><h3 className="text-sm font-bold text-white">🐛 Debug Panel</h3><button onClick={() => setShowDebug(false)} className="text-gray-400 hover:text-white">✕</button></div>
          <div className="p-3 space-y-3 text-xs">
            <div className="bg-gray-800/50 rounded-lg p-2 space-y-1">
              <p className="text-gray-400">Status: <span className={allReady ? 'text-green-400' : 'text-yellow-400'}>{allReady ? 'Ready' : 'Loading'}</span></p>
              <p className="text-gray-400">Playing: <span className={isPlaying ? 'text-green-400' : 'text-red-400'}>{isPlaying ? 'Yes' : 'No'}</span></p>
              <p className="text-gray-400">Preload: {preloadMode}</p>
              <p className="text-gray-400">Slides prontos: {readyIndexes.length}/{requiredIndexes.length}</p>
              <p className="text-gray-400">Slide atual: {currentIndex + 1}</p>
              <p className="text-gray-400">Session refresh: {settings.sessionRefreshInterval}min</p>
            </div>
            <div className="space-y-1"><p className="text-gray-300 font-medium">Iframes:</p>{slides.map((slide, i) => <div key={slide.id} className="flex items-center justify-between bg-gray-800/30 rounded p-2"><div className="flex items-center gap-2 min-w-0"><div className={`w-2 h-2 rounded-full ${loadedSlides.has(i) ? 'bg-green-500' : timedOutSlides.has(i) ? 'bg-orange-500' : requiredIndexes.includes(i) ? 'bg-yellow-500 animate-pulse' : 'bg-gray-700'}`} /><span className="text-gray-400 truncate">{i + 1}. {slide.name}</span></div><button onClick={() => refreshIframe(i, true)} className="text-blue-400 hover:text-blue-300 px-1.5 py-0.5 bg-blue-500/10 rounded">🔄</button></div>)}</div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-700"><button onClick={() => refreshIframe((currentIndex + 1) % slides.length, true)} className="px-2 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg">🔄 Refresh próximo</button><button onClick={refreshAll} className="px-2 py-1.5 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 rounded-lg">🔄 Refresh todos</button><button onClick={() => handleIframeError(currentIndex)} className="px-2 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg">❌ Simular erro</button><button onClick={() => setDebugLog([])} className="px-2 py-1.5 bg-gray-500/20 hover:bg-gray-500/30 text-gray-400 rounded-lg">🗑️ Limpar log</button></div>
            <div className="space-y-1 pt-2 border-t border-gray-700"><p className="text-gray-300 font-medium">Log:</p><div className="bg-gray-950 rounded-lg p-2 max-h-40 overflow-y-auto font-mono text-[10px] space-y-0.5">{debugLog.length === 0 ? <p className="text-gray-600">Nenhum log ainda...</p> : debugLog.map((log, i) => <p key={i} className="text-gray-400">{log}</p>)}</div></div>
            <div className="text-[10px] text-gray-600 pt-2 border-t border-gray-700">Atalho: <kbd className="bg-gray-800 px-1 rounded">D</kbd> = toggle debug</div>
          </div>
        </div>
      )}
    </div>
  );
}
