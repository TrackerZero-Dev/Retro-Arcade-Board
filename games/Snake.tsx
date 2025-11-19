import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useInterval } from '../hooks/useInterval';
import { audioService } from '../services/audioService';
import { THEMES } from '../constants';
import { TetrominoType, Difficulty } from '../types';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { Modal } from '../components/Modal';

// --- Icons ---
const HomeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
    <polyline points="9 22 9 12 15 12 15 22"></polyline>
  </svg>
);

const PauseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="4" width="4" height="16" rx="1" />
    <rect x="14" y="4" width="4" height="16" rx="1" />
  </svg>
);

const PlayIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="5 3 19 12 5 21 5 3"></polygon>
  </svg>
);

const RestartIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M23 4v6h-6"></path>
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
  </svg>
);

const SettingsIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"></circle>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
  </svg>
);

const ThemeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
     <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
  </svg>
);

const QuestionMarkIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"></circle>
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
    <line x1="12" y1="17" x2="12.01" y2="17"></line>
  </svg>
);

// --- Constants ---
const GRID_SIZE = 20;

const SNAKE_DIFFICULTIES: Record<Difficulty, { startSpeed: number, minSpeed: number, speedIncrement: number }> = {
  'Easy': { startSpeed: 200, minSpeed: 100, speedIncrement: 1 },
  'Medium': { startSpeed: 150, minSpeed: 50, speedIncrement: 2 },
  'Hard': { startSpeed: 100, minSpeed: 30, speedIncrement: 5 },
};

interface Point {
  x: number;
  y: number;
}

interface SnakeProps {
  onBack: () => void;
}

