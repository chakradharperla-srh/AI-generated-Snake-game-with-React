/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Trophy, Music, Zap } from 'lucide-react';

// --- Types ---
interface Track {
  id: string;
  title: string;
  artist: string;
  url: string;
  color: string;
}

interface Point {
  x: number;
  y: number;
}

// --- Constants ---
const TRACKS: Track[] = [
  {
    id: '1',
    title: 'Cyber Drift',
    artist: 'AI Synth-01',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    color: '#00f2ff', // Cyan
  },
  {
    id: '2',
    title: 'Neon Nights',
    artist: 'AI Synth-02',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    color: '#ff00ff', // Magenta
  },
  {
    id: '3',
    title: 'Synthetic Waves',
    artist: 'AI Synth-03',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    color: '#bc13fe', // Purple
  },
];

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const BASE_SPEED = 150;

export default function App() {
  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrack = TRACKS[currentTrackIndex];

  // --- Game State ---
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('neon-pulse-highscore');
      return saved ? parseInt(saved, 10) : 0;
    }
    return 0;
  });

  useEffect(() => {
    localStorage.setItem('neon-pulse-highscore', highScore.toString());
  }, [highScore]);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // --- Music Controls ---
  const togglePlay = () => setIsPlaying(!isPlaying);
  const nextTrack = () => setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  // --- Game Logic ---
  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      if (!currentSnake.some(seg => seg.x === newFood.x && seg.y === newFood.y)) break;
    }
    setFood(newFood);
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    generateFood(INITIAL_SNAKE);
  };

  const moveSnake = useCallback(() => {
    if (gameOver || !gameStarted) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = {
        x: (head.x + direction.x + GRID_SIZE) % GRID_SIZE,
        y: (head.y + direction.y + GRID_SIZE) % GRID_SIZE,
      };

      // Check collision with self
      if (prevSnake.some(seg => seg.x === newHead.x && seg.y === newHead.y)) {
        setGameOver(true);
        if (score > highScore) setHighScore(score);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        generateFood(newSnake);
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, gameOver, gameStarted, score, highScore, generateFood]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameStarted && e.key === 'Enter') {
        resetGame();
        return;
      }
      switch (e.key) {
        case 'ArrowUp': if (direction.y !== 1) setDirection({ x: 0, y: -1 }); break;
        case 'ArrowDown': if (direction.y !== -1) setDirection({ x: 0, y: 1 }); break;
        case 'ArrowLeft': if (direction.x !== 1) setDirection({ x: -1, y: 0 }); break;
        case 'ArrowRight': if (direction.x !== -1) setDirection({ x: 1, y: 0 }); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, gameStarted]);

  useEffect(() => {
    const interval = setInterval(moveSnake, Math.max(80, BASE_SPEED - Math.floor(score / 50) * 5));
    return () => clearInterval(interval);
  }, [moveSnake, score]);

  // Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width / GRID_SIZE;

    // Clear
    ctx.fillStyle = '#0a0a0c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid (Subtle)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * size, 0);
        ctx.lineTo(i * size, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * size);
        ctx.lineTo(canvas.width, i * size);
        ctx.stroke();
    }

    // Food
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff00ff';
    ctx.fillStyle = '#ff00ff';
    ctx.beginPath();
    ctx.rect(food.x * size + 2, food.y * size + 2, size - 4, size - 4);
    ctx.fill();

    // Snake
    snake.forEach((seg, i) => {
      ctx.shadowBlur = i === 0 ? 15 : 5;
      ctx.shadowColor = i === 0 ? '#00ffff' : '#ff00ff';
      ctx.fillStyle = i === 0 ? '#00ffff' : '#ff00ff';
      
      const padding = 1;
      ctx.fillRect(
        seg.x * size + padding,
        seg.y * size + padding,
        size - padding * 2,
        size - padding * 2
      );

      // Distorted scanline on snake
      if (Math.random() > 0.95) {
        ctx.fillStyle = 'white';
        ctx.fillRect(seg.x * size, seg.y * size + size / 2, size, 1);
      }
    });

    ctx.shadowBlur = 0;
  }, [snake, food]);

  return (
    <div className="h-screen flex flex-col bg-black text-[#00ffff] font-mono overflow-hidden relative selection:bg-[#ff00ff] selection:text-black">
      {/* CRT OVERLAY */}
      <div className="absolute inset-0 crt-overlay pointer-events-none z-50 opacity-40"></div>
      
      {/* Header */}
      <header className="h-[50px] flex-shrink-0 border-b border-[#00ffff]/30 bg-black flex items-center justify-between px-6 relative z-40">
        <div className="flex items-center gap-4">
          <Zap className="w-5 h-5 text-[#ff00ff]" />
          <div 
            className="glitch-text text-2xl font-black italic tracking-[4px] uppercase"
            data-text="NEURAL_SLITHER_v1.0.4"
          >
            NEURAL_SLITHER_v1.0.4
          </div>
        </div>
        <div className="text-[10px] text-[#ff00ff] animate-pulse font-bold tracking-[2px]">
          [SYSTEM_STATUS: CORRUPTED]
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Sidebar Left - Machine Diagnostics */}
        <aside className="w-[240px] bg-black border-r border-[#00ffff]/20 p-6 flex flex-col gap-8 overflow-y-auto relative z-30">
          <section>
            <div className="text-[10px] uppercase tracking-[3px] text-[#ff00ff] mb-4 border-b border-[#ff00ff]/20 pb-1">Audio_Inbound</div>
            <ul className="space-y-3">
              {TRACKS.map((track, idx) => (
                <li 
                  key={track.id}
                  onClick={() => setCurrentTrackIndex(idx)}
                  className={`p-2 cursor-pointer transition-all border ${
                    currentTrackIndex === idx 
                      ? 'border-[#ff00ff] bg-[#ff00ff]/10' 
                      : 'border-transparent hover:border-[#00ffff]/40'
                  }`}
                >
                  <span className={`block text-xs font-bold leading-tight ${currentTrackIndex === idx ? 'text-[#ff00ff]' : 'text-[#00ffff]'}`}>
                    {`> ${track.title}`}
                  </span>
                  <span className="text-[9px] opacity-40 block mt-1">
                    {`SRC: ${track.artist}`}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-auto border-t border-[#00ffff]/10 pt-4">
            <div className="text-[10px] uppercase tracking-[3px] text-[#ff00ff] mb-2">Protocol_Manual</div>
            <p className="text-[11px] leading-relaxed text-[#00ffff]/60 font-sans">
              INPUT PERIPHERAL: ARROWS<br/>
              OBJECTIVE: CONSUME ENTROPY<br/>
              RESULT: EVOLUTIONARY GROWTH
            </p>
          </section>
        </aside>

        {/* Game Area - The Simulation */}
        <main className="flex-1 flex flex-col items-center justify-center relative bg-[#050505] z-20 overflow-hidden">
          {/* Static noise background */}
          <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
             <motion.div 
               animate={{ 
                 x: [0, -10, 10, -5, 5, 0],
                 y: [0, 5, -5, 10, -10, 0],
                 opacity: [0.05, 0.1, 0.05, 0.15, 0.05] 
               }}
               transition={{ duration: 0.2, repeat: Infinity }}
               className="w-[120%] h-[120%] absolute -top-10 -left-10 bg-[url('https://picsum.photos/seed/glitch/200/200')] bg-repeat opacity-5"
             />
          </div>

          <audio 
            ref={audioRef} 
            src={currentTrack.url} 
            onEnded={nextTrack}
            loop={false}
          />

          <div className="flex gap-16 mb-10 relative z-30">
            <div className="flex flex-col items-center">
              <div className="text-[9px] uppercase text-[#ff00ff] tracking-[2px] mb-1">ENTROPY_HARVEST</div>
              <div className="text-4xl font-black text-[#00ffff] drop-shadow-[0_0_10px_rgba(0,255,255,0.5)]">
                {score.toString().padStart(6, '0')}
              </div>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-[9px] uppercase text-[#ff00ff] tracking-[2px] mb-1">PEAK_EFFICIENCY</div>
              <div className="text-4xl font-black text-[#00ffff] drop-shadow-[0_0_10px_rgba(0,255,255,0.3)]">
                {highScore.toString().padStart(6, '0')}
              </div>
            </div>
          </div>

          <div className="relative p-0.5 bg-[#ff00ff]/20 border border-[#00ffff]/30 shadow-[0_0_50px_rgba(0,255,255,0.1)]">
             <canvas 
               ref={canvasRef} 
               width={440} 
               height={440}
               className="max-w-full aspect-square block filter grayscale-[0.2] contrast-[1.2]"
             />

            {!gameStarted && !gameOver && (
              <div className="absolute inset-0 bg-black flex flex-col items-center justify-center p-6 text-center z-40">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0.8, 1] }}
                  className="space-y-6"
                >
                  <Music className="w-12 h-12 text-[#ff00ff] mx-auto animate-pulse" />
                  <h2 className="text-3xl font-black tracking-[8px] uppercase glitch-text" data-text="INITIALIZE">INITIALIZE</h2>
                  <button 
                    onClick={resetGame}
                    className="px-10 py-3 bg-[#00ffff] text-black font-black uppercase text-xs tracking-[4px] hover:bg-[#ff00ff] hover:text-white transition-all transform hover:skew-x-12"
                  >
                    RUN_PROCESS
                  </button>
                </motion.div>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-black flex flex-col items-center justify-center p-6 text-center z-40">
                <motion.div
                  initial={{ scale: 1.2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="space-y-4"
                >
                  <h2 className="text-6xl font-black uppercase tracking-tighter text-[#ff00ff] glitch-text" data-text="CRITICAL_FAILURE">CRITICAL_FAILURE</h2>
                  <div className="space-y-1">
                    <p className="text-[10px] text-[#00ffff]/60 uppercase tracking-[2px]">Core Dump: {score} units</p>
                  </div>
                  <button 
                    onClick={resetGame}
                    className="px-10 py-3 bg-white text-black font-black uppercase text-xs tracking-[4px] hover:invert transition-all"
                  >
                    REBOOT_LOGIC
                  </button>
                </motion.div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Footer Player Bar */}
      <footer className="h-[80px] bg-black border-t border-[#00ffff]/20 flex items-center px-8 gap-8 relative z-40">
        <div className="flex items-center gap-4">
           <button onClick={prevTrack} className="text-[#00ffff] hover:text-[#ff00ff] transition-colors">
             <SkipBack className="w-5 h-5" />
           </button>
           <button 
            onClick={togglePlay}
            className="w-12 h-12 border-2 border-[#00ffff] text-[#00ffff] flex items-center justify-center hover:bg-[#00ffff] hover:text-black transition-all"
           >
            {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
           </button>
           <button onClick={nextTrack} className="text-[#00ffff] hover:text-[#ff00ff] transition-colors">
             <SkipForward className="w-5 h-5" />
           </button>
        </div>

        <div className="flex-1 flex flex-col">
          <div className="flex justify-between items-end mb-2">
            <div className="overflow-hidden whitespace-nowrap">
              <span className="text-xs font-black mr-4 uppercase text-[#ff00ff]">{currentTrack.title}</span>
              <span className="text-[9px] text-[#00ffff]/40 uppercase tracking-widest">{`SOURCE: ${currentTrack.artist}`}</span>
            </div>
            <div className="text-[10px] text-[#ff00ff] tracking-[2px]">
               LOG_T: 01:42 / 04:20
            </div>
          </div>
          <div className="h-2 bg-[#00ffff]/10 relative">
             <motion.div 
               className="absolute left-0 top-0 h-full bg-[#ff00ff]" 
               initial={{ width: '0%' }}
               animate={{ width: isPlaying ? '35%' : '35%' }}
             />
             {/* Glitch bar segments */}
             <div className="absolute inset-0 flex justify-between pointer-events-none">
                {[...Array(10)].map((_, i) => <div key={i} className="w-[1px] h-full bg-black/50"></div>)}
             </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
             <div className="flex gap-1 h-8 items-end">
                {[...Array(8)].map((_, i) => (
                  <motion.div 
                    key={i}
                    animate={{ height: isPlaying ? [10, 30, 10] : 10 }}
                    transition={{ duration: 0.3, repeat: Infinity, delay: i * 0.1 }}
                    className="w-1 bg-[#00ffff]/30"
                  />
                ))}
             </div>
        </div>
      </footer>
    </div>
  );
}
