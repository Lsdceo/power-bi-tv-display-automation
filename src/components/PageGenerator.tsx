'use client';



import { useState } from 'react';

import { Plus, Trash2, Info, Zap, Settings2, Bookmark } from 'lucide-react';

import { extractUrlFromEmbed } from '@/lib/urlHelper';



interface BookmarkEntry { url: string; label: string; }

interface PageEntry { pageName: string; label: string; }

interface Props { onAddSlides: (slides: { name: string; url: string }[]) => void; }



export default function PageGenerator({ onAddSlides }: Props) {

  const [mode, setMode] = useState<'bookmarks' | 'quick' | 'manual'>('bookmarks');

  const [generated, setGenerated] = useState(false);

  const [baseUrl, setBaseUrl] = useState('');

  const [reportName, setReportName] = useState('');

  const [pageCount, setPageCount] = useState(3);

  const [pageNames, setPageNames] = useState<string[]>([]);

  const [pages, setPages] = useState<PageEntry[]>([{ pageName: '', label: '' }]);

  const [showBookmarkHelp, setShowBookmarkHelp] = useState(false);

  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([{ url: '', label: '' }, { url: '', label: '' }]);



  const addBookmarkEntry = () => setBookmarks((prev) => [...prev, { url: '', label: '' }]);

  const removeBookmarkEntry = (index: number) => setBookmarks((prev) => prev.filter((_, i) => i !== index));

  const updateBookmark = (index: number, field: keyof BookmarkEntry, value: string) => {

    setBookmarks((prev) => prev.map((b, i) => (i === index ? { ...b, [field]: value } : b)));

  };

  const updatePageName = (index: number, value: string) => {

    setPageNames((prev) => { const next = [...prev]; next[index] = value; return next; });

  };

  const addPageEntry = () => setPages((prev) => [...prev, { pageName: '', label: '' }]);

  const removePageEntry = (index: number) => setPages((prev) => prev.filter((_, i) => i !== index));

  const updatePage = (index: number, field: keyof PageEntry, value: string) => {

    setPages((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));

  };

  const getDefaultPageName = (index: number): string => index === 0 ? 'ReportSection' : `ReportSection${index}`;

  const buildUrl = (cleanBase: string, params: Record<string, string>): string => {

    const sep = cleanBase.includes('?') ? '&' : '?';

    const query = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

    return `${cleanBase}${sep}${query}`;

  };



  const handleBookmarkGenerate = () => {

    const s = bookmarks.filter((b) => b.url.trim()).map((b, i) => ({ name: b.label.trim() || `Tela ${i + 1}`, url: b.url.trim() }));

    if (s.length > 0) { onAddSlides(s); showSuccessAndReset(); }

  };

  const handleQuickGenerate = () => {

    if (!baseUrl.trim()) return;

    const cleanBase = extractUrlFromEmbed(baseUrl.trim()).replace(/[&?]$/, '');

    const baseName = reportName.trim() || 'Relatório';

    const s = Array.from({ length: pageCount }, (_, i) => ({ name: pageNames[i]?.trim() || `${baseName} - Página ${i + 1}`, url: buildUrl(cleanBase, { pageName: getDefaultPageName(i) }) }));

    onAddSlides(s); showSuccessAndReset();

  };

  const handleManualGenerate = () => {

    if (!baseUrl.trim()) return;

    const cleanBase = extractUrlFromEmbed(baseUrl.trim()).replace(/[&?]$/, '');

    const baseName = reportName.trim() || 'Relatório';

    const s = pages.filter((p) => p.pageName.trim()).map((p, i) => ({ name: p.label.trim() || `${baseName} - Página ${i + 1}`, url: buildUrl(cleanBase, { pageName: p.pageName.trim() }) }));

    if (s.length > 0) { onAddSlides(s); showSuccessAndReset(); }

  };

  const showSuccessAndReset = () => {

    setGenerated(true);

    setTimeout(() => { setBaseUrl(''); setReportName(''); setPageCount(3); setPageNames([]); setPages([{ pageName: '', label: '' }]); setBookmarks([{ url: '', label: '' }, { url: '', label: '' }]); setGenerated(false); }, 2000);

  };



  const inputCls = "w-full bg-gray-900/50 text-white text-sm min-[1920px]:text-base rounded-lg min-[1920px]:rounded-xl px-4 py-3 min-[1920px]:py-4 border border-gray-700 focus:border-purple-500 outline-none placeholder-gray-600 transition-colors";

  const btnCls = "w-full py-3.5 min-[1920px]:py-4 min-[3200px]:py-5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:from-gray-700 disabled:to-gray-700 disabled:text-gray-500 text-white rounded-xl text-sm min-[1920px]:text-base min-[3200px]:text-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg shadow-purple-500/10 disabled:shadow-none";



  if (generated) {

    return (

      <div className="bg-green-900/20 rounded-xl min-[1920px]:rounded-2xl p-6 min-[1920px]:p-8 border border-green-700/30 text-center space-y-2">

        <div className="text-4xl min-[1920px]:text-5xl">✅</div>

        <p className="text-green-400 font-medium text-base min-[1920px]:text-lg">Slides gerados com sucesso!</p>

      </div>

    );

  }



  return (

    <div className="bg-gradient-to-br from-purple-900/20 to-indigo-900/20 rounded-xl min-[1920px]:rounded-2xl border border-purple-700/30 overflow-hidden">

      <div className="p-4 min-[1920px]:p-5 border-b border-purple-700/20">

        <h3 className="text-sm min-[1920px]:text-base min-[3200px]:text-xl font-medium text-purple-300 mb-1">📄 Gerador de Slides</h3>

        <p className="text-xs min-[1920px]:text-sm text-gray-500">Adicione telas como slides separados.</p>

      </div>



      <div className="p-4 min-[1920px]:p-5 space-y-4 min-[1920px]:space-y-5">

        {/* Mode tabs */}

        <div className="flex gap-1 bg-gray-800/30 p-1.5 rounded-lg">

          <button onClick={() => setMode('bookmarks')} className={`flex-1 py-2.5 min-[1920px]:py-3 rounded-md text-xs min-[1920px]:text-sm font-medium transition-colors flex items-center justify-center gap-1 ${mode === 'bookmarks' ? 'bg-purple-500/20 text-purple-300' : 'text-gray-500 hover:text-gray-400'}`}><Bookmark size={12} /> Bookmarks ⭐</button>

          <button onClick={() => setMode('quick')} className={`flex-1 py-2.5 min-[1920px]:py-3 rounded-md text-xs min-[1920px]:text-sm font-medium transition-colors flex items-center justify-center gap-1 ${mode === 'quick' ? 'bg-purple-500/20 text-purple-300' : 'text-gray-500 hover:text-gray-400'}`}><Zap size={12} /> Páginas</button>

          <button onClick={() => setMode('manual')} className={`flex-1 py-2.5 min-[1920px]:py-3 rounded-md text-xs min-[1920px]:text-sm font-medium transition-colors flex items-center justify-center gap-1 ${mode === 'manual' ? 'bg-purple-500/20 text-purple-300' : 'text-gray-500 hover:text-gray-400'}`}><Settings2 size={12} /> Manual</button>

        </div>



        {/* BOOKMARKS */}

        {mode === 'bookmarks' && (

          <div className="space-y-3 min-[1920px]:space-y-4">

            <div className="bg-yellow-900/10 border border-yellow-700/20 rounded-lg p-3 min-[1920px]:p-4 text-xs min-[1920px]:text-sm text-gray-400">

              <p className="text-yellow-300 font-medium">⭐ Para relatórios com menu/botões</p>

              <p className="mt-1">Cole a <strong className="text-white">URL completa do navegador</strong> com o bookmark.</p>

            </div>

            <button onClick={() => setShowBookmarkHelp(!showBookmarkHelp)} className="text-xs min-[1920px]:text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1.5 transition-colors px-2 py-1">

              <Info size={12} /> {showBookmarkHelp ? 'Ocultar' : 'Como criar bookmarks?'}

            </button>

            {showBookmarkHelp && (

              <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-4 min-[1920px]:p-5 text-xs min-[1920px]:text-sm text-gray-400 space-y-2">

                <p className="text-blue-300 font-medium">📖 Passo a passo</p>

                <p>1. Abra o relatório → 2. Navegue até a tela → 3. Clique em 🔖 Indicadores → 4. Adicionar → 5. Clique no bookmark → 6. Copie a URL</p>

                <button onClick={() => setShowBookmarkHelp(false)} className="text-gray-500 hover:text-gray-400 px-2 py-1">Fechar</button>

              </div>

            )}

            <div className="space-y-3">

              {bookmarks.map((bm, index) => (

                <div key={index} className="bg-gray-800/30 rounded-lg min-[1920px]:rounded-xl p-4 min-[1920px]:p-5 space-y-2 min-[1920px]:space-y-3 border border-gray-700/30">

                  <div className="flex items-center justify-between">

                    <span className="text-sm min-[1920px]:text-base text-gray-400 font-medium">Tela {index + 1}</span>

                    {bookmarks.length > 1 && <button onClick={() => removeBookmarkEntry(index)} className="p-2 text-gray-600 hover:text-red-400 transition-colors"><Trash2 size={14} /></button>}

                  </div>

                  <input type="text" value={bm.url} onChange={(e) => updateBookmark(index, 'url', e.target.value)} placeholder="Cole a URL completa..." className={`${inputCls} font-mono`} />

                  <input type="text" value={bm.label} onChange={(e) => updateBookmark(index, 'label', e.target.value)} placeholder="Nome (ex: Vendas por Região)" className={inputCls} />

                  {bm.url.trim() && bm.url.includes('bookmarkGuid') && <p className="text-xs min-[1920px]:text-sm text-green-400">✅ Bookmark detectado</p>}

                  {bm.url.trim() && !bm.url.includes('bookmarkGuid') && <p className="text-xs min-[1920px]:text-sm text-orange-400">⚠️ URL sem bookmarkGuid</p>}

                </div>

              ))}

              <button onClick={addBookmarkEntry} className="w-full py-3 min-[1920px]:py-4 border border-dashed border-gray-700 hover:border-purple-500/50 rounded-lg text-sm min-[1920px]:text-base text-gray-500 hover:text-purple-400 flex items-center justify-center gap-2 transition-colors">

                <Plus size={14} /> Adicionar mais uma tela

              </button>

            </div>

            <button onClick={handleBookmarkGenerate} disabled={bookmarks.every((b) => !b.url.trim())} className={btnCls}>

              <Bookmark size={18} /> Gerar {bookmarks.filter((b) => b.url.trim()).length} slide(s)

            </button>

          </div>

        )}



        {/* QUICK */}

        {mode === 'quick' && (

          <div className="space-y-3 min-[1920px]:space-y-4">

            <input type="text" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="URL base do relatório..." className={`${inputCls} font-mono`} />

            <input type="text" value={reportName} onChange={(e) => setReportName(e.target.value)} placeholder="Nome do relatório (opcional)" className={inputCls} />

            <div className="flex items-center gap-3 bg-gray-800/30 p-4 rounded-lg">

              <span className="text-sm min-[1920px]:text-base text-gray-400">Páginas:</span>

              <button onClick={() => setPageCount(Math.max(1, pageCount - 1))} className="w-10 h-10 min-[1920px]:w-12 min-[1920px]:h-12 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 flex items-center justify-center text-xl font-bold transition-colors">−</button>

              <input type="number" value={pageCount} onChange={(e) => setPageCount(Math.max(1, parseInt(e.target.value) || 1))} min={1} className="w-16 min-[1920px]:w-20 bg-gray-900/50 text-white text-center text-xl font-bold rounded-lg px-2 py-2 border border-gray-700 outline-none" />

              <button onClick={() => setPageCount(pageCount + 1)} className="w-10 h-10 min-[1920px]:w-12 min-[1920px]:h-12 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 flex items-center justify-center text-xl font-bold transition-colors">+</button>

            </div>

            <div className="space-y-2">

              {Array.from({ length: pageCount }, (_, i) => (

                <div key={i} className="flex items-center gap-2">

                  <span className="text-xs min-[1920px]:text-sm font-mono text-purple-400/50 w-6 text-right shrink-0">{i + 1}.</span>

                  <input type="text" value={pageNames[i] || ''} onChange={(e) => updatePageName(i, e.target.value)} placeholder={`Página ${i + 1}`} className={`flex-1 ${inputCls}`} />

                </div>

              ))}

            </div>

            <button onClick={handleQuickGenerate} disabled={!baseUrl.trim()} className={btnCls}><Zap size={18} /> Gerar {pageCount} slides</button>

          </div>

        )}



        {/* MANUAL */}

        {mode === 'manual' && (

          <div className="space-y-3 min-[1920px]:space-y-4">

            <input type="text" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="URL base do relatório" className={`${inputCls} font-mono`} />

            <input type="text" value={reportName} onChange={(e) => setReportName(e.target.value)} placeholder="Nome do relatório (opcional)" className={inputCls} />

            {pages.map((page, index) => (

              <div key={index} className="flex gap-2 items-center">

                <span className="text-sm text-gray-600 font-mono w-5 text-right shrink-0">{index + 1}</span>

                <input type="text" value={page.pageName} onChange={(e) => updatePage(index, 'pageName', e.target.value)} placeholder="ReportSection..." className={`w-[45%] ${inputCls} font-mono`} />

                <input type="text" value={page.label} onChange={(e) => updatePage(index, 'label', e.target.value)} placeholder="Nome" className={`flex-1 ${inputCls}`} />

                {pages.length > 1 && <button onClick={() => removePageEntry(index)} className="p-2 text-gray-600 hover:text-red-400 transition-colors shrink-0"><Trash2 size={14} /></button>}

              </div>

            ))}

            <button onClick={addPageEntry} className="w-full py-2.5 border border-dashed border-gray-700 hover:border-purple-500/50 rounded-lg text-sm text-gray-500 hover:text-purple-400 flex items-center justify-center gap-1.5 transition-colors"><Plus size={14} /> Mais uma página</button>

            <button onClick={handleManualGenerate} disabled={!baseUrl.trim() || pages.every((p) => !p.pageName.trim())} className={btnCls}><Plus size={18} /> Gerar {pages.filter((p) => p.pageName.trim()).length} slides</button>

          </div>

        )}

      </div>

    </div>

  );

}
