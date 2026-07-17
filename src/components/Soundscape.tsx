import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Volume2, Sparkles, Clock, Compass, Moon, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SoundscapeTrack } from '../types';

export default function Soundscape() {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeTrack, setActiveTrack] = useState<string>('rain');
  const [volume, setVolume] = useState<number>(50);
  const [timeLeft, setTimeLeft] = useState<number>(0); // in seconds
  const [timerPreset, setTimerPreset] = useState<number | null>(null); // null means infinite
  const [isTimerActive, setIsTimerActive] = useState<boolean>(false);

  // Web Audio API refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const sourceNodesRef = useRef<{ [key: string]: any }>({});
  const animationFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const tracks: SoundscapeTrack[] = [
    {
      id: 'rain',
      name: '창가의 가을비 (Soothing Rain)',
      description: '창밖에 내리는 부드럽고 차분한 밤비 소리. 복잡한 마음을 씻어내 줍니다.',
      iconName: 'rain',
      category: 'nature',
      isPlaying: false,
      volume: 60,
      color: 'from-blue-950 to-indigo-900',
    },
    {
      id: 'sketch',
      name: '새벽의 서걱이는 연필 (Pencil Sketch)',
      description: '도화지 위를 서걱서걱 굴러가는 연필 스케치 소리. 조용하게 몰입할 때 유용해요.',
      iconName: 'pencil',
      category: 'studio',
      isPlaying: false,
      volume: 40,
      color: 'from-amber-950 to-stone-900',
    },
    {
      id: 'chimes',
      name: '치유의 밤안개 (Cozy Chimes & Synth)',
      description: '몽환적이고 따뜻하게 울려 퍼지는 오르골 chimes와 저음의 앰비언트 사운드 패드.',
      iconName: 'sparkles',
      category: 'lofi',
      isPlaying: false,
      volume: 50,
      color: 'from-violet-950 to-fuchsia-950',
    },
  ];

  // Initialize Audio Context on user gesture
  const initAudio = () => {
    if (audioCtxRef.current) return;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(volume / 100, ctx.currentTime);
      masterGain.connect(ctx.destination);

      audioCtxRef.current = ctx;
      masterGainRef.current = masterGain;
    } catch (e) {
      console.error("Failed to initialize Web Audio API", e);
    }
  };

  // Sound generator helpers
  const startRainGenerator = (ctx: AudioContext, destination: AudioNode) => {
    // Generate Brown Noise for rain
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = output[i];
      output[i] *= 3.5; // Amplify slightly
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    // Filter rain to sound warmer (low pass)
    const biquadFilter = ctx.createBiquadFilter();
    biquadFilter.type = 'lowpass';
    biquadFilter.frequency.setValueAtTime(500, ctx.currentTime);

    // Dynamic rain droplet impulse generator (stochastic crackles)
    const dropletInterval = setInterval(() => {
      if (!isPlaying || activeTrack !== 'rain') return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(100 + Math.random() * 300, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(10, ctx.currentTime + 0.1);
        
        gain.gain.setValueAtTime(0.01 + Math.random() * 0.02, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

        osc.connect(gain);
        gain.connect(destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      } catch (e) {}
    }, 180);

    noiseSource.connect(biquadFilter);
    biquadFilter.connect(destination);
    noiseSource.start();

    return {
      stop: () => {
        clearInterval(dropletInterval);
        try { noiseSource.stop(); } catch (e) {}
      }
    };
  };

  const startSketchGenerator = (ctx: AudioContext, destination: AudioNode) => {
    // Generate Pencil friction (modulated white noise with rhythmic envelope)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const biquadFilter = ctx.createBiquadFilter();
    biquadFilter.type = 'bandpass';
    biquadFilter.frequency.setValueAtTime(1500, ctx.currentTime);
    biquadFilter.Q.setValueAtTime(3, ctx.currentTime);

    const frictionGain = ctx.createGain();
    frictionGain.gain.setValueAtTime(0.01, ctx.currentTime);

    noiseSource.connect(biquadFilter);
    biquadFilter.connect(frictionGain);
    frictionGain.connect(destination);
    noiseSource.start();

    // Sketch rhythmic stroke simulator
    let strokeTimer = 0;
    const strokeInterval = setInterval(() => {
      if (!isPlaying || activeTrack !== 'sketch') return;
      try {
        const now = ctx.currentTime;
        strokeTimer += 1;
        const speed = strokeTimer % 4 === 0 ? 0.8 : 0.4; // alternating short and long sketch strokes
        
        // Modulate gain for stroke feel
        frictionGain.gain.setValueAtTime(0.005, now);
        frictionGain.gain.linearRampToValueAtTime(0.03 + Math.random() * 0.04, now + speed * 0.3);
        frictionGain.gain.exponentialRampToValueAtTime(0.005, now + speed);

        // Slightly sweep filter to sound like pencil direction changes
        biquadFilter.frequency.setValueAtTime(1200 + Math.random() * 600, now);
        biquadFilter.frequency.exponentialRampToValueAtTime(1600 + Math.random() * 400, now + speed);
      } catch (e) {}
    }, 600);

    return {
      stop: () => {
        clearInterval(strokeInterval);
        try { noiseSource.stop(); } catch (e) {}
      }
    };
  };

  const startChimesGenerator = (ctx: AudioContext, destination: AudioNode) => {
    // Generate low warm ambient pad (two detuned oscillators)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const padGain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(73.42, ctx.currentTime); // D2
    
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(110.0, ctx.currentTime); // A2
    osc2.detune.setValueAtTime(15, ctx.currentTime); // Chorus effect

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(180, ctx.currentTime);

    padGain.gain.setValueAtTime(0.2, ctx.currentTime);

    osc1.connect(lowpass);
    osc2.connect(lowpass);
    lowpass.connect(padGain);
    padGain.connect(destination);

    osc1.start();
    osc2.start();

    // Sparkling Chimes generator (stochastic cozy notes in major pentatonic)
    const chord = [293.66, 329.63, 392.00, 440.00, 587.33, 659.25, 783.99]; // D Major Pentatonic (D4, E4, G4, A4, D5, E5, G5)
    
    const chimeInterval = setInterval(() => {
      if (!isPlaying || activeTrack !== 'chimes') return;
      try {
        const now = ctx.currentTime;
        const note = chord[Math.floor(Math.random() * chord.length)];
        
        const chimeOsc = ctx.createOscillator();
        const chimeGain = ctx.createGain();
        const chimeFilter = ctx.createBiquadFilter();

        chimeOsc.type = 'sine';
        chimeOsc.frequency.setValueAtTime(note, now);

        chimeFilter.type = 'lowpass';
        chimeFilter.frequency.setValueAtTime(2500, now);

        chimeGain.gain.setValueAtTime(0, now);
        chimeGain.gain.linearRampToValueAtTime(0.04 + Math.random() * 0.05, now + 0.05);
        chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

        chimeOsc.connect(chimeFilter);
        chimeFilter.connect(chimeGain);
        chimeGain.connect(destination);

        chimeOsc.start(now);
        chimeOsc.stop(now + 3.0);
      } catch (e) {}
    }, 2200);

    return {
      stop: () => {
        clearInterval(chimeInterval);
        try {
          osc1.stop();
          osc2.stop();
        } catch (e) {}
      }
    };
  };

  // Start sound when active
  useEffect(() => {
    if (!isPlaying) {
      // Stop current running sounds
      Object.values(sourceNodesRef.current).forEach((node: any) => {
        if (node && typeof node.stop === 'function') node.stop();
      });
      sourceNodesRef.current = {};
      return;
    }

    initAudio();
    const ctx = audioCtxRef.current;
    const dest = masterGainRef.current;

    if (!ctx || !dest) return;

    // Ensure audio is resumed (Safari issues, background tab issues)
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    // Stop previous sounds
    Object.values(sourceNodesRef.current).forEach((node: any) => {
      if (node && typeof node.stop === 'function') node.stop();
    });
    sourceNodesRef.current = {};

    // Start generator based on track
    if (activeTrack === 'rain') {
      sourceNodesRef.current['rain'] = startRainGenerator(ctx, dest);
    } else if (activeTrack === 'sketch') {
      sourceNodesRef.current['sketch'] = startSketchGenerator(ctx, dest);
    } else if (activeTrack === 'chimes') {
      sourceNodesRef.current['chimes'] = startChimesGenerator(ctx, dest);
    }

    return () => {
      // Clean up sound on component change or unmount
      Object.values(sourceNodesRef.current).forEach((node: any) => {
        if (node && typeof node.stop === 'function') node.stop();
      });
    };
  }, [isPlaying, activeTrack]);

  // Adjust Volume
  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setValueAtTime(volume / 100, audioCtxRef.current.currentTime);
    }
  }, [volume]);

  // Timer logic
  useEffect(() => {
    let interval: any = null;
    if (isTimerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (isTimerActive && timeLeft === 0) {
      setIsPlaying(false);
      setIsTimerActive(false);
      setTimerPreset(null);
    }
    return () => clearInterval(interval);
  }, [isTimerActive, timeLeft]);

  // Visualizer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.width = canvas.parentElement?.clientWidth || 400;
    let height = canvas.height = 100;

    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        width = canvas.width = entry.contentRect.width;
        height = canvas.height = 100;
      }
    });
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    let phase = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // We draw an elegant, fluid sine-wave representation of ambient sound
      ctx.beginPath();
      ctx.lineWidth = 1.5;
      
      // Determine wave color & speed based on track
      let waveColor = 'rgba(99, 102, 241, 0.4)'; // default blueish
      let speed = 0.02;
      let amplitude = isPlaying ? 15 : 2;
      let frequency = 0.015;

      if (activeTrack === 'rain') {
        waveColor = 'rgba(135, 169, 255, 0.6)'; // Accent pastel blue
        speed = 0.04;
        frequency = 0.02;
      } else if (activeTrack === 'sketch') {
        waveColor = 'rgba(242, 239, 235, 0.4)'; // Cream ink color
        speed = 0.08;
        frequency = 0.05;
        amplitude = isPlaying ? (Math.random() > 0.7 ? 18 : 6) : 1; 
      } else if (activeTrack === 'chimes') {
        waveColor = 'rgba(168, 85, 247, 0.5)'; // Soft purple
        speed = 0.015;
        frequency = 0.01;
        amplitude = isPlaying ? 12 : 2;
      }

      ctx.strokeStyle = waveColor;
      
      // Background glow
      ctx.shadowBlur = isPlaying ? 10 : 0;
      ctx.shadowColor = waveColor;

      // Draw primary wave
      for (let x = 0; x < width; x++) {
        const y = height / 2 + Math.sin(x * frequency + phase) * amplitude * Math.sin(x / width * Math.PI);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Draw secondary subtle wave
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = waveColor.replace('0.45', '0.15').replace('0.35', '0.1').replace('0.4', '0.1');
      for (let x = 0; x < width; x++) {
        const y = height / 2 + Math.sin(x * (frequency * 1.5) - phase) * (amplitude * 0.6) * Math.sin(x / width * Math.PI);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      phase += speed;
      animationFrameRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      resizeObserver.disconnect();
    };
  }, [isPlaying, activeTrack]);

  const handleTimerSelect = (minutes: number) => {
    initAudio();
    if (timerPreset === minutes && isTimerActive) {
      // Cancel timer
      setIsTimerActive(false);
      setTimerPreset(null);
      setTimeLeft(0);
    } else {
      setTimerPreset(minutes);
      setTimeLeft(minutes * 60);
      setIsTimerActive(true);
      if (!isPlaying) setIsPlaying(true);
    }
  };

  const togglePlayback = () => {
    initAudio();
    setIsPlaying(!isPlaying);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const selectedTrackData = tracks.find((t) => t.id === activeTrack) || tracks[0];

  return (
    <div className="bg-[#111113]/40 border border-[#f2efeb]/10 rounded-xl p-5 flex flex-col justify-between h-full" id="soundscape-container">
      {/* Upper header */}
      <div>
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#f2efeb]/10">
          <div className="flex items-center gap-2">
            <div className="text-[#87a9ff]">
              <Moon size={16} className={isPlaying ? 'animate-pulse' : ''} />
            </div>
            <div>
              <h2 className="font-mono text-xs text-[#f2efeb] uppercase tracking-widest flex items-center gap-1.5 font-bold">
                Soundscape Radio
              </h2>
            </div>
          </div>
          
          {/* Active timer display */}
          <AnimatePresence>
            {isTimerActive && timeLeft > 0 && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-1.5 px-2 py-0.5 bg-white/[0.03] border border-[#87a9ff]/20 rounded text-[#87a9ff] text-[10px] font-mono"
              >
                <Clock size={10} className="animate-spin" style={{ animationDuration: '6s' }} />
                <span>{formatTime(timeLeft)}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Selected Track description panel */}
        <div className="p-4 bg-white/[0.03] border border-[#87a9ff]/30 rounded mb-4 transition-all duration-300 relative overflow-hidden">
          <span className="text-[9px] uppercase tracking-widest text-[#87a9ff] font-mono block">Current Channel</span>
          <h3 className="font-sans font-semibold text-xs text-[#f2efeb] flex items-center gap-2 mt-1">
            {selectedTrackData.name.split(' (')[0]}
          </h3>
          <p className="text-[11px] text-[#f2efeb]/60 font-sans mt-1 leading-relaxed">
            {selectedTrackData.description}
          </p>
        </div>

        {/* Visualizer Frame */}
        <div className="bg-white/[0.01] border border-[#f2efeb]/5 rounded p-2 mb-4 relative flex items-center justify-center h-[60px] overflow-hidden">
          <canvas ref={canvasRef} className="w-full h-[50px] opacity-80" />
          {!isPlaying && (
            <span className="absolute text-[10px] text-[#f2efeb]/30 font-mono uppercase tracking-widest">WAVEFORM VISUALIZER_OFF</span>
          )}
        </div>

        {/* Focus Timer presets */}
        <div className="mb-5">
          <span className="text-[9px] font-mono text-[#f2efeb]/40 block uppercase tracking-widest mb-2">Timer Presets</span>
          <div className="grid grid-cols-3 gap-2">
            {[15, 25, 50].map((mins) => (
              <button
                key={mins}
                onClick={() => handleTimerSelect(mins)}
                className={`py-1.5 px-1 rounded text-[10px] font-mono transition-all border cursor-pointer ${
                  timerPreset === mins
                    ? 'bg-[#87a9ff] text-[#111113] border-[#87a9ff] font-bold'
                    : 'bg-transparent text-[#f2efeb]/60 border-[#f2efeb]/10 hover:bg-white/[0.02]'
                }`}
              >
                {mins}m {timerPreset === mins && isTimerActive ? 'ON' : ''}
              </button>
            ))}
          </div>
        </div>

        {/* Track selections */}
        <div className="space-y-1.5 mb-5">
          <span className="text-[9px] font-mono text-[#f2efeb]/40 block uppercase tracking-widest mb-2">Channel Library</span>
          <div className="grid grid-cols-1 gap-1.5">
            {tracks.map((track) => {
              const isActive = activeTrack === track.id;
              return (
                <button
                  key={track.id}
                  onClick={() => {
                    initAudio();
                    setActiveTrack(track.id);
                  }}
                  className={`flex items-center justify-between p-2.5 rounded border text-left transition-all text-xs cursor-pointer ${
                    isActive
                      ? 'bg-white/[0.04] border-[#87a9ff] text-[#f2efeb]'
                      : 'bg-transparent border-[#f2efeb]/10 hover:bg-white/[0.02] text-[#f2efeb]/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-sm flex-shrink-0">
                      {track.id === 'rain' && '🌧️'}
                      {track.id === 'sketch' && '✏️'}
                      {track.id === 'chimes' && '🔮'}
                    </span>
                    <div className="truncate">
                      <h4 className="text-[11px] font-medium font-sans truncate">{track.name.split(' (')[0]}</h4>
                    </div>
                  </div>
                  {isActive && isPlaying && (
                    <span className="flex gap-0.5 items-end h-2.5 flex-shrink-0">
                      <span className="w-0.5 bg-[#87a9ff] rounded-full animate-bounce h-2.5" style={{ animationDelay: '0.1s', animationDuration: '0.8s' }}></span>
                      <span className="w-0.5 bg-[#87a9ff] rounded-full animate-bounce h-1.5" style={{ animationDelay: '0.3s', animationDuration: '0.6s' }}></span>
                      <span className="w-0.5 bg-[#87a9ff] rounded-full animate-bounce h-2" style={{ animationDelay: '0.2s', animationDuration: '0.7s' }}></span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Playback Controls & Volume */}
      <div className="pt-3 border-t border-[#f2efeb]/10">
        <div className="flex flex-col gap-3">
          {/* Main Playback trigger */}
          <button
            onClick={togglePlayback}
            className={`w-full py-2 px-4 rounded text-xs font-mono uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2 ${
              isPlaying
                ? 'bg-transparent border border-[#87a9ff] text-[#87a9ff] hover:bg-[#87a9ff]/10 font-bold'
                : 'bg-[#87a9ff] text-[#111113] hover:bg-[#87a9ff]/90 font-bold'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause size={12} fill="currentColor" />
                <span>Pause Radio</span>
              </>
            ) : (
              <>
                <Play size={12} fill="currentColor" />
                <span>Play Radio</span>
              </>
            )}
          </button>

          {/* Volume slider control */}
          <div className="flex items-center gap-2.5 w-full">
            <Volume2 size={12} className="text-[#f2efeb]/40" />
            <input
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="flex-1 h-[2px] bg-[#f2efeb]/10 rounded appearance-none cursor-pointer accent-[#87a9ff]"
            />
            <span className="text-[9px] font-mono text-[#f2efeb]/40 w-5 text-right">{volume}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
