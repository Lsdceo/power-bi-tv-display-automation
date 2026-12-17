'use client';

import { useState, useCallback, useEffect } from 'react';
import { Settings, LayoutList, Tv, Download, Upload, Monitor, Play, CheckCircle, CircleAlert } from 'lucide-react';
import { useSlideshow } from '@/hooks/useSlideshow';
import { Slide, AppSettings } from '@/lib/types';
import SlideManager from './SlideManager';
import SettingsPanel from './SettingsPanel';
import TVStandaloneMode from './TVStandaloneMode';
import PowerBILogin from './PowerBILogin';

type Tab = 'slides' | 'settings';
type ImportMode = 'replace' | 'merge';

interface ImportedConfig {
  slides?: Partial<Slide>[];
  settings?: Partial<AppSettings>;
}

export default function SlideshowApp() {
  const slideshow = useSlideshow();

  const [activeTab, setActiveTab] = useState<Tab>('slides');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [presentMode, setPresentMode] = useState(false);

  useEffect(() => {
    const scale = (slideshow.settings.uiScale || 100) / 100;

    // Tailwind's rem-based classes only scale if the root font-size changes.
    // The previous implementation only updated --ui-scale, but that variable
    // was not used by the layout, so the buttons stayed the same size.
    document.documentElement.style.setProperty('--ui-scale', scale.toString());
    document.documentElement.style.fontSize = `${16 * scale}px`;

    return () => {
      document.documentElement.style.removeProperty('--ui-scale');
      document.documentElement.style.fontSize = '';
    };
  }, [slideshow.settings.uiScale]);

  const handleLoginStatusChange = useCallback((loggedIn: boolean) => setIsLoggedIn(loggedIn), []);

  const handleExportConfig = () => {
    const config = {
      version: 2,
      slides: slideshow.slides,
      settings: slideshow.settings,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pbi-slideshow-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const applyImportedConfig = (config: ImportedConfig, mode: ImportMode) => {
    if (Array.isArray(config.slides)) {
      if (mode === 'replace') slideshow.setAllSlides(config.slides);
      else slideshow.appendSlides(config.slides);
    }
    if (config.settings) slideshow.updateSettings(config.settings);
  };

  const handleImportConfig = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const config = JSON.parse(ev.target?.result as string) as ImportedConfig;
          if (!Array.isArray(config.slides) && !config.settings) {
            alert('Arquivo inválido: não encontrei slides nem configurações.');
            return;
          }

          const shouldReplace = confirm(
            'Como deseja importar?\n\nOK = Substituir slides atuais\nCancelar = Adicionar aos slides atuais'
          );
          applyImportedConfig(config, shouldReplace ? 'replace' : 'merge');
          alert('Configuração importada com sucesso.');
        } catch {
          alert('Arquivo inválido.');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  if (presentMode) {
    return <TVStandaloneMode slides={slideshow.activeSlides} settings={slideshow.settings} onExit={() => setPresentMode(false)} />;
  }

  if (!slideshow.mounted) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-950">
        <div className="w-[2.5rem] h-[2.5rem] border-[3px] border-yellow-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const readyForTv = slideshow.activeSlides.length > 0;

  return (
    <div className="h-screen w-screen flex bg-gray-950 text-white overflow-hidden">
      <div className={`flex flex-col border-r border-gray-800/80 bg-gray-900/50 backdrop-blur transition-all duration-300 ${sidebarCollapsed ? 'w-0 overflow-hidden' : 'w-[28rem]'}`}>
        <div className="p-[1.2rem] border-b border-gray-800/80 space-y-[0.8rem]">
          <div className="flex items-center gap-[0.8rem]">
            <div className="w-[3rem] h-[3rem] bg-gradient-to-br from-yellow-400 to-amber-600 rounded-[0.8rem] flex items-center justify-center shadow-lg shadow-yellow-500/20">
              <Tv size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-[1.2rem] font-bold text-white tracking-tight">PBI Slideshow</h1>
              <p className="text-[0.75rem] text-gray-500">Player para TV • Sessão auto-renovável</p>
            </div>
          </div>

          <PowerBILogin onLoginStatusChange={handleLoginStatusChange} firstSlideUrl={slideshow.activeSlides[0]?.url} />

          <div className="grid grid-cols-3 gap-[0.45rem]">
            <StatusPill ok={isLoggedIn} label="Power BI" value={isLoggedIn ? 'logado' : 'pendente'} />
            <StatusPill ok={readyForTv} label="Slides" value={`${slideshow.activeSlides.length} ativos`} />
            <StatusPill ok={slideshow.settings.kioskMode} label="Modo" value={slideshow.settings.kioskMode ? 'kiosk' : 'normal'} neutral={!slideshow.settings.kioskMode} />
          </div>

          <div className="space-y-[0.6rem]">
            <button onClick={() => setPresentMode(true)} disabled={!readyForTv} className="w-full flex items-center justify-center gap-[0.5rem] px-[1rem] py-[0.9rem] bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 disabled:from-gray-700 disabled:to-gray-700 disabled:text-gray-500 text-gray-900 font-semibold rounded-[0.8rem] text-[1rem] transition-all shadow-lg shadow-yellow-500/20 disabled:shadow-none">
              <Tv size={22} /> 📺 Modo TV ({slideshow.activeSlides.length} slides)
            </button>

            {!isLoggedIn && readyForTv && <p className="text-[0.75rem] text-orange-400 text-center">⚠️ Faça login no Power BI primeiro</p>}
            <p className="text-[0.7rem] text-gray-600 text-center leading-relaxed">Tela cheia com renovação automática de sessão</p>

            <div className="flex gap-[0.5rem]">
              <button onClick={handleExportConfig} className="flex-1 p-[0.7rem] text-gray-400 hover:text-white rounded-[0.6rem] hover:bg-gray-800 transition-colors border border-gray-800 flex items-center justify-center gap-[0.4rem] text-[0.8rem]"><Download size={16} /> Exportar</button>
              <button onClick={handleImportConfig} className="flex-1 p-[0.7rem] text-gray-400 hover:text-white rounded-[0.6rem] hover:bg-gray-800 transition-colors border border-gray-800 flex items-center justify-center gap-[0.4rem] text-[0.8rem]"><Upload size={16} /> Importar</button>
            </div>
          </div>
        </div>

        <div className="flex border-b border-gray-800/80">
          <button onClick={() => setActiveTab('slides')} className={`flex-1 flex items-center justify-center gap-[0.5rem] py-[0.8rem] text-[0.9rem] font-medium transition-colors border-b-2 ${activeTab === 'slides' ? 'text-yellow-400 border-yellow-400' : 'text-gray-500 border-transparent hover:text-gray-300'}`}><LayoutList size={18} /> Slides</button>
          <button onClick={() => setActiveTab('settings')} className={`flex-1 flex items-center justify-center gap-[0.5rem] py-[0.8rem] text-[0.9rem] font-medium transition-colors border-b-2 ${activeTab === 'settings' ? 'text-yellow-400 border-yellow-400' : 'text-gray-500 border-transparent hover:text-gray-300'}`}><Settings size={18} /> Configurações</button>
        </div>

        <div className="flex-1 overflow-y-auto p-[1rem] custom-scrollbar">
          {activeTab === 'slides' ? (
            <SlideManager slides={slideshow.slides} onAdd={slideshow.addSlide} onRemove={slideshow.removeSlide} onUpdate={slideshow.updateSlide} onMove={slideshow.moveSlide} onDuplicate={slideshow.duplicateSlide} onClear={slideshow.clearSlides} />
          ) : (
            <SettingsPanel settings={slideshow.settings} onUpdate={slideshow.updateSettings} onReset={slideshow.resetSettings} />
          )}
        </div>
      </div>

      <div className="relative z-30 flex items-center">
        <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="absolute -right-[1.5rem] top-1/2 -translate-y-1/2 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white p-[0.5rem] rounded-r-lg transition-all border border-l-0 border-gray-700">
          <div className={`transition-transform ${sidebarCollapsed ? 'rotate-0' : 'rotate-180'}`}>
            <svg width="14" height="14" viewBox="0 0 12 12" fill="none"><path d="M4.5 2L8.5 6L4.5 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </button>
      </div>

      <div className="flex-1 flex flex-col relative">
        <div className="flex-1 flex items-center justify-center bg-gray-950 p-[2rem]">
          <div className="text-center space-y-[1.5rem] max-w-[36rem]">
            <div className="w-[6rem] h-[6rem] bg-yellow-500/10 rounded-[1.5rem] flex items-center justify-center mx-auto border border-yellow-500/20"><Monitor size={48} className="text-yellow-400" /></div>
            <div>
              <h2 className="text-[1.5rem] font-bold text-white mb-[0.5rem]">Power BI Slideshow para TV</h2>
              <p className="text-gray-400 text-[0.95rem] leading-relaxed">Exiba dashboards em rotação automática na TV.</p>
              <p className="text-green-400 text-[0.8rem] mt-[0.5rem]">✅ Sessão renovada automaticamente • ✅ Analytics/Speed Insights ativo</p>
            </div>

            <div className="grid grid-cols-2 gap-[0.8rem] text-left">
              <InfoCard title="Slides cadastrados" value={slideshow.slides.length.toString()} detail={`${slideshow.activeSlides.length} ativos`} />
              <InfoCard title="Tempo por slide" value={`${slideshow.settings.globalDuration}s`} detail={`Transição: ${slideshow.settings.transition}`} />
              <InfoCard title="Pré-carregamento" value={slideshow.settings.preloadMode === 'nearby' ? 'Leve' : 'Todos'} detail={slideshow.settings.preloadMode === 'nearby' ? 'Atual + vizinhos' : 'Troca instantânea'} />
              <InfoCard title="Kiosk" value={slideshow.settings.kioskMode ? 'Ativo' : 'Inativo'} detail={slideshow.settings.hideChrome ? 'Chrome Power BI oculto' : 'Chrome visível'} />
            </div>

            <div className="bg-gray-900/50 rounded-[1rem] p-[1.5rem] text-left space-y-[1rem] border border-gray-800">
              <h3 className="text-[1rem] font-semibold text-white">Passos:</h3>
              <Step n={1} title="Faça login no Power BI" desc='Clique em "Fazer Login"' done={isLoggedIn} />
              <Step n={2} title="Adicione os slides" desc="Cole as URLs de cada relatório" done={readyForTv} />
              <Step n={3} title="Inicie o Modo TV" desc="Clique em 📺 Modo TV" done={false} />
            </div>

            <div className="bg-gray-900/50 rounded-[1rem] p-[1.2rem] text-left border border-gray-800">
              <p className="text-[0.8rem] text-gray-400">💡 <strong className="text-gray-300">Dica:</strong> use os <strong className="text-yellow-400">presets</strong> em Configurações. Para TVs fracas, escolha <strong className="text-yellow-400">Kiosk 24h</strong> ou pré-carregamento leve.</p>
            </div>

            {readyForTv && <button onClick={() => setPresentMode(true)} className="px-[2rem] py-[1rem] bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-gray-900 font-semibold rounded-[0.8rem] text-[1.1rem] transition-all shadow-lg shadow-yellow-500/20 inline-flex items-center gap-[0.6rem]"><Play size={22} /> Iniciar Modo TV</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ ok, label, value, neutral }: { ok: boolean; label: string; value: string; neutral?: boolean }) {
  const cls = neutral ? 'border-gray-700/60 bg-gray-800/30 text-gray-400' : ok ? 'border-green-700/40 bg-green-900/10 text-green-400' : 'border-orange-700/40 bg-orange-900/10 text-orange-400';
  return <div className={`rounded-[0.55rem] border px-[0.55rem] py-[0.45rem] ${cls}`}><p className="text-[0.58rem] uppercase tracking-wide opacity-70">{label}</p><p className="text-[0.72rem] font-medium truncate">{value}</p></div>;
}

function InfoCard({ title, value, detail }: { title: string; value: string; detail: string }) {
  return <div className="bg-gray-900/50 rounded-[0.9rem] p-[1rem] border border-gray-800"><p className="text-[0.72rem] text-gray-500 mb-1">{title}</p><p className="text-[1.2rem] text-white font-bold">{value}</p><p className="text-[0.72rem] text-gray-500">{detail}</p></div>;
}

function Step({ n, title, desc, done }: { n: number; title: string; desc: string; done: boolean }) {
  return (
    <div className="flex gap-[0.8rem]">
      <div className={`w-[2rem] h-[2rem] rounded-[0.5rem] flex items-center justify-center shrink-0 ${done ? 'bg-green-500/20' : 'bg-yellow-500/10'}`}>{done ? <CheckCircle size={16} className="text-green-400" /> : <span className="text-yellow-400 font-bold text-[0.85rem]">{n}</span>}</div>
      <div><p className={`text-[0.9rem] ${done ? 'text-green-400' : 'text-gray-300'}`}>{title}</p><p className="text-[0.75rem] text-gray-500 flex items-center gap-1">{!done && <CircleAlert size={12} />} {desc}</p></div>
    </div>
  );
}