export const Snake: React.FC<SnakeProps> = ({ onBack }) => {
  // Game State
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [dir, setDir] = useState<Point>({ x: 0, y: -1 }); // Moving Up
  const [score, setScore] = useState(0);
  const [highScores, setHighScores] = useLocalStorage<Record<Difficulty, number>>('snakeHighScores', {
    'Easy': 0,
    'Medium': 0,
    'Hard': 0,
  });
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused' | 'gameover'>('idle');
  
  // Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [musicVolume, setMusicVolume] = useState(30);
  const [sfxVolume, setSfxVolume] = useState(40);
  const [currentThemeIndex, setCurrentThemeIndex] = useState(0);

  const dirRef = useRef(dir); // Ref to handle multiple key presses in one tick
  const touchStart = useRef<{x: number, y: number} | null>(null);

  const theme = THEMES[currentThemeIndex];
  const diffConfig = SNAKE_DIFFICULTIES[difficulty];
  const highScoreForDifficulty = highScores[difficulty] ?? 0;

  // Determine colors based on theme
  // Use piece Z color for food usually, unless in Dark Mode where it might clash with white text/snake
  const foodColor = theme.name === 'Dark Mode' ? '#ef4444' : theme.pieces[TetrominoType.Z]; 
  const snakeColor = theme.accentColor;

  // Audio Sync
  useEffect(() => {
    audioService.setTheme(theme.name);
  }, [theme.name]);

  useEffect(() => {
    audioService.setVolumes(musicVolume, sfxVolume);
  }, [musicVolume, sfxVolume]);

  useEffect(() => {
    // Init audio on mount but don't play yet
    audioService.init();
    return () => audioService.stopMusic();
  }, []);

  useEffect(() => {
    if (status === 'playing') {
       audioService.startMusic();
    } else if (status === 'gameover' || status === 'idle') {
       audioService.stopMusic();
    } else if (status === 'paused') {
       audioService.stopMusic(); // Optional: pause music or keep playing
    }
  }, [status]);

  const toggleTheme = () => {
    setCurrentThemeIndex((prev) => (prev + 1) % THEMES.length);
  };

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      const onSnake = currentSnake.some(s => s.x === newFood.x && s.y === newFood.y);
      if (!onSnake) break;
    }
    setFood(newFood);
  }, []);

  // Initialize Game
  const initGame = useCallback(() => {
    const startSnake = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
    setSnake(startSnake);
    setDir({ x: 0, y: -1 });
    dirRef.current = { x: 0, y: -1 };
    setScore(0);
    setStatus('playing');
    generateFood(startSnake);
    
    audioService.init();
    audioService.setVolumes(musicVolume, sfxVolume);
    audioService.startMusic();
  }, [generateFood, musicVolume, sfxVolume]);

  const endGame = useCallback(() => {
    setStatus('gameover');
    audioService.playSound('gameOver');
    if (score > (highScores[difficulty] ?? 0)) {
      setHighScores(prev => ({
        ...prev,
        [difficulty]: score
      }));
    }
  }, [score, highScores, difficulty, setHighScores]);

  const move = useCallback(() => {
    if (status !== 'playing') return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = { x: head.x + dirRef.current.x, y: head.y + dirRef.current.y };

      // Wall Collision
      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        endGame();
        return prevSnake;
      }

      // Self Collision
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        endGame();
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Food Collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 1);
        audioService.playSound('eat');
        generateFood(newSnake);
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
    
    setDir(dirRef.current); 
  }, [food.x, food.y, status, endGame, generateFood]);

  // Game Loop
  // Adjust speed based on difficulty config
  useInterval(move, status === 'playing' ? Math.max(diffConfig.minSpeed, diffConfig.startSpeed - score * diffConfig.speedIncrement) : null);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showSettings || showTutorial) return; // Block game input when modals open

      if (status === 'idle' || status === 'gameover') {
         if (['Enter', ' '].includes(e.key)) initGame();
         return;
      }
      
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
          setStatus(prev => prev === 'paused' ? 'playing' : 'paused');
          return;
      }

      if (status !== 'playing') return;

      const current = dirRef.current;
      switch (e.key) {
        case 'ArrowUp': 
          if (current.y === 0) dirRef.current = { x: 0, y: -1 }; 
          break;
        case 'ArrowDown': 
          if (current.y === 0) dirRef.current = { x: 0, y: 1 }; 
          break;
        case 'ArrowLeft': 
          if (current.x === 0) dirRef.current = { x: -1, y: 0 }; 
          break;
        case 'ArrowRight': 
          if (current.x === 0) dirRef.current = { x: 1, y: 0 }; 
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, showSettings, showTutorial, initGame]);

  // Touch / Swipe Logic
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const touchEnd = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    const dx = touchEnd.x - touchStart.current.x;
    const dy = touchEnd.y - touchStart.current.y;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    // A lower threshold makes the swipe feel more responsive.
    const SWIPE_THRESHOLD = 20; 

    if (absDx > SWIPE_THRESHOLD || absDy > SWIPE_THRESHOLD) {
      const current = dirRef.current;
      // Prioritize the axis with the greatest movement to handle diagonal swipes cleanly.
      if (absDx > absDy) {
        // Horizontal swipe
        if (current.x === 0) { // Prevent reversing
          dirRef.current = { x: dx > 0 ? 1 : -1, y: 0 };
        }
      } else {
        // Vertical swipe
        if (current.y === 0) { // Prevent reversing
          dirRef.current = { x: 0, y: dy > 0 ? 1 : -1 };
        }
      }
    }
    
    touchStart.current = null;
  };

  // On-Screen D-Pad Controls (Fallback)
  const handleDirChange = (x: number, y: number) => {
      const current = dirRef.current;
      if (x !== 0 && current.x === 0) dirRef.current = { x, y };
      if (y !== 0 && current.y === 0) dirRef.current = { x, y };
  };

  const openSettings = () => {
      if (status === 'playing') setStatus('paused');
      setShowSettings(true);
  };

  const openTutorial = () => {
    if (status === 'playing') setStatus('paused');
    setShowTutorial(true);
  };

  return (
    <div 
        className="h-[100dvh] w-full flex flex-col md:flex-row landscape:flex-row items-center justify-center transition-colors duration-500 overflow-hidden touch-none select-none"
        style={{ backgroundColor: theme.background, color: theme.textColor }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
    >
       
       {/* Sidebar / Header */}
       <div className="w-full md:w-64 landscape:w-64 flex flex-col gap-4 md:gap-0 md:flex-col justify-between items-center p-4 z-10 md:h-full landscape:h-full backdrop-blur md:border-r landscape:border-r border-white/10 bg-black/20">
          <div className="flex items-center gap-4 md:flex-col landscape:flex-col md:items-start landscape:items-start w-full">
            <button 
                onClick={onBack} 
                className="p-2 rounded-lg transition-colors hover:bg-white/10 border border-transparent hover:border-white/20"
                aria-label="Back to Menu"
            >
                <HomeIcon />
            </button>
            <div className="flex-1 md:w-full landscape:w-full">
                <h1 className="text-2xl md:text-4xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-current to-white leading-none" style={{ color: theme.accentColor }}>SNAKE</h1>
                <p className="text-xs font-mono opacity-50 tracking-widest uppercase">{theme.name}</p>
            </div>
            
            <div className="flex items-center gap-2">
                <button
                    onClick={openTutorial}
                    className="md:hidden landscape:hidden p-2 rounded-lg hover:bg-white/10"
                    aria-label="How to Play"
                >
                    <QuestionMarkIcon />
                </button>
                <button
                    onClick={toggleTheme}
                    className="p-2 rounded-lg hover:bg-white/10 border border-transparent hover:border-white/20"
                    aria-label="Toggle Theme"
                    style={{color: theme.accentColor}}
                >
                    <ThemeIcon />
                </button>

                {/* Settings Button (Mobile Top Right) */}
                <button 
                    onClick={openSettings}
                    className="md:hidden landscape:hidden p-2 rounded-lg hover:bg-white/10"
                    aria-label="Settings"
                >
                    <SettingsIcon />
                </button>
            </div>
          </div>

          <div className="flex gap-4 md:flex-col landscape:flex-col w-full md:mt-8 landscape:mt-8">
             <div className="bg-black/20 p-3 rounded-xl border border-white/10 flex-1">
                 <p className="text-[10px] font-bold opacity-50 mb-1">SCORE</p>
                 <p className="text-2xl font-mono" style={{color: theme.accentColor}}>{score}</p>
             </div>
             <div className="bg-black/20 p-3 rounded-xl border border-white/10 flex-1">
                 <p className="text-[10px] font-bold opacity-50 mb-1">HIGH SCORE ({difficulty})</p>
                 <p className="text-2xl font-mono">{highScoreForDifficulty}</p>
             </div>
          </div>

          <div className="hidden md:flex landscape:flex mt-auto gap-2 w-full">
              <button onClick={() => setStatus(s => s === 'paused' ? 'playing' : 'paused')} className="flex-1 p-4 rounded-xl bg-black/20 hover:bg-white/10 border border-white/10" aria-label={status === 'paused' ? 'Play' : 'Pause'}>
                 {status === 'paused' ? <PlayIcon /> : <PauseIcon />}
              </button>
              <button onClick={openTutorial} className="p-4 rounded-xl bg-black/20 hover:bg-white/10 border border-white/10" aria-label="How to Play">
                 <QuestionMarkIcon />
              </button>
              <button onClick={openSettings} className="p-4 rounded-xl bg-black/20 hover:bg-white/10 border border-white/10" aria-label="Settings">
                 <SettingsIcon />
              </button>
              <button onClick={initGame} className="p-4 rounded-xl bg-black/20 hover:bg-red-500/20 border border-white/10 text-red-500" aria-label="Restart">
                 <RestartIcon />
              </button>
          </div>
       </div>

       {/* Game Board Container */}
       <div className="flex-1 flex flex-col items-center justify-center p-4 w-full h-full relative">
          
          {/* The Grid */}
          <div 
             className="relative shadow-2xl rounded-lg border-2 overflow-hidden transition-colors duration-300"
             style={{
                 width: 'min(90vw, 80vh)',
                 height: 'min(90vw, 80vh)',
                 display: 'grid',
                 gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                 gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
                 backgroundColor: theme.boardBackground,
                 borderColor: theme.gridLines
             }}
          >
             {/* Cells */}
             {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                 const x = i % GRID_SIZE;
                 const y = Math.floor(i / GRID_SIZE);
                 
                 const isSnakeHead = snake[0].x === x && snake[0].y === y;
                 const isSnakeBody = snake.some((s, idx) => idx !== 0 && s.x === x && s.y === y);
                 const isFood = food.x === x && food.y === y;

                 return (
                     <div key={i} className="w-full h-full relative border" style={{ borderColor: theme.gridLines }}>
                         {isSnakeHead && (
                             <div className="absolute inset-[1px] rounded-sm z-10" 
                                  style={{ backgroundColor: snakeColor, boxShadow: `0 0 15px ${snakeColor}` }} />
                         )}
                         {isSnakeBody && (
                             <div className="absolute inset-[2px] rounded-sm opacity-80" 
                                  style={{ backgroundColor: snakeColor }} />
                         )}
                         {isFood && (
                             <div className="absolute inset-[2px] rounded-full animate-pulse z-10" 
                                  style={{ backgroundColor: foodColor, boxShadow: `0 0 15px ${foodColor}` }} />
                         )}
                     </div>
                 )
             })}

             {/* Overlays */}
             {status === 'idle' && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-20 text-center p-4">
                     <h2 className="text-5xl font-black italic mb-2 text-white">SNAKE</h2>
                     <p className="text-sm opacity-70 mb-6 font-mono">SWIPE TO MOVE</p>
                     <button 
                        onClick={(e) => { e.stopPropagation(); initGame(); }}
                        className="px-8 py-3 font-bold rounded-full hover:scale-105 transition shadow-lg"
                        style={{ backgroundColor: theme.accentColor, color: theme.background }}
                    >
                        START GAME
                    </button>
                    <div className="mt-6 flex items-center justify-center gap-4">
                        <button 
                        onClick={() => setShowTutorial(true)} 
                        className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-full hover:bg-white/10 transition-colors border border-white/20"
                        style={{ color: theme.textColor }}
                        >
                        <QuestionMarkIcon size={16} /> HOW TO PLAY
                        </button>
                    </div>
                 </div>
             )}
             {status === 'gameover' && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-20">
                     <h2 className="text-4xl font-black text-red-500 italic mb-2">GAME OVER</h2>
                     <p className="text-xl mb-6 font-mono text-white">SCORE: {score}</p>
                     <button 
                        onClick={(e) => { e.stopPropagation(); initGame(); }}
                        className="px-8 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition"
                     >
                         TRY AGAIN
                     </button>
                 </div>
             )}
             {status === 'paused' && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-20">
                     <h2 className="text-4xl font-bold text-white tracking-widest mb-6">PAUSED</h2>
                     <button 
                        onClick={() => setStatus('playing')} 
                        className="w-16 h-16 rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition"
                        style={{ backgroundColor: theme.accentColor, color: theme.background }}
                        aria-label="Resume Game"
                     >
                        <PlayIcon />
                     </button>
                 </div>
             )}
          </div>

          {/* Mobile D-Pad (Portrait Only) */}
          <div className="md:hidden landscape:hidden mt-8 grid grid-cols-3 gap-2 w-[180px] h-[120px]">
               <div />
               <button 
                className="rounded-lg flex items-center justify-center active:bg-white/20 transition-colors border-b-4 border-black/50 active:border-b-0 active:translate-y-1 bg-black/20"
                onPointerDown={(e) => { e.preventDefault(); handleDirChange(0, -1); }}
                aria-label="Move Up"
               >
                   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
               </button>
               <div />
               
               <button 
                className="rounded-lg flex items-center justify-center active:bg-white/20 transition-colors border-b-4 border-black/50 active:border-b-0 active:translate-y-1 bg-black/20"
                onPointerDown={(e) => { e.preventDefault(); handleDirChange(-1, 0); }}
                aria-label="Move Left"
               >
                   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
               </button>
               
               <button 
                 className="rounded-lg flex items-center justify-center active:bg-white/20 transition-colors border-b-4 border-black/50 active:border-b-0 active:translate-y-1 bg-black/20"
                 onClick={() => setStatus(s => s === 'paused' ? 'playing' : 'paused')}
                 aria-label={status === 'paused' ? 'Play' : 'Pause'}
               >
                   {status === 'paused' ? <PlayIcon /> : <PauseIcon />}
               </button>
               
               <button 
                className="rounded-lg flex items-center justify-center active:bg-white/20 transition-colors border-b-4 border-black/50 active:border-b-0 active:translate-y-1 bg-black/20"
                onPointerDown={(e) => { e.preventDefault(); handleDirChange(1, 0); }}
                aria-label="Move Right"
               >
                   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
               </button>

               <div />
               <button 
                className="rounded-lg flex items-center justify-center active:bg-white/20 transition-colors border-b-4 border-black/50 active:border-b-0 active:translate-y-1 bg-black/20"
                onPointerDown={(e) => { e.preventDefault(); handleDirChange(0, 1); }}
                aria-label="Move Down"
               >
                   <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>
               </button>
               <div />
          </div>
       </div>
      
      <Modal
        isOpen={showTutorial}
        onClose={() => setShowTutorial(false)}
        title="HOW TO PLAY SNAKE"
        titleIcon={<QuestionMarkIcon size={24}/>}
        theme={theme}
      >
        <div className="space-y-4 text-sm" style={{ color: theme.textColor }}>
            <div>
                <h3 className="font-bold text-lg mb-1" style={{color: theme.accentColor}}>Objective</h3>
                <p className="opacity-80">Guide the snake to eat the glowing food. Each piece of food you eat makes the snake longer and increases your score.</p>
            </div>
            
            <div>
                <h3 className="font-bold text-lg mb-2" style={{color: theme.accentColor}}>Controls</h3>
                <ul className="space-y-2 opacity-80">
                    <li><strong>Mobile:</strong> Swipe anywhere on the screen in the direction you want the snake to go. On-screen buttons are also available in portrait mode.</li>
                    <li><strong>Desktop:</strong> Use the Arrow Keys on your keyboard to change the snake's direction.</li>
                </ul>
            </div>

            <div>
                <h3 className="font-bold text-lg mb-1" style={{color: theme.accentColor}}>Game Over</h3>
                <p className="opacity-80">The game ends if the snake runs into the outer walls or crashes into its own body. Try to get the highest score!</p>
            </div>
        </div>
        <button
            onClick={() => setShowTutorial(false)}
            className="w-full mt-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-transform active:scale-95"
            style={{ backgroundColor: theme.accentColor, color: theme.background }}
        >
            LET'S GO!
        </button>
      </Modal>
      
       <Modal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          title="SETTINGS"
          titleIcon={<SettingsIcon />}
          theme={theme}
        >
            <div className="space-y-6">
                {/* Difficulty */}
                <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Difficulty</label>
                    <div className="flex gap-2 bg-black/20 p-1 rounded-lg">
                        {(Object.keys(SNAKE_DIFFICULTIES) as Difficulty[]).map(d => (
                            <button 
                                key={d}
                                onClick={() => { setDifficulty(d); setStatus('idle'); }}
                                className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${difficulty === d ? 'bg-white/10 shadow' : 'opacity-50'}`}
                                style={{ color: difficulty === d ? theme.accentColor : theme.textColor }}
                            >
                                {d}
                            </button>
                        ))}
                    </div>
                    <p className="text-[10px] mt-1 opacity-50 text-center" style={{color: theme.textColor}}>Changing difficulty resets game</p>
                </div>

                {/* Audio Settings */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Audio</label>
                  <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-xs mb-1" style={{color: theme.textColor}}>
                              <span>Music</span>
                              <span>{musicVolume}%</span>
                          </div>
                          <input 
                              type="range" min="0" max="100" 
                              value={musicVolume} 
                              onChange={(e) => setMusicVolume(Number(e.target.value))}
                              className="w-full h-2 bg-black/30 rounded-lg appearance-none cursor-pointer"
                              style={{ accentColor: theme.accentColor }}
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1" style={{color: theme.textColor}}>
                              <span>SFX</span>
                              <span>{sfxVolume}%</span>
                          </div>
                          <input 
                              type="range" min="0" max="100" 
                              value={sfxVolume} 
                              onChange={(e) => setSfxVolume(Number(e.target.value))}
                              className="w-full h-2 bg-black/30 rounded-lg appearance-none cursor-pointer"
                              style={{ accentColor: theme.accentColor }}
                          />
                        </div>
                  </div>
                </div>

                {/* Theme */}
                <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Theme</label>
                    <div className="grid grid-cols-2 gap-2">
                        {THEMES.map((t, i) => (
                            <button
                                key={t.name}
                                onClick={() => setCurrentThemeIndex(i)}
                                className={`p-2 text-xs rounded border transition-all ${currentThemeIndex === i ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-100'}`}
                                style={{ backgroundColor: t.boardBackground, borderColor: t.gridLines, color: t.textColor }}
                            >
                                {t.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Actions */}
                <div className="border-t border-white/10 pt-4 flex flex-col gap-2">
                    <button 
                        onClick={() => { initGame(); setShowSettings(false); }}
                        className="w-full py-3 rounded font-bold text-xs border border-red-500 text-red-500 hover:bg-red-500/10"
                    >
                        <span className="flex items-center justify-center gap-1"><RestartIcon /> Restart Game</span>
                    </button>
                    <button 
                        onClick={onBack}
                        className="w-full py-3 rounded font-bold text-xs border border-red-500/50 hover:bg-red-500/10 transition-colors text-red-500"
                    >
                        Exit to Menu
                    </button>
                </div>
            </div>

            <button
                onClick={() => setShowSettings(false)}
                className="w-full mt-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-transform active:scale-95"
                style={{ backgroundColor: theme.accentColor, color: theme.background }}
            >
                Resume
            </button>
      </Modal>
    </div>
  );
};