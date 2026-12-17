'use client';

import { RotateCcw, Sparkles } from 'lucide-react';
import { AppSettings } from '@/lib/types';

interface Props {
  settings: AppSettings;
  onUpdate: (updates: Partial<AppSettings>) => void;
  onReset: () => void;
}

const SCALE_PRESETS = [
  { label: '🖥️ PC', value: 100, desc: 'Padrão para monitor' },
  { label: '📺 TV HD', value: 150, desc: 'TV Full HD (1080p)' },
  { label: '📺 TV Grande', value: 200, desc: 'TV 55"-65"' },
  { label: '📺 TV 4K', value: 130, desc: 'TV 4K' },
];

const CONFIG_PRESETS: Array<{ label: string; desc: string; updates: Partial<AppSettings> }> = [
  {
    label: '🖥️ Escritório',
    desc: 'Uso no computador, com controles visíveis.',
    updates: { uiScale: 100, showControls: true, showProgress: true, showClock: true, kioskMode: false, autoStart: false, preloadMode: 'all', transition: 'fade', globalDuration: 30 },
  },
  {
    label: '📺 TV 55"',
    desc: 'Botões maiores e troca suave para TV Full HD.',
    updates: { uiScale: 200, showControls: true, showProgress: true, showClock: true, kioskMode: false, autoStart: true, preloadMode: 'all', transition: 'fade', transitionDuration: 500, globalDuration: 45 },
  },
  {
    label: '📺 TV 4K',
    desc: 'Escala moderada para painéis 4K.',
    updates: { uiScale: 130, showControls: true, showProgress: true, showClock: true, kioskMode: false, autoStart: true, preloadMode: 'all', transition: 'fade', transitionDuration: 500, globalDuration: 45 },
  },
  {
    label: '🕒 Kiosk 24h',
    desc: 'Mais limpo e leve para ficar rodando o dia todo.',
    updates: { uiScale: 180, showControls: false, showProgress: true, showClock: true, kioskMode: true, autoStart: true, hideChrome: true, preloadMode: 'nearby', transition: 'fade', sessionRefreshInterval: 15, refreshInterval: 10, iframeLoadTimeout: 45 },
  },
  {
    label: '🎤 Manual',
    desc: 'Apresentação com navegação pelo teclado.',
    updates: { uiScale: 120, showControls: true, showProgress: false, showClock: false, kioskMode: false, autoStart: false, preloadMode: 'nearby', transition: 'slide', transitionDuration: 400 },
  },
];

