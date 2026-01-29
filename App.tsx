
import React, { useState, useRef } from 'react';
import { 
  CloudArrowUpIcon, 
  TrashIcon, 
  Cog6ToothIcon, 
  PhotoIcon,
  CheckCircleIcon,
  ArrowDownTrayIcon,
  QueueListIcon,
  BoltIcon,
  SparklesIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import { ProcessingState } from './types';
import { getSmartLogoPosition } from './services/geminiService';
import { processProductImage } from './services/imageProcessor';

// Global JSZip declared via script tag in index.html
declare var JSZip: any;

const App: React.FC = () => {
  const [images, setImages] = useState<File[]>([]);
  const [logo, setLogo] = useState<string | null>(null);
  const [watermark, setWatermark] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStates, setProcessStates] = useState<ProcessingState[]>([]);
  const [zipUrl, setZipUrl] = useState<string | null>(null);
  const [currentIdx, setCurrentIdx] = useState<number>(-1);
  
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handleAssetUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'watermark') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        if (type === 'logo') setLogo(base64);
        else setWatermark(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBulkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setImages(prev => [...prev, ...newFiles]);
      setZipUrl(null);
    }
  };

  const clearAll = () => {
    if (zipUrl) URL.revokeObjectURL(zipUrl);
    setImages([]);
    setProcessStates([]);
    setZipUrl(null);
    setCurrentIdx(-1);
  };

  /**
   * Production-Grade Batch Engine
   * Fixes the "Hanging" issue by using a non-blocking sequential loop
   * and yielding the main thread after every image.
   */
  const startProcessing = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);
    setZipUrl(null);
    
    // Initialize state queue
    const initialStates: ProcessingState[] = images.map((f, i) => ({
      id: `${f.name}-${i}`,
      name: f.name,
      status: 'pending',
      progress: 0,
    }));
    setProcessStates(initialStates);

    const zip = new JSZip();

    // SEQUENTIAL STABILITY LOOP
    for (let i = 0; i < images.length; i++) {
      const file = images[i];
      setCurrentIdx(i);

      const updateStatus = (update: Partial<ProcessingState>) => {
        setProcessStates(prev => {
          const newState = [...prev];
          newState[i] = { ...newState[i], ...update };
          return newState;
        });
      };

      try {
        const sourceUrl = URL.createObjectURL(file);
        
        // 1. AI Scene Analysis (Logo Placement Prediction)
        updateStatus({ status: 'analyzing', progress: 10 });
        const sourceBase64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.readAsDataURL(file);
        });
        
        const placement = await getSmartLogoPosition(sourceBase64);
        
        // 2. High-Performance Branding Engine
        updateStatus({ status: 'processing', progress: 50 });
        const { fullRes, thumb } = await processProductImage(sourceUrl, placement, {
          logo: logo || undefined,
          watermark: watermark || undefined,
          watermarkOpacity: 0.15,
          quality: 1.0, // Fixed Ultra HD
        });

        // 3. Compression Buffer (ZIP Storage)
        const base64Content = fullRes.split(',')[1];
        zip.file(`${file.name.split('.')[0]}_HD.jpg`, base64Content, { base64: true });

        // 4. Thread Clean-up
        updateStatus({ status: 'completed', progress: 100, resultUrl: thumb });
        URL.revokeObjectURL(sourceUrl);

        // STABILITY FIX: Forced Yield
        // We wait 30ms to allow browser garbage collection and UI re-painting
        // This prevents the tab from hanging even with 1000+ images.
        await new Promise(r => setTimeout(r, 30));

      } catch (error) {
        console.error(`Error on file ${file.name}:`, error);
        updateStatus({ status: 'error', error: 'Skipped' });
      }
    }

    // FINAL ZIP COMPILATION
    try {
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      setZipUrl(url);
    } catch (err) {
      console.error('ZIP compilation failed:', err);
    }

    setIsProcessing(false);
    setCurrentIdx(-1);
  };

  return (
    <div className="flex h-screen text-white/90 overflow-hidden p-6 gap-6">
      {/* SIDEBAR: Brand Assets & Engine Config */}
      <aside className="w-80 glass flex flex-col z-20 overflow-hidden shrink-0">
        <div className="p-8 border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 glass-card flex items-center justify-center border border-white/20 shadow-xl">
              <BoltIcon className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h1 className="font-black text-xl leading-none tracking-tight text-white">LIQUID HD</h1>
              <p className="text-[9px] font-bold text-teal-300 tracking-[0.2em] mt-1 uppercase opacity-60">Engine v2.2 PRO</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-12">
          {/* Section: Upload Logo/Watermark */}
          <section>
            <h3 className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
              <SparklesIcon className="w-4 h-4" /> Branding Assets
            </h3>
            
            <div className="space-y-4">
              {/* Smart Logo Uploader */}
              <div className="relative glass-card p-5 group transition-all">
                <label className="block text-[9px] font-black text-white/50 mb-3 uppercase tracking-wider">Logo (1:1 / Standard)</label>
                {logo ? (
                  <div className="relative">
                    <img src={logo} className="h-16 w-full object-contain drop-shadow-2xl" alt="Logo" />
                    <button onClick={() => setLogo(null)} className="absolute -top-3 -right-3 bg-red-500/60 hover:bg-red-500 text-white p-1.5 rounded-full backdrop-blur-md transition-all shadow-xl"><TrashIcon className="w-3 h-3"/></button>
                  </div>
                ) : (
                  <div className="text-center py-4 flex flex-col items-center">
                    <PhotoIcon className="w-8 h-8 text-white/10 mb-2 group-hover:text-white/30 transition-colors" />
                    <p className="text-[10px] text-white/20 font-bold uppercase tracking-widest">Select Logo</p>
                    <input type="file" onChange={(e) => handleAssetUpload(e, 'logo')} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" />
                  </div>
                )}
              </div>

              {/* Full-Frame Watermark Uploader */}
              <div className="relative glass-card p-5 group transition-all">
                <label className="block text-[9px] font-black text-white/50 mb-3 uppercase tracking-wider">Top-to-Bottom Overlay</label>
                {watermark ? (
                  <div className="relative">
                    <img src={watermark} className="h-16 w-full object-contain opacity-40 invert grayscale" alt="Watermark" />
                    <button onClick={() => setWatermark(null)} className="absolute -top-3 -right-3 bg-red-500/60 hover:bg-red-500 text-white p-1.5 rounded-full backdrop-blur-md transition-all shadow-xl"><TrashIcon className="w-3 h-3"/></button>
                  </div>
                ) : (
                  <div className="text-center py-4 flex flex-col items-center">
                    <CloudArrowUpIcon className="w-8 h-8 text-white/10 mb-2 group-hover:text-white/30 transition-colors" />
                    <p className="text-[10px] text-white/20 font-bold uppercase tracking-widest">Select Watermark</p>
                    <input type="file" onChange={(e) => handleAssetUpload(e, 'watermark')} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Section: Stability Metrics */}
          <section>
            <h3 className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
              <Cog6ToothIcon className="w-4 h-4" /> Stability Config
            </h3>
            <div className="glass-card p-6 space-y-5">
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-tighter">
                <span className="opacity-40">Precision</span>
                <span className="text-teal-400">Ultra-HD Mode</span>
              </div>
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-tighter">
                <span className="opacity-40">Method</span>
                <span className="text-blue-400 italic">Sequential (Anti-Hang)</span>
              </div>
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-tighter">
                <span className="opacity-40">Memory</span>
                <span className="text-purple-400">Active Purge</span>
              </div>
            </div>
          </section>
        </div>
      </aside>

      {/* MAIN VIEW: Processing Hall */}
      <main className="flex-1 flex flex-col gap-6 overflow-hidden">
        {/* Glass Header */}
        <header className="h-28 glass px-10 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-3xl font-black tracking-tight text-white flex items-center gap-3">
              Production Floor
              {isProcessing && <div className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-ping shadow-[0_0_15px_rgba(59,130,246,0.8)]" />}
            </h2>
            <div className="flex items-center gap-2 mt-2">
              <ShieldCheckIcon className="w-4 h-4 text-blue-400" />
              <p className="text-[10px] font-bold text-white/30 uppercase tracking-[0.3em]">Processing Queue: {images.length} HD Assets</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            {images.length > 0 && !isProcessing && (
              <button onClick={clearAll} className="text-[10px] font-black text-white/40 uppercase tracking-widest hover:text-white transition-colors">
                Reset Gallery
              </button>
            )}
            
            <button 
              onClick={startProcessing}
              disabled={isProcessing || images.length === 0}
              className={`btn-liquid px-12 py-5 rounded-[22px] text-[11px] font-black uppercase tracking-[0.2em] flex items-center gap-4 border border-white/20 transition-all ${
                isProcessing || images.length === 0 
                ? 'opacity-30 grayscale cursor-not-allowed' 
                : 'bg-white/10 text-white shadow-[0_0_50px_rgba(255,255,255,0.05)] active:scale-95'
              }`}
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  Processing {currentIdx + 1} / {images.length}
                </>
              ) : (
                <>
                  <BoltIcon className="w-5 h-5 text-blue-400" />
                  Process & Export HD
                </>
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Gallery Area */}
        <div className="flex-1 overflow-y-auto pr-2 custom-scroll">
          {images.length === 0 ? (
            <div className="h-full glass flex flex-col items-center justify-center text-center p-20">
              <div className="w-32 h-32 glass-card flex items-center justify-center mb-10 border border-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
                <QueueListIcon className="w-14 h-14 text-white/10" />
              </div>
              <h3 className="text-4xl font-black mb-6 tracking-tighter text-white/90">Batch Queue Ready</h3>
              <p className="text-white/30 font-medium max-w-sm mb-12 leading-relaxed uppercase text-[10px] tracking-[0.4em]">
                Sequential branding engine optimized for stability. Upload up to 1000+ files for high-fidelity processing.
              </p>
              <button 
                onClick={() => galleryInputRef.current?.click()}
                className="btn-liquid bg-white/95 text-black px-16 py-6 rounded-[24px] font-black text-xs uppercase tracking-widest transition-all shadow-2xl active:scale-95"
              >
                Upload Bulk Images
              </button>
            </div>
          ) : (
            <div className="space-y-6 pb-24">
              {/* Batch Success Banner */}
              {zipUrl && (
                <div className="glass p-12 flex items-center justify-between border-blue-500/30 bg-blue-500/5 mb-8 animate-in slide-in-from-top-12 duration-1000">
                  <div className="flex items-center gap-10">
                    <div className="bg-white/95 p-6 rounded-[28px] shadow-[0_20px_60px_rgba(255,255,255,0.1)]">
                      <ArrowDownTrayIcon className="w-14 h-14 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="text-4xl font-black tracking-tight italic text-white">BATCH READY</h4>
                      <p className="text-blue-300 text-[11px] font-black uppercase tracking-[0.4em] mt-2 opacity-80">
                        {processStates.filter(s => s.status === 'completed').length} HD Assets Compiled into Single ZIP
                      </p>
                    </div>
                  </div>
                  <a 
                    href={zipUrl} 
                    download="LIQUID_PRODUCTION_BATCH.zip"
                    className="btn-liquid bg-blue-500/80 text-white px-16 py-8 rounded-[24px] font-black text-xs uppercase tracking-widest shadow-[0_25px_60px_rgba(59,130,246,0.3)] hover:bg-blue-600 transition-all active:scale-95"
                  >
                    Download One-Click ZIP
                  </a>
                </div>
              )}

              {/* Progress Monitor HUD */}
              {isProcessing && (
                <div className="glass p-12 mb-8 overflow-hidden relative border-white/5 shadow-2xl">
                  <div className="flex justify-between items-center mb-10">
                    <div className="flex items-center gap-4">
                      <div className="w-4 h-4 bg-blue-400 rounded-full animate-pulse shadow-[0_0_15px_rgba(96,165,250,0.8)]" />
                      <h4 className="font-black text-[11px] uppercase tracking-[0.5em] text-white/50">Processing Engine Active</h4>
                    </div>
                    <span className="text-2xl font-black text-blue-400 italic tabular-nums">{Math.round(((currentIdx + 1) / images.length) * 100)}%</span>
                  </div>
                  <div className="h-8 bg-white/5 rounded-full overflow-hidden border border-white/10 p-2 shadow-inner">
                    <div 
                      className="h-full bg-gradient-to-r from-blue-600 via-purple-600 to-teal-500 rounded-full transition-all duration-700 ease-out shadow-[0_0_30px_rgba(59,130,246,0.6)]"
                      style={{ width: `${((currentIdx + 1) / images.length) * 100}%` }}
                    />
                  </div>
                  <div className="mt-10 grid grid-cols-3 text-[10px] font-black text-white/20 uppercase tracking-[0.4em] text-center">
                    <span className="border-r border-white/5">Anti-Hang Loop</span>
                    <span className="border-r border-white/5">Smart AI Vision</span>
                    <span>Lossless HD Savestates</span>
                  </div>
                </div>
              )}

              {/* Queue List Display */}
              <div className="grid grid-cols-1 gap-4">
                {images.map((file, idx) => {
                  const state = processStates[idx];
                  const isActive = currentIdx === idx;
                  
                  return (
                    <div key={`${file.name}-${idx}`} className={`glass-card p-6 flex items-center gap-8 transition-all duration-700 ${isActive ? 'bg-white/15 border-white/40 scale-[1.01] shadow-[0_30px_70px_rgba(0,0,0,0.5)]' : 'opacity-80'}`}>
                      {/* Thumbnail Container */}
                      <div className="w-28 h-28 glass rounded-[24px] flex-shrink-0 flex items-center justify-center overflow-hidden border-white/10 relative shadow-inner">
                        {state?.resultUrl ? (
                          <img src={state.resultUrl} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" />
                        ) : isActive ? (
                          <div className="absolute inset-0 bg-white/5 flex items-center justify-center">
                            <div className="w-10 h-10 border-4 border-white/10 border-t-blue-400 rounded-full animate-spin" />
                          </div>
                        ) : (
                          <PhotoIcon className="w-12 h-12 text-white/5" />
                        )}
                        {state?.status === 'completed' && (
                          <div className="absolute inset-0 bg-teal-500/10 backdrop-blur-[2px] flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                            <CheckCircleIcon className="w-12 h-12 text-teal-400" />
                          </div>
                        )}
                      </div>

                      {/* Details Area */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-6 mb-4">
                          <p className={`text-xl font-black truncate uppercase tracking-tight ${isActive ? 'text-blue-300' : 'text-white/60'}`}>{file.name}</p>
                          <span className="px-3 py-1 glass-card text-white/30 text-[10px] font-black tracking-widest border border-white/10">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                        </div>
                        {state && state.status !== 'pending' && (
                          <div className="w-full flex items-center gap-10">
                            <div className="flex-1 h-2.5 bg-white/5 rounded-full overflow-hidden border border-white/5">
                              <div className={`h-full transition-all duration-700 ${state.status === 'error' ? 'bg-red-500' : 'bg-gradient-to-r from-blue-500 to-teal-400'}`} style={{ width: `${state.progress}%` }} />
                            </div>
                            <span className="text-[11px] font-black text-white/30 w-32 text-right uppercase tracking-[0.3em] italic">{state.status}</span>
                          </div>
                        )}
                      </div>

                      {/* Status Action Indicator */}
                      <div className="w-32 flex justify-end shrink-0">
                        {state?.status === 'completed' ? (
                          <div className="px-6 py-2.5 glass border-teal-500/30 bg-teal-500/5">
                            <span className="text-[10px] font-black text-teal-400 uppercase tracking-widest">PROCESSED</span>
                          </div>
                        ) : state?.status === 'error' ? (
                          <span className="text-[10px] font-black text-red-400 uppercase italic">SKIP ERROR</span>
                        ) : isActive ? (
                          <div className="px-6 py-2.5 glass border-blue-500/30 animate-pulse">
                            <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.4em] italic">ACTIVE</span>
                          </div>
                        ) : (
                          <span className="text-[10px] font-black text-white/10 uppercase tracking-widest">QUEUED</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Hidden Upload Controller */}
      <input 
        ref={galleryInputRef}
        type="file" 
        multiple 
        onChange={handleBulkUpload}
        className="hidden" 
        accept="image/*"
      />
    </div>
  );
};

export default App;
