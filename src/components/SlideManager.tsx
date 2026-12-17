'use client';



import { useState, useMemo } from 'react';

import {

  Plus, Trash2, GripVertical, Eye, EyeOff, Edit3, Copy,

  ChevronUp, ChevronDown, ExternalLink, Clock, AlertTriangle,

  CheckCircle, Wrench, Info, Layers,

} from 'lucide-react';

import { Slide } from '@/lib/types';

import { analyzeUrl, extractUrlFromEmbed, UrlAnalysis } from '@/lib/urlHelper';

import PageGenerator from './PageGenerator';



interface Props {

  slides: Slide[];

  onAdd: (name: string, url: string) => void;

  onRemove: (id: string) => void;

  onUpdate: (id: string, updates: Partial<Slide>) => void;

  onMove: (from: number, to: number) => void;

  onDuplicate: (id: string) => void;

  onClear: () => void;

}



export default function SlideManager({ slides, onAdd, onRemove, onUpdate, onMove, onDuplicate, onClear }: Props) {

  const [newName, setNewName] = useState('');

  const [newUrl, setNewUrl] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);

  const [editName, setEditName] = useState('');

  const [editUrl, setEditUrl] = useState('');

  const [editDuration, setEditDuration] = useState(0);

  const [bulkText, setBulkText] = useState('');

  const [showUrlGuide, setShowUrlGuide] = useState(false);

  const [addMode, setAddMode] = useState<'single' | 'bulk' | 'pages'>('single');



  const urlAnalysis: UrlAnalysis | null = useMemo(() => {

    if (!newUrl.trim()) return null;

    return analyzeUrl(newUrl.trim());

  }, [newUrl]);



  const handleAdd = () => {

    if (!newUrl.trim()) return;

    const cleanUrl = extractUrlFromEmbed(newUrl);

    const name = newName.trim() || `Slide ${slides.length + 1}`;

    onAdd(name, cleanUrl);

    setNewName('');

    setNewUrl('');

  };



  const handleUseFixedUrl = () => {

    if (urlAnalysis?.fixedUrl) {

      setNewUrl(urlAnalysis.fixedUrl);

    }

  };



  const handleBulkAdd = () => {

    const lines = bulkText.split('\n').filter((l) => l.trim());

    lines.forEach((line, i) => {

      const parts = line.split('|').map((p) => p.trim());

      const rawUrl = parts[0];

      const url = extractUrlFromEmbed(rawUrl);

      const name = parts[1] || `Slide ${slides.length + i + 1}`;

      if (url) onAdd(name, url);

    });

    setBulkText('');

    setAddMode('single');

  };



  const startEdit = (slide: Slide) => {

    setEditingId(slide.id);

    setEditName(slide.name);

    setEditUrl(slide.url);

    setEditDuration(slide.duration);

  };



  const saveEdit = () => {

    if (editingId) {

      onUpdate(editingId, { name: editName, url: editUrl, duration: editDuration });

      setEditingId(null);

    }

  };



  const handleClearSlides = () => {

    if (slides.length === 0) return;

    if (confirm('Remover todos os slides? Essa ação não pode ser desfeita.')) {

      onClear();

    }

  };



  const iconSm = 16;



  return (

    <div className="space-y-4 min-[1920px]:space-y-6">

      <div className="flex items-center justify-between">

        <h2 className="text-lg min-[1920px]:text-2xl min-[3200px]:text-3xl font-semibold text-white flex items-center gap-2 min-[1920px]:gap-3">

          <div className="w-3 h-3 min-[1920px]:w-4 min-[1920px]:h-4 rounded-full bg-yellow-400" />

          Slides ({slides.length})

        </h2>

        <div className="flex items-center gap-2">

          {slides.length > 0 && (

            <button onClick={handleClearSlides} className="text-sm min-[1920px]:text-base text-red-400 hover:text-red-300 flex items-center gap-1.5 transition-colors px-3 py-2 min-[1920px]:px-4 min-[1920px]:py-3 rounded-lg hover:bg-red-500/10">

              <Trash2 size={14} /> Limpar

            </button>

          )}

          <button onClick={() => setShowUrlGuide(!showUrlGuide)} className="text-sm min-[1920px]:text-base text-blue-400 hover:text-blue-300 flex items-center gap-1.5 transition-colors px-3 py-2 min-[1920px]:px-4 min-[1920px]:py-3 rounded-lg">

            <Info size={14} className="min-[1920px]:hidden" />

            <Info size={18} className="hidden min-[1920px]:block" />

            Ajuda

          </button>

        </div>

      </div>



      {showUrlGuide && (

        <div className="bg-blue-900/20 border border-blue-700/30 rounded-xl min-[1920px]:rounded-2xl p-5 min-[1920px]:p-6 space-y-3">

          <h3 className="text-sm min-[1920px]:text-base min-[3200px]:text-xl font-medium text-blue-300">📊 Como obter a URL</h3>

          <div className="space-y-3 text-sm min-[1920px]:text-base">

            <div className="bg-green-900/20 border border-green-700/30 rounded-lg min-[1920px]:rounded-xl p-4">

              <p className="text-green-400 font-medium mb-1">✅ &quot;Publicar na Web&quot;</p>

              <p className="text-gray-400">No Power BI → Arquivo → Inserir relatório → Publicar na Web</p>

            </div>

            <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg min-[1920px]:rounded-xl p-4">

              <p className="text-blue-400 font-medium mb-1">🔒 Privada: Embed URL + Login</p>

              <p className="text-gray-400">No Power BI → Arquivo → Inserir relatório → Site ou portal</p>

            </div>

          </div>

          <button onClick={() => setShowUrlGuide(false)} className="text-sm min-[1920px]:text-base text-gray-500 hover:text-gray-400 transition-colors px-3 py-2">Fechar</button>

        </div>

      )}



      {/* Add Mode Tabs */}

      <div className="flex gap-1 bg-gray-800/30 p-1.5 min-[1920px]:p-2 rounded-xl">

        <button onClick={() => setAddMode('single')} className={`flex-1 py-2.5 min-[1920px]:py-3.5 min-[3200px]:py-4 rounded-lg text-sm min-[1920px]:text-base min-[3200px]:text-xl font-medium transition-colors flex items-center justify-center gap-1.5 ${addMode === 'single' ? 'bg-gray-700 text-yellow-400' : 'text-gray-500 hover:text-gray-400'}`}>

          <Plus size={iconSm} /> Individual

        </button>

        <button onClick={() => setAddMode('pages')} className={`flex-1 py-2.5 min-[1920px]:py-3.5 min-[3200px]:py-4 rounded-lg text-sm min-[1920px]:text-base min-[3200px]:text-xl font-medium transition-colors flex items-center justify-center gap-1.5 ${addMode === 'pages' ? 'bg-gray-700 text-purple-400' : 'text-gray-500 hover:text-gray-400'}`}>

          <Layers size={iconSm} /> Páginas

        </button>

        <button onClick={() => setAddMode('bulk')} className={`flex-1 py-2.5 min-[1920px]:py-3.5 min-[3200px]:py-4 rounded-lg text-sm min-[1920px]:text-base min-[3200px]:text-xl font-medium transition-colors flex items-center justify-center gap-1.5 ${addMode === 'bulk' ? 'bg-gray-700 text-yellow-400' : 'text-gray-500 hover:text-gray-400'}`}>

          <Plus size={iconSm} /> Em lote

        </button>

      </div>



      {/* Individual */}

      {addMode === 'single' && (

        <div className="bg-gray-800/50 rounded-xl min-[1920px]:rounded-2xl p-5 min-[1920px]:p-6 space-y-3 min-[1920px]:space-y-4 border border-gray-700/50">

          <input type="text" placeholder="Nome do slide (opcional)" value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full bg-gray-900/50 text-white text-sm min-[1920px]:text-base min-[3200px]:text-xl rounded-lg min-[1920px]:rounded-xl px-4 py-3 min-[1920px]:py-4 border border-gray-700 focus:border-yellow-500 outline-none placeholder-gray-500 transition-colors" />

          <div className="flex gap-3">

            <input type="text" placeholder="Cole URL do Power BI..." value={newUrl} onChange={(e) => setNewUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAdd()} className={`flex-1 bg-gray-900/50 text-white text-sm min-[1920px]:text-base rounded-lg min-[1920px]:rounded-xl px-4 py-3 min-[1920px]:py-4 border outline-none placeholder-gray-500 transition-colors ${urlAnalysis ? urlAnalysis.isEmbeddable ? 'border-green-600' : 'border-orange-600' : 'border-gray-700'}`} />

            <button onClick={handleAdd} disabled={!newUrl.trim()} className="px-5 py-3 min-[1920px]:px-7 min-[1920px]:py-4 bg-yellow-500 hover:bg-yellow-400 disabled:bg-gray-700 disabled:text-gray-500 text-gray-900 rounded-lg min-[1920px]:rounded-xl text-sm min-[1920px]:text-base min-[3200px]:text-xl font-medium flex items-center gap-2 transition-colors shrink-0">

              <Plus size={18} /> Adicionar

            </button>

          </div>

          {urlAnalysis && (

            <div className={`flex items-start gap-3 p-4 rounded-lg text-sm min-[1920px]:text-base ${urlAnalysis.isEmbeddable ? 'bg-green-900/20 border border-green-700/30' : 'bg-orange-900/20 border border-orange-700/30'}`}>

              {urlAnalysis.isEmbeddable ? <CheckCircle size={18} className="text-green-400 mt-0.5 shrink-0" /> : <AlertTriangle size={18} className="text-orange-400 mt-0.5 shrink-0" />}

              <div className="flex-1">

                <p className={urlAnalysis.isEmbeddable ? 'text-green-300' : 'text-orange-300'}>{urlAnalysis.suggestion.split('\\n')[0]}</p>

                {urlAnalysis.fixedUrl && (

                  <button onClick={handleUseFixedUrl} className="mt-2 flex items-center gap-1.5 text-yellow-400 hover:text-yellow-300 font-medium transition-colors">

                    <Wrench size={14} /> Converter para URL de embed

                  </button>

                )}

              </div>

            </div>

          )}

        </div>

      )}



      {/* Pages */}

      {addMode === 'pages' && (

        <PageGenerator onAddSlides={(newSlides) => { newSlides.forEach((s) => onAdd(s.name, s.url)); }} />

      )}



      {/* Bulk */}

      {addMode === 'bulk' && (

        <div className="bg-gray-800/50 rounded-xl min-[1920px]:rounded-2xl p-5 min-[1920px]:p-6 space-y-3 min-[1920px]:space-y-4 border border-gray-700/50">

          <p className="text-sm min-[1920px]:text-base text-gray-400">Cole uma URL por linha. Use <code className="text-yellow-400">URL | Nome</code>.</p>

          <textarea value={bulkText} onChange={(e) => setBulkText(e.target.value)} rows={5} placeholder={"https://app.powerbi.com/view?r=xxx | Dashboard Vendas"} className="w-full bg-gray-900/50 text-white text-sm min-[1920px]:text-base rounded-lg min-[1920px]:rounded-xl px-4 py-3 min-[1920px]:py-4 border border-gray-700 focus:border-yellow-500 outline-none placeholder-gray-500 resize-none font-mono transition-colors" />

          <button onClick={handleBulkAdd} disabled={!bulkText.trim()} className="px-5 py-3 min-[1920px]:px-7 min-[1920px]:py-4 bg-yellow-500 hover:bg-yellow-400 disabled:bg-gray-700 disabled:text-gray-500 text-gray-900 rounded-lg text-sm min-[1920px]:text-base font-medium flex items-center gap-2 transition-colors">

            <Plus size={18} /> Adicionar Todos

          </button>

        </div>

      )}



      {/* Slide List */}

      <div className="space-y-2 min-[1920px]:space-y-3 max-h-[calc(100vh-520px)] overflow-y-auto pr-1 custom-scrollbar">

        {slides.length === 0 && (

          <div className="text-center py-12 min-[1920px]:py-16 text-gray-500">

            <div className="text-5xl min-[1920px]:text-6xl mb-4">📊</div>

            <p className="text-base min-[1920px]:text-lg">Nenhum slide adicionado.</p>

            <p className="text-sm min-[1920px]:text-base mt-2">Adicione URLs do Power BI acima.</p>

          </div>

        )}

        {slides.map((slide, index) => {

          const status = analyzeUrl(slide.url);

          return (

            <div key={slide.id} className={`group bg-gray-800/30 hover:bg-gray-800/60 rounded-xl min-[1920px]:rounded-2xl border transition-all ${slide.enabled ? 'border-gray-700/50' : 'border-gray-700/30 opacity-50'}`}>

              {editingId === slide.id ? (

                <div className="p-4 min-[1920px]:p-5 space-y-3 min-[1920px]:space-y-4">

                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-gray-900/50 text-white text-sm min-[1920px]:text-base rounded-lg min-[1920px]:rounded-xl px-4 py-3 min-[1920px]:py-4 border border-gray-600 focus:border-yellow-500 outline-none" placeholder="Nome" />

                  <input type="text" value={editUrl} onChange={(e) => setEditUrl(e.target.value)} className="w-full bg-gray-900/50 text-white text-sm min-[1920px]:text-base rounded-lg min-[1920px]:rounded-xl px-4 py-3 min-[1920px]:py-4 border border-gray-600 focus:border-yellow-500 outline-none font-mono" placeholder="URL" />

                  <div className="flex items-center gap-3">

                    <Clock size={16} className="text-gray-400" />

                    <input type="number" value={editDuration} onChange={(e) => setEditDuration(parseInt(e.target.value) || 0)} className="w-24 bg-gray-900/50 text-white text-sm min-[1920px]:text-base rounded-lg px-3 py-3 border border-gray-600 focus:border-yellow-500 outline-none" min={0} />

                    <span className="text-sm min-[1920px]:text-base text-gray-400">seg (0 = global)</span>

                  </div>

                  <div className="flex gap-3">

                    <button onClick={saveEdit} className="px-5 py-2.5 min-[1920px]:py-3 bg-yellow-500 text-gray-900 rounded-lg text-sm min-[1920px]:text-base font-medium hover:bg-yellow-400 transition-colors">Salvar</button>

                    <button onClick={() => setEditingId(null)} className="px-5 py-2.5 min-[1920px]:py-3 bg-gray-700 text-gray-300 rounded-lg text-sm min-[1920px]:text-base hover:bg-gray-600 transition-colors">Cancelar</button>

                  </div>

                </div>

              ) : (

                <div className="flex items-center gap-3 p-4 min-[1920px]:p-5">

                  <div className="text-gray-600 cursor-grab"><GripVertical size={18} /></div>

                  <div className="flex-1 min-w-0">

                    <div className="flex items-center gap-2">

                      <span className="text-xs min-[1920px]:text-sm font-mono text-gray-500 bg-gray-800 px-2 py-0.5 rounded">{index + 1}</span>

                      {!status.isEmbeddable && <AlertTriangle size={14} className="text-orange-400 shrink-0" />}

                      <span className="text-sm min-[1920px]:text-base min-[3200px]:text-xl font-medium text-white truncate">{slide.name}</span>

                      {slide.duration > 0 && <span className="text-xs min-[1920px]:text-sm text-yellow-400/70 bg-yellow-400/10 px-2 py-0.5 rounded-full">{slide.duration}s</span>}

                    </div>

                    <p className="text-xs min-[1920px]:text-sm text-gray-500 truncate mt-1 font-mono">{slide.url}</p>

                  </div>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">

                    <button onClick={() => onMove(index, Math.max(0, index - 1))} disabled={index === 0} className="p-2 min-[1920px]:p-3 text-gray-400 hover:text-white disabled:text-gray-700 rounded-lg hover:bg-gray-700/50 transition-colors"><ChevronUp size={16} /></button>

                    <button onClick={() => onMove(index, Math.min(slides.length - 1, index + 1))} disabled={index === slides.length - 1} className="p-2 min-[1920px]:p-3 text-gray-400 hover:text-white disabled:text-gray-700 rounded-lg hover:bg-gray-700/50 transition-colors"><ChevronDown size={16} /></button>

                    <button onClick={() => onUpdate(slide.id, { enabled: !slide.enabled })} className="p-2 min-[1920px]:p-3 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700/50 transition-colors">{slide.enabled ? <Eye size={16} /> : <EyeOff size={16} />}</button>

                    <button onClick={() => startEdit(slide)} className="p-2 min-[1920px]:p-3 text-gray-400 hover:text-yellow-400 rounded-lg hover:bg-gray-700/50 transition-colors"><Edit3 size={16} /></button>

                    <button onClick={() => onDuplicate(slide.id)} className="p-2 min-[1920px]:p-3 text-gray-400 hover:text-blue-400 rounded-lg hover:bg-gray-700/50 transition-colors"><Copy size={16} /></button>

                    <a href={slide.url} target="_blank" rel="noopener noreferrer" className="p-2 min-[1920px]:p-3 text-gray-400 hover:text-green-400 rounded-lg hover:bg-gray-700/50 transition-colors"><ExternalLink size={16} /></a>

                    <button onClick={() => onRemove(slide.id)} className="p-2 min-[1920px]:p-3 text-gray-400 hover:text-red-400 rounded-lg hover:bg-gray-700/50 transition-colors"><Trash2 size={16} /></button>

                  </div>

                </div>

              )}

            </div>

          );

        })}

      </div>

    </div>

  );

}
