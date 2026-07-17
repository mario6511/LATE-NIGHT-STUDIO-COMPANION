import React, { useState, useEffect, useRef } from 'react';
import { Eraser, Trash2, Wind, Palette, Sparkles, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { StressPalette, CanvasStroke } from '../types';

const PALETTES: StressPalette[] = [
  {
    id: 'forest',
    name: '새벽 숲길 (Dawn Forest)',
    colors: ['#064e3b', '#047857', '#10b981', '#a7f3d0', '#ecfdf5'],
    description: '이른 아침, 초록빛 가득한 숲속의 신선하고 차분한 무드',
  },
  {
    id: 'sunset',
    name: '여을빛 온기 (Warm Sunset)',
    colors: ['#7c2d12', '#9a3412', '#ea580c', '#f97316', '#ffedd5'],
    description: '복잡한 머리를 데워주는 따뜻한 귤색 저녁노을 무드',
  },
  {
    id: 'midnight',
    name: '별 가득 밤하늘 (Midnight Sky)',
    colors: ['#1e1b4b', '#312e81', '#4338ca', '#818cf8', '#e0e7ff'],
    description: '작은 나를 품어주는 끝없이 넓고 고요한 남색 밤하늘 무드',
  },
  {
    id: 'lavender',
    name: '솜사탕 구름 (Soft Lavender)',
    colors: ['#4c1d95', '#6d28d9', '#a78bfa', '#ddd6fe', '#faf5ff'],
    description: '스트레스로 굳은 몸을 푹신하게 녹여주는 보랏빛 라벤더 무드',
  }
];

export default function StressCanvas() {
  const [selectedPalette, setSelectedPalette] = useState<StressPalette>(PALETTES[0]);
  const [currentColor, setCurrentColor] = useState<string>(PALETTES[0].colors[2]);
  const [brushWidth, setBrushWidth] = useState<number>(10);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [showTooltip, setShowTooltip] = useState<boolean>(true);

  // Breathing state
  const [breathingStep, setBreathingStep] = useState<'inhale' | 'hold' | 'exhale' | 'rest'>('inhale');
  const [breathingText, setBreathingText] = useState<string>('숨을 천천히 들이마십니다 (Inhale)');

  // Refs for canvas drawing & particle dissolution
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<CanvasStroke[]>([]);
  const particlesRef = useRef<any[]>([]);
  const isDissolvingRef = useRef<boolean>(false);
  const animationFrameRef = useRef<number | null>(null);

  // Breathing ring animation loop
  useEffect(() => {
    let timer = 0;
    const interval = setInterval(() => {
      timer = (timer + 1) % 16;
      if (timer < 4) {
        setBreathingStep('inhale');
        setBreathingText('코로 맑은 공기를 깊이 들이마십니다...');
      } else if (timer < 8) {
        setBreathingStep('hold');
        setBreathingText('잠시 숨을 머금고 따뜻한 에너지를 느껴봅니다.');
      } else if (timer < 12) {
        setBreathingStep('exhale');
        setBreathingText('입으로 참았던 스트레스를 전부 뱉어냅니다...');
      } else {
        setBreathingStep('rest');
        setBreathingText('몸 전체의 긴장을 털고 평온함을 유지하세요.');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Sync color with selected palette change
  useEffect(() => {
    setCurrentColor(selectedPalette.colors[2]);
  }, [selectedPalette]);

  // Set up canvas sizing & render loops
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.width = canvas.parentElement?.clientWidth || 500;
    let height = canvas.height = 360;

    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        // Save current drawings
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        if (tempCtx) tempCtx.drawImage(canvas, 0, 0);

        width = canvas.width = entry.contentRect.width;
        height = canvas.height = 360;

        // Restore current drawings
        ctx.drawImage(tempCanvas, 0, 0);
      }
    });

    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    // Main Canvas Render loop (for drawing & dissolution animation)
    const render = () => {
      // Clear canvas background to sleek late-night slate
      ctx.fillStyle = '#161619';
      ctx.fillRect(0, 0, width, height);

      // Draw all accumulated static strokes
      strokesRef.current.forEach((stroke) => {
        if (stroke.points.length < 1) return;
        ctx.beginPath();
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = stroke.opacity;

        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        for (let i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
        }
        ctx.stroke();
      });

      // Render active particle dissolution
      if (particlesRef.current.length > 0) {
        ctx.globalAlpha = 1.0;
        particlesRef.current.forEach((p, idx) => {
          ctx.beginPath();
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 4;
          ctx.shadowColor = p.color;
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();

          // Physics update
          p.x += p.vx;
          p.y += p.vy;
          p.vy -= 0.05; // float upwards (negative gravity)
          p.size *= 0.96; // fade out scale

          // Remove dead particles
          if (p.size < 0.2) {
            particlesRef.current.splice(idx, 1);
          }
        });
        ctx.shadowBlur = 0; // reset
      }

      // If particles finished and dissolving is active, complete dissolution
      if (isDissolvingRef.current && particlesRef.current.length === 0) {
        isDissolvingRef.current = false;
        strokesRef.current = [];
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      resizeObserver.disconnect();
    };
  }, []);

  const getCoordinates = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    // Support mouse or touch gestures
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const handleStartDraw = (e: any) => {
    if (isDissolvingRef.current) return;
    setIsDrawing(true);
    setShowTooltip(false);
    const coords = getCoordinates(e);

    const newStroke: CanvasStroke = {
      points: [coords],
      color: currentColor,
      width: brushWidth,
      opacity: 0.8,
      createdAt: Date.now()
    };
    strokesRef.current.push(newStroke);
  };

  const handleDrawing = (e: any) => {
    if (!isDrawing || isDissolvingRef.current) return;
    const coords = getCoordinates(e);

    const currentStroke = strokesRef.current[strokesRef.current.length - 1];
    if (currentStroke) {
      currentStroke.points.push(coords);
    }
  };

  const handleStopDraw = () => {
    setIsDrawing(false);
  };

  const handleClear = () => {
    strokesRef.current = [];
    particlesRef.current = [];
    isDissolvingRef.current = false;
  };

  // The Magic Dissolution therapy
  const handleDissolve = () => {
    if (strokesRef.current.length === 0 || isDissolvingRef.current) return;
    
    isDissolvingRef.current = true;
    const particles: any[] = [];

    // Create particles from vertices of each stroke
    strokesRef.current.forEach((stroke) => {
      stroke.points.forEach((p, idx) => {
        // Sample every third point to keep processing clean
        if (idx % 3 !== 0) return;

        // Generate 3-5 particles per node
        const numParticles = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < numParticles; i++) {
          particles.push({
            x: p.x,
            y: p.y,
            vx: (Math.random() * 2 - 1) * 1.5,
            vy: (Math.random() * 1.5 - 0.5) * 1.2, // slight left/right/upward draft
            size: Math.random() * (stroke.width / 2) + 2,
            color: stroke.color,
          });
        }
      });
    });

    particlesRef.current = particles;
    // Gradually clear strokes from state while particles drift
    strokesRef.current = strokesRef.current.map(s => ({ ...s, opacity: 0.1 }));
  };

  return (
    <div className="bg-[#111113]/40 border border-[#f2efeb]/10 rounded-xl p-5 flex flex-col h-full" id="canvas-therapy-container">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-[#f2efeb]/10">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#87a9ff] text-base">🍃</span>
            <h2 className="font-sans font-semibold text-[#f2efeb] text-sm">스트레스 리셋 캔버스</h2>
          </div>
          <p className="text-[11px] text-[#f2efeb]/60 font-sans mt-0.5">
            미워하는 크리틱 피드백이나 무거운 부담을 낙서하고, 걱정을 눈송이처럼 지워 날려버리세요.
          </p>
        </div>

        {/* Action controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={handleDissolve}
            disabled={isDissolvingRef.current}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#87a9ff] text-[#111113] hover:bg-[#87a9ff]/90 rounded text-xs font-mono font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Sparkles size={11} />
            <span>DISSOLVE</span>
          </button>

          <button
            onClick={handleClear}
            className="p-1.5 bg-white/[0.02] border border-[#f2efeb]/10 hover:bg-white/[0.05] text-[#f2efeb]/60 hover:text-[#f2efeb] rounded transition-all cursor-pointer"
            title="캔버스 초기화"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Main split grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1">
        
        {/* Left control Panel */}
        <div className="space-y-4 lg:col-span-1 bg-white/[0.01] p-4 border border-[#f2efeb]/10 rounded flex flex-col justify-between">
          <div className="space-y-4">
            {/* Color Palette Selector */}
            <div>
              <span className="text-[9px] font-mono text-[#f2efeb]/40 block uppercase tracking-widest mb-2">Healing Palette</span>
              <div className="space-y-1">
                {PALETTES.map((palette) => {
                  const isSelected = selectedPalette.id === palette.id;
                  return (
                    <button
                      key={palette.id}
                      onClick={() => setSelectedPalette(palette)}
                      className={`w-full p-2 rounded text-left transition-all border cursor-pointer ${
                        isSelected 
                          ? 'bg-white/[0.04] border-[#87a9ff] text-[#f2efeb]' 
                          : 'bg-transparent border-transparent text-[#f2efeb]/60 hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-sans font-medium">{palette.name.split(' (')[0]}</span>
                        <div className="flex gap-0.5">
                          {palette.colors.slice(1, 4).map((col, idx) => (
                            <span key={idx} className="w-2 h-2 rounded-full" style={{ backgroundColor: col }} />
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Individual color brush picks */}
            <div>
              <span className="text-[9px] font-mono text-[#f2efeb]/40 block uppercase tracking-widest mb-2">Brush Color</span>
              <div className="flex items-center justify-between bg-white/[0.02] border border-[#f2efeb]/10 p-1.5 rounded">
                {selectedPalette.colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setCurrentColor(color)}
                    className={`w-5 h-5 rounded-full transition-all relative cursor-pointer ${
                      currentColor === color ? 'ring-1 ring-[#87a9ff] scale-110' : 'hover:scale-105 opacity-85'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            {/* Brush width selection */}
            <div>
              <span className="text-[9px] font-mono text-[#f2efeb]/40 block uppercase tracking-widest mb-1.5">Brush Size</span>
              <div className="flex items-center gap-3 bg-white/[0.02] border border-[#f2efeb]/10 px-2.5 py-1.5 rounded">
                <input
                  type="range"
                  min="3"
                  max="35"
                  value={brushWidth}
                  onChange={(e) => setBrushWidth(Number(e.target.value))}
                  className="flex-1 h-[2px] bg-[#f2efeb]/10 rounded appearance-none cursor-pointer accent-[#87a9ff]"
                />
                <span className="text-[9px] font-mono text-[#f2efeb]/60 w-5 text-right">{brushWidth}px</span>
              </div>
            </div>
          </div>

          {/* Diaphragmatic Breathing Guidance Ring */}
          <div className="border-t border-[#f2efeb]/10 pt-3 flex flex-col items-center text-center">
            <span className="text-[9px] font-mono text-[#f2efeb]/40 uppercase tracking-widest mb-2">Breathing Guide</span>
            
            {/* Pulsating breathing Ring */}
            <div className="w-12 h-12 flex items-center justify-center relative mb-2">
              <span className={`absolute inset-0 rounded-full border border-[#87a9ff]/30 transition-all duration-1000 ${
                breathingStep === 'inhale' ? 'scale-125 bg-[#87a9ff]/5 border-[#87a9ff]/60' :
                breathingStep === 'hold' ? 'scale-125 bg-[#87a9ff]/10 border-[#87a9ff] ring-2 ring-[#87a9ff]/10' :
                breathingStep === 'exhale' ? 'scale-90 bg-transparent border-[#87a9ff]/20' :
                'scale-95 bg-transparent border-[#87a9ff]/30'
              }`} />
              <Wind size={14} className={`text-[#87a9ff] transition-all ${
                breathingStep === 'inhale' ? 'scale-110 rotate-12' :
                breathingStep === 'exhale' ? 'scale-90 -rotate-12' :
                'scale-100 rotate-0'
              }`} />
            </div>

            <p className="text-[9px] font-sans text-[#f2efeb]/70 font-medium leading-relaxed max-w-[130px] h-[30px] overflow-hidden flex items-center justify-center">
              {breathingText}
            </p>
          </div>
        </div>

        {/* Right Canvas Area */}
        <div className="lg:col-span-3 relative bg-[#161619] border border-[#f2efeb]/10 rounded overflow-hidden flex flex-col justify-center select-none" style={{ touchAction: 'none' }}>
          <canvas
            ref={canvasRef}
            onMouseDown={handleStartDraw}
            onMouseMove={handleDrawing}
            onMouseUp={handleStopDraw}
            onMouseLeave={handleStopDraw}
            onTouchStart={handleStartDraw}
            onTouchMove={handleDrawing}
            onTouchEnd={handleStopDraw}
            className="w-full h-[360px] cursor-crosshair block"
          />

          {/* Scribing Guidance Overlay */}
          {showTooltip && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-stone-400 bg-black/10 animate-fade-in">
              <span className="text-xl mb-1.5">🖌️</span>
              <p className="text-[11px] font-sans font-medium text-[#f2efeb]/80">여기에 힘든 고민이나 답답함을 마구 스케치해 보세요.</p>
              <p className="text-[9px] font-sans text-[#f2efeb]/40 mt-0.5">마우스를 누르고 그리시면 색칠 치유가 시작됩니다.</p>
            </div>
          )}

          {/* Indicator label when dissolving */}
          {isDissolvingRef.current && (
            <div className="absolute inset-0 bg-stone-950/20 backdrop-blur-[1px] flex flex-col items-center justify-center pointer-events-none">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-[#111113] border border-[#87a9ff]/30 text-[#f2efeb] py-1.5 px-4 rounded text-[10px] font-mono uppercase tracking-widest shadow-md flex items-center gap-1.5"
              >
                <Sparkles size={11} className="animate-spin text-[#87a9ff]" />
                <span>Dissolving stress into stardust...</span>
              </motion.div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