export default function SettingsPanel({ settings, onUpdate, onReset }: Props) {
  const currentScale = settings.uiScale || 100;

  const handleKioskChange = (enabled: boolean) => {
    if (!enabled) {
      onUpdate({ kioskMode: false });
      return;
    }
    onUpdate({
      kioskMode: true,
      autoStart: true,
      hideChrome: true,
      showControls: false,
      showClock: true,
      preloadMode: 'nearby',
    });
  };

  return (
    <div className="space-y-[1rem]">
      <div className="flex items-center justify-between">
        <h2 className="text-[1.1rem] font-semibold text-white flex items-center gap-[0.5rem]">
          <div className="w-[0.5rem] h-[0.5rem] rounded-full bg-blue-400" />
          Configurações
        </h2>
        <button onClick={onReset} className="text-[0.8rem] text-gray-400 hover:text-red-400 flex items-center gap-[0.3rem] transition-colors px-[0.6rem] py-[0.4rem] rounded-lg">
          <RotateCcw size={14} /> Resetar
        </button>
      </div>

      <div className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 rounded-[0.8rem] p-[1.2rem] border border-purple-700/30 space-y-[0.8rem]">
        <h3 className="text-[0.9rem] text-purple-300 font-medium flex items-center gap-2"><Sparkles size={16} /> Presets rápidos</h3>
        <div className="grid grid-cols-1 gap-[0.45rem]">
          {CONFIG_PRESETS.map((preset) => (
            <button key={preset.label} onClick={() => onUpdate(preset.updates)} className="px-[0.7rem] py-[0.6rem] rounded-[0.55rem] text-left transition-all border bg-gray-800/30 border-gray-700/50 text-gray-400 hover:bg-gray-800/60 hover:border-purple-500/40">
              <p className="text-[0.8rem] font-medium text-gray-200">{preset.label}</p>
              <p className="text-[0.62rem] text-gray-500">{preset.desc}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-br from-yellow-900/20 to-amber-900/20 rounded-[0.8rem] p-[1.2rem] border border-yellow-700/30 space-y-[0.8rem]">
        <div className="flex items-center justify-between">
          <label className="text-[0.9rem] text-yellow-300 font-medium">📺 Escala da interface</label>
          <span className="text-[1.1rem] text-yellow-400 font-bold font-mono">{currentScale}%</span>
        </div>
        <input type="range" min={80} max={300} step={10} value={currentScale} onChange={(e) => onUpdate({ uiScale: parseInt(e.target.value) })} className="w-full accent-yellow-500" />
        <div className="flex justify-between text-[0.65rem] text-gray-500 px-[0.2rem]"><span>80%</span><span>150%</span><span>200%</span><span>300%</span></div>
        <div className="grid grid-cols-2 gap-[0.4rem] pt-[0.4rem]">
          {SCALE_PRESETS.map((preset) => (
            <button key={preset.value} onClick={() => onUpdate({ uiScale: preset.value })} className={`px-[0.6rem] py-[0.5rem] rounded-[0.5rem] text-left transition-all border ${currentScale === preset.value ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-300' : 'bg-gray-800/30 border-gray-700/50 text-gray-400 hover:bg-gray-800/60'}`}>
              <p className="text-[0.8rem] font-medium">{preset.label}</p>
              <p className="text-[0.6rem] text-gray-500">{preset.desc}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-[1rem] bg-gray-800/30 rounded-[0.8rem] p-[1.2rem] border border-gray-700/50">
        <Range label="Tempo por slide (segundos)" value={settings.globalDuration} min={5} max={300} step={5} suffix="s" onChange={(globalDuration) => onUpdate({ globalDuration })} />
        <Range label="🔄 Renovar sessão a cada (min)" value={settings.sessionRefreshInterval} min={5} max={60} step={5} suffix="m" onChange={(sessionRefreshInterval) => onUpdate({ sessionRefreshInterval })} help="Evita sessões paradas por muito tempo." />
        <Range label="Atualizar dados a cada (min)" value={settings.refreshInterval} min={0} max={60} step={1} suffix="m" offWhenZero onChange={(refreshInterval) => onUpdate({ refreshInterval })} />
        <Range label="Tempo máximo de carregamento por slide (seg)" value={settings.iframeLoadTimeout || 45} min={15} max={120} step={5} suffix="s" onChange={(iframeLoadTimeout) => onUpdate({ iframeLoadTimeout })} help="Se passar desse tempo, o modo TV mostra botões de recuperação." />

        <div>
          <label className="text-[0.85rem] text-gray-300 block mb-[0.4rem]">Transição</label>
          <select value={settings.transition} onChange={(e) => onUpdate({ transition: e.target.value as AppSettings['transition'] })} className="w-full bg-gray-900/50 text-white text-[0.85rem] rounded-[0.5rem] px-[0.8rem] py-[0.6rem] border border-gray-700 focus:border-yellow-500 outline-none">
            <option value="fade">Fade</option>
            <option value="slide">Slide lateral</option>
            <option value="none">Sem transição</option>
          </select>
        </div>

        <Range label="Duração da transição (ms)" value={settings.transitionDuration} min={0} max={2000} step={100} suffix="ms" onChange={(transitionDuration) => onUpdate({ transitionDuration })} />

        <div>
          <label className="text-[0.85rem] text-gray-300 block mb-[0.4rem]">Pré-carregamento dos dashboards</label>
          <select value={settings.preloadMode || 'all'} onChange={(e) => onUpdate({ preloadMode: e.target.value as AppSettings['preloadMode'] })} className="w-full bg-gray-900/50 text-white text-[0.85rem] rounded-[0.5rem] px-[0.8rem] py-[0.6rem] border border-gray-700 focus:border-yellow-500 outline-none">
            <option value="all">Todos os slides — troca instantânea</option>
            <option value="nearby">Atual + anterior + próximo — mais leve</option>
          </select>
          <p className="text-[0.65rem] text-gray-500 mt-[0.3rem]">Use “mais leve” se a TV ou navegador travar com muitos relatórios.</p>
        </div>

        <div className="space-y-[0.7rem] pt-[0.6rem] border-t border-gray-700/50">
          <Toggle label="Mostrar controles" checked={settings.showControls} onChange={(v) => onUpdate({ showControls: v })} />
          <Toggle label="Mostrar barra de progresso" checked={settings.showProgress} onChange={(v) => onUpdate({ showProgress: v })} />
          <Toggle label="Mostrar relógio" checked={settings.showClock} onChange={(v) => onUpdate({ showClock: v })} />
          <Toggle label="Iniciar automaticamente" checked={settings.autoStart} onChange={(v) => onUpdate({ autoStart: v })} />
        </div>

        <div className="pt-[0.6rem] border-t border-gray-700/50 space-y-[0.5rem]">
          <Toggle label="📺 Esconder barras do Power BI" checked={settings.hideChrome} onChange={(v) => onUpdate({ hideChrome: v })} />
          {settings.hideChrome && (
            <div className="space-y-[0.5rem]">
              <div className="bg-green-900/10 border border-green-700/20 rounded-[0.5rem] p-[0.6rem] text-[0.7rem] text-green-400/80">✅ Ativo</div>
              <div>
                <label className="text-[0.75rem] text-gray-400 block mb-[0.3rem]">Tenant ID (ctid)</label>
                <input type="text" value={settings.tenantId} onChange={(e) => onUpdate({ tenantId: e.target.value.trim() })} placeholder="b9041617-e234-..." className="w-full bg-gray-900/50 text-white text-[0.8rem] rounded-[0.5rem] px-[0.8rem] py-[0.6rem] border border-gray-700 focus:border-yellow-500 outline-none placeholder-gray-600 font-mono" />
              </div>
            </div>
          )}
        </div>

        <div className="pt-[0.6rem] border-t border-gray-700/50">
          <Toggle label="🖥️ Modo Kiosk (TV)" checked={settings.kioskMode} onChange={handleKioskChange} />
          <p className="text-[0.7rem] text-gray-500 mt-[0.3rem]">Ativa auto-start, esconde barras, reduz controles e usa pré-carregamento leve.</p>
        </div>
      </div>

      <div className="bg-gray-800/30 rounded-[0.8rem] p-[1rem] border border-gray-700/50">
        <h3 className="text-[0.85rem] font-medium text-gray-300 mb-[0.6rem]">Atalhos de Teclado</h3>
        <div className="grid grid-cols-2 gap-[0.5rem]">
          <Shortcut keys="Espaço" action="Play / Pause" />
          <Shortcut keys="← →" action="Anterior / Próximo" />
          <Shortcut keys="F" action="Tela cheia" />
          <Shortcut keys="R" action="Refresh" />
          <Shortcut keys="D" action="Debug" />
          <Shortcut keys="Esc" action="Sair" />
        </div>
      </div>
    </div>
  );
}

function Range({ label, value, min, max, step, suffix, offWhenZero, help, onChange }: { label: string; value: number; min: number; max: number; step: number; suffix: string; offWhenZero?: boolean; help?: string; onChange: (value: number) => void }) {
  return (
    <div>
      <label className="text-[0.85rem] text-gray-300 block mb-[0.4rem]">{label}</label>
      <div className="flex items-center gap-[0.6rem]">
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseInt(e.target.value))} className="flex-1 accent-yellow-500" />
        <span className="text-[0.9rem] text-yellow-400 font-mono w-[4rem] text-right">{offWhenZero && value === 0 ? 'Off' : `${value}${suffix}`}</span>
      </div>
      {help && <p className="text-[0.65rem] text-gray-500 mt-[0.3rem]">{help}</p>}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between cursor-pointer group">
      <span className="text-[0.85rem] text-gray-400 group-hover:text-gray-300 transition-colors">{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <div className={`relative w-[2.8rem] h-[1.4rem] rounded-full transition-colors shrink-0 ml-[0.6rem] ${checked ? 'bg-yellow-500' : 'bg-gray-700'}`}>
        <div className={`absolute top-[0.15rem] w-[1.1rem] h-[1.1rem] rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-[1.4rem]' : 'translate-x-[0.15rem]'}`} />
      </div>
    </label>
  );
}

function Shortcut({ keys, action }: { keys: string; action: string }) {
  return (
    <div className="flex items-center gap-[0.4rem]">
      <kbd className="px-[0.4rem] py-[0.2rem] bg-gray-700 text-gray-300 rounded text-[0.7rem] font-mono">{keys}</kbd>
      <span className="text-gray-500 text-[0.7rem]">{action}</span>
    </div>
  );
}
