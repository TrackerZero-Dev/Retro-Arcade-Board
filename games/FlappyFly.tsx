
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { audioService } from '../services/audioService';
import { THEMES } from '../constants';
import { Difficulty, Theme } from '../types';
import { Modal } from '../components/Modal';

// --- Game Constants ---
const BIRD_SIZE = 32;
const GAME_WIDTH = 420;
const GAME_HEIGHT = 600;
const GRAVITY = 0.4;
const FLAP_STRENGTH = -7;
const PIPE_WIDTH = 60;
const PIPE_SPACING = 250;
const NUM_PIPE_PAIRS = 3; // Use a fixed number of pipes for object pooling

// --- Difficulty Settings ---
const FLAPPY_DIFFICULTIES: Record<Difficulty, { pipeGap: number; pipeSpeed: number }> = {
  'Easy': { pipeGap: 200, pipeSpeed: 1.8 },
  'Medium': { pipeGap: 180, pipeSpeed: 2 },
  'Hard': { pipeGap: 150, pipeSpeed: 2.5 },
};

// --- Interfaces ---
interface Pipe {
  x: number;
  topHeight: number;
  scored: boolean;
}

interface FlappyFlyProps {
  onBack: () => void;
}

// --- Icons (re-used for consistency) ---
const HomeIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg> );
const PauseIcon = () => ( <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg> );
const PlayIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg> );
const RestartIcon = () => ( <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg> );
const SettingsIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg> );
const ThemeIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg> );
const QuestionMarkIcon = ({ size = 24 }: { size?: number }) => ( <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg> );

const Bird = React.forwardRef<HTMLDivElement, { theme: Theme }>(({ theme }, ref) => {
    return (
        <>
        <style>{`
            @keyframes flappy-wing-flap {
                0%, 100% { transform: rotate(-30deg); }
                50% { transform: rotate(30deg); }
            }
        `}</style>
        <div 
            ref={ref}
            className="w-full h-full" 
            style={{ 
                position: 'absolute',
                left: (GAME_WIDTH / 4) - (BIRD_SIZE / 2),
                width: BIRD_SIZE,
                height: BIRD_SIZE,
                willChange: 'transform' // Performance hint for the browser
            }}
        >
            {/* Body */}
            <div 
                className="absolute w-full h-[80%] top-[10%] rounded-full" 
                style={{ 
                    backgroundColor: theme.accentColor, 
                    boxShadow: `0 0 10px ${theme.accentColor}`,
                    border: `3px solid ${theme.background}`
                }}
            />
            {/* Eye */}
            <div 
                className="absolute w-[20%] h-[20%] bg-white rounded-full flex items-center justify-center"
                style={{ top: '30%', left: '60%', border: '1px solid black' }} 
            >
                <div className="w-1/2 h-1/2 bg-black rounded-full"/>
            </div>
            {/* Beak */}
            <div 
                className="absolute"
                style={{
                    width: 0,
                    height: 0,
                    borderTop: '6px solid transparent',
                    borderBottom: '6px solid transparent',
                    borderLeft: `10px solid #f97316`, // orange
                    top: '45%',
                    left: '90%',
                    transform: 'translateY(-50%)'
                }}
            />
            {/* Wing */}
            <div 
                className="absolute w-1/2 h-1/3"
                style={{
                    backgroundColor: theme.background,
                    opacity: 0.9,
                    top: '45%',
                    left: '20%',
                    transformOrigin: '90% 10%',
                    border: `2px solid ${theme.textColor}`,
                    animation: 'flappy-wing-flap 0.25s ease-in-out infinite',
                    borderRadius: '50% 50% 50% 0'
                }}
            />
        </div>
        </>
    );
});

export const FlappyFly: React.FC<FlappyFlyProps> = ({ onBack }) => {
  // --- State Hooks ---
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'paused' | 'gameover'>('idle');
  const [score, setScore] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [highScores, setHighScores] = useLocalStorage<Record<Difficulty, number>>('flappyflyHighScores', {'Easy': 0, 'Medium': 0, 'Hard': 0});
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [musicVolume, setMusicVolume] = useState(30);
  const [sfxVolume, setSfxVolume] = useState(40);
  const [currentThemeIndex, setCurrentThemeIndex] = useState(0);
  const [scale, setScale] = useState(1);

  // --- Refs for high-frequency state & DOM elements ---
  const gameLoopRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);
  const gameWrapperRef = useRef<HTMLDivElement>(null);

  const birdPos = useRef(GAME_HEIGHT / 2);
  const birdVel = useRef(0);
  const pipes = useRef<Pipe[]>([]);
  const birdRef = useRef<HTMLDivElement>(null);
  const pipeRefs = useRef<(HTMLDivElement | null)[]>([]);

  // --- Derived State ---
  const theme = THEMES[currentThemeIndex];
  const diffConfig = FLAPPY_DIFFICULTIES[difficulty];
  const highScoreForDifficulty = highScores[difficulty] ?? 0;
  const isPaused = gameState === 'paused' || showSettings || showTutorial;
  
  // --- Game Logic Callbacks ---
  const resetGame = useCallback((startPlaying = false) => {
    birdPos.current = GAME_HEIGHT / 2;
    birdVel.current = 0;
    setScore(0);
    
    pipes.current = [];
    for (let i = 0; i < NUM_PIPE_PAIRS; i++) {
        const x = GAME_WIDTH + i * PIPE_SPACING;
        const minTop = 50;
        const maxTop = GAME_HEIGHT - diffConfig.pipeGap - 50;
        const topHeight = Math.floor(Math.random() * (maxTop - minTop + 1) + minTop);
        pipes.current.push({ x, topHeight, scored: false });

        // Reset DOM element positions and heights
        const topPipe = pipeRefs.current[i * 2];
        const bottomPipe = pipeRefs.current[i * 2 + 1];
        if (topPipe) {
            topPipe.style.height = `${topHeight}px`;
            topPipe.style.transform = `translateX(${x}px)`;
        }
        if (bottomPipe) {
            bottomPipe.style.top = `${topHeight + diffConfig.pipeGap}px`;
            bottomPipe.style.transform = `translateX(${x}px)`;
        }
    }

    setGameState(startPlaying ? 'playing' : 'idle');
    lastTimeRef.current = 0;
  }, [diffConfig.pipeGap]);

  const flap = useCallback(() => {
    if (gameState === 'playing' && !isPaused) {
      birdVel.current = FLAP_STRENGTH;
      audioService.playSound('flap');
    } else if (gameState === 'idle') {
      resetGame(true);
      birdVel.current = FLAP_STRENGTH;
      audioService.playSound('flap');
    }
  }, [gameState, resetGame, isPaused]);

  const gameLoop = useCallback((timestamp: number) => {
    if (lastTimeRef.current === 0) {
        lastTimeRef.current = timestamp;
        gameLoopRef.current = requestAnimationFrame(gameLoop);
        return;
    }
    
    const deltaTime = (timestamp - lastTimeRef.current) / (1000 / 60);
    lastTimeRef.current = timestamp;
    
    if (deltaTime > 4) { // Prevents large jumps if tabbed away
      gameLoopRef.current = requestAnimationFrame(gameLoop);
      return;
    }
    
    // Bird physics
    birdVel.current += GRAVITY * deltaTime;
    birdPos.current += birdVel.current * deltaTime;
    
    const birdRotation = Math.max(-30, Math.min(90, birdVel.current * 5));
    if (birdRef.current) {
        birdRef.current.style.transform = `translateY(${birdPos.current}px) rotate(${birdRotation}deg)`;
    }

    // Pipe logic with object pooling
    pipes.current.forEach((pipe, i) => {
        pipe.x -= diffConfig.pipeSpeed * deltaTime;
        
        if (pipe.x < -PIPE_WIDTH) {
            pipe.x += NUM_PIPE_PAIRS * PIPE_SPACING;
            const minTop = 50;
            const maxTop = GAME_HEIGHT - diffConfig.pipeGap - 50;
            pipe.topHeight = Math.floor(Math.random() * (maxTop - minTop + 1) + minTop);
            pipe.scored = false;

            const topPipe = pipeRefs.current[i * 2];
            const bottomPipe = pipeRefs.current[i * 2 + 1];
            if(topPipe) topPipe.style.height = `${pipe.topHeight}px`;
            if(bottomPipe) bottomPipe.style.top = `${pipe.topHeight + diffConfig.pipeGap}px`;
        }

        const topPipeDOM = pipeRefs.current[i * 2];
        const bottomPipeDOM = pipeRefs.current[i * 2 + 1];
        if (topPipeDOM) topPipeDOM.style.transform = `translateX(${pipe.x}px)`;
        if (bottomPipeDOM) bottomPipeDOM.style.transform = `translateX(${pipe.x}px)`;
        
        if (!pipe.scored && pipe.x + PIPE_WIDTH < (GAME_WIDTH / 4 - BIRD_SIZE / 2)) {
            pipe.scored = true;
            setScore(s => s + 1);
            audioService.playSound('scorePoint');
        }
    });

    // --- Improved Collision Detection ---
    const birdX = GAME_WIDTH / 4;
    const birdY = birdPos.current + BIRD_SIZE / 2;
    const birdRadius = BIRD_SIZE / 2 * 0.85; // A forgiving radius

    // Ground and ceiling collision
    if ((birdY - birdRadius < 0) || (birdY + birdRadius > GAME_HEIGHT)) {
        setGameState('gameover');
        return;
    }
    
    // Pipe collision
    const relevantPipe = pipes.current.find(p => p.x < birdX + birdRadius && p.x + PIPE_WIDTH > birdX - birdRadius);
    if (relevantPipe) {
        const topPipeRect = { x: relevantPipe.x, y: 0, width: PIPE_WIDTH, height: relevantPipe.topHeight };
        const bottomPipeRect = { x: relevantPipe.x, y: relevantPipe.topHeight + diffConfig.pipeGap, width: PIPE_WIDTH, height: GAME_HEIGHT - (relevantPipe.topHeight + diffConfig.pipeGap) };

        const collidesWithRect = (rect: {x: number, y: number, width: number, height: number}) => {
            const closestX = Math.max(rect.x, Math.min(birdX, rect.x + rect.width));
            const closestY = Math.max(rect.y, Math.min(birdY, rect.y + rect.height));
            const dx = birdX - closestX;
            const dy = birdY - closestY;
            return (dx * dx + dy * dy) < (birdRadius * birdRadius);
        };

        if (collidesWithRect(topPipeRect) || collidesWithRect(bottomPipeRect)) {
            setGameState('gameover');
            return;
        }
    }

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [diffConfig]);

  // --- Effects ---
  useEffect(() => {
    audioService.init();
    resetGame();
    return () => audioService.stopMusic();
  }, [resetGame]);

  useEffect(() => {
    const element = gameWrapperRef.current;
    const calculateScale = () => {
        if (element) {
            const { width, height } = element.getBoundingClientRect();
            const scaleX = width / GAME_WIDTH;
            const scaleY = height / GAME_HEIGHT;
            setScale(Math.min(scaleX, scaleY));
        }
    };
    calculateScale();
    const resizeObserver = new ResizeObserver(calculateScale);
    if (element) resizeObserver.observe(element);
    return () => { if (element) resizeObserver.unobserve(element); };
  }, []);

  useEffect(() => {
    if (gameState === 'playing' && !isPaused) {
      lastTimeRef.current = performance.now();
      gameLoopRef.current = requestAnimationFrame(gameLoop);
      audioService.startMusic();
    } else {
      audioService.stopMusic();
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
      if (gameState === 'gameover') {
        audioService.playSound('gameOver');
        if (score > highScoreForDifficulty) {
          setHighScores(prev => ({ ...prev, [difficulty]: score }));
        }
      }
    }
    return () => { if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current); };
  }, [gameState, isPaused, gameLoop, score, highScoreForDifficulty, difficulty, setHighScores]);
  
  useEffect(() => { audioService.setTheme(theme.name); }, [theme.name]);
  useEffect(() => { audioService.setVolumes(musicVolume, sfxVolume); }, [musicVolume, sfxVolume]);

  useEffect(() => {
    const handleInput = (e: Event) => {
        if (e instanceof KeyboardEvent && e.key !== ' ') return;
        if (showSettings || showTutorial) return;
        e.preventDefault();
        
        if(gameState === 'gameover') {
            resetGame();
        } else if (gameState === 'paused') {
            setGameState('playing');
        } else {
            flap();
        }
    };
    
    const gameArea = document.getElementById('flappy-game-area');
    document.addEventListener('keydown', handleInput);
    gameArea?.addEventListener('pointerdown', handleInput);
    
    return () => {
      document.removeEventListener('keydown', handleInput);
      gameArea?.removeEventListener('pointerdown', handleInput);
    };
  }, [flap, gameState, resetGame, showSettings, showTutorial]);


  return (
    <div className="h-[100dvh] w-full flex flex-col landscape:flex-row items-stretch justify-center transition-colors duration-500 overflow-hidden touch-none select-none p-2 md:p-4"
         style={{ backgroundColor: theme.background, color: theme.textColor }}>
      
      {/* LANDSCAPE LEFT COLUMN (Hidden in Portrait) */}
      <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 gap-6 z-10">
        <div className="flex items-center justify-between w-full max-w-[240px]">
            <button onClick={onBack} aria-label="Back to menu" className="p-2 rounded-lg hover:bg-white/10 border-2 border-transparent hover:border-white/10"><HomeIcon /></button>
            <h1 className="text-3xl font-black italic" style={{color: theme.accentColor}}>FLAPPY FLY</h1>
        </div>
         <div className="flex gap-2 w-full max-w-[240px] justify-center">
                <button onClick={() => { setGameState('paused'); setShowTutorial(true); }} aria-label="How to play" className="p-2 rounded-lg hover:bg-white/10"><QuestionMarkIcon /></button>
                <button onClick={() => setCurrentThemeIndex(i => (i + 1) % THEMES.length)} aria-label="Change theme" className="p-2 rounded-lg hover:bg-white/10" style={{color: theme.accentColor}}><ThemeIcon /></button>
                <button onClick={() => { setGameState('paused'); setShowSettings(true); }} aria-label="Settings" className="p-2 rounded-lg hover:bg-white/10"><SettingsIcon /></button>
        </div>
        <div className="flex flex-col gap-4 w-full max-w-[240px]">
            <div className="bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.accentColor }}>
                <p className="text-xs font-bold tracking-wider mb-1 opacity-80">SCORE</p>
                <p className="text-4xl font-retro leading-none">{score}</p>
            </div>
            <div className="bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.textColor + '80' }}>
                <p className="text-xs font-bold tracking-wider mb-1 opacity-80">BEST ({difficulty})</p>
                <p className="text-4xl font-retro leading-none">{highScoreForDifficulty}</p>
            </div>
        </div>
      </div>

      {/* PORTRAIT HEADER (Hidden in Landscape) */}
      <div className="landscape:hidden w-full shrink-0 flex flex-col gap-2 px-2 pb-2">
          <div className="flex items-center justify-between">
               <div className="flex items-center gap-2">
                    <button onClick={onBack} className="p-2 rounded-lg bg-black/20"><HomeIcon /></button>
                    <h1 className="text-2xl font-black italic" style={{ color: theme.accentColor }}>FLAPPY FLY</h1>
               </div>
               <div className="flex items-center gap-2">
                    <button onClick={() => { setGameState('paused'); setShowTutorial(true); }} className="p-2 rounded-lg bg-black/20"><QuestionMarkIcon /></button>
                    <button onClick={() => setCurrentThemeIndex(i => (i + 1) % THEMES.length)} className="p-2 rounded-lg bg-black/20" style={{color: theme.accentColor}}><ThemeIcon /></button>
                    <button onClick={() => { setGameState('paused'); setShowSettings(true); }} className="p-2 rounded-lg bg-black/20"><SettingsIcon /></button>
               </div>
          </div>
          <div className="flex gap-2 w-full">
                <div className="flex-1 bg-black/20 p-2 rounded border border-white/10 flex justify-between items-center">
                  <span className="text-[10px] font-bold opacity-50">SCORE</span>
                  <span className="text-xl font-mono" style={{color: theme.accentColor}}>{score}</span>
                </div>
                <div className="flex-1 bg-black/20 p-2 rounded border border-white/10 flex justify-between items-center">
                  <span className="text-[10px] font-bold opacity-50">BEST</span>
                  <span className="text-xl font-mono">{highScoreForDifficulty}</span>
                </div>
           </div>
      </div>

      {/* CENTER COLUMN (Game Area) */}
      <div ref={gameWrapperRef} className="flex-grow landscape:flex-grow-0 landscape:basis-1/2 w-full flex items-center justify-center min-h-0">
          <div style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}>
              <div id="flappy-game-area" className="relative overflow-hidden shadow-2xl rounded-lg border-2" style={{ width: GAME_WIDTH, height: GAME_HEIGHT, borderColor: theme.accentColor, backgroundColor: theme.boardBackground }}>
                  <div className="absolute top-2 right-2 z-50 flex gap-2">
                      {(gameState === 'playing' || gameState === 'paused') && (
                        <>
                          <button onClick={(e) => { e.stopPropagation(); setGameState(gs => gs === 'playing' ? 'paused' : 'playing'); }} className="w-10 h-10 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-transform hover:scale-110" aria-label={gameState === 'playing' ? 'Pause' : 'Resume'}>
                            {gameState === 'playing' ? <PauseIcon /> : <PlayIcon />}
                          </button>
                          <button onClick={(e) => { e.stopPropagation(); resetGame(true); }} className="w-10 h-10 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-transform hover:scale-110" aria-label="Restart">
                            <RestartIcon />
                          </button>
                        </>
                      )}
                  </div>
                  
                  <Bird theme={theme} ref={birdRef} />

                  {Array.from({ length: NUM_PIPE_PAIRS }).map((_, i) => (
                    <React.Fragment key={i}>
                      <div ref={el => pipeRefs.current[i * 2] = el} className="absolute z-10 flex flex-col" style={{ top: 0, width: PIPE_WIDTH, willChange: 'transform, height' }}>
                        <div className="w-full flex-1 relative" style={{ backgroundColor: theme.gridLines, borderLeft: `2px solid ${theme.boardBackground}`, borderRight: `2px solid ${theme.boardBackground}` }}><div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(0,0,0,0.2) 0%, transparent 40%, transparent 60%, rgba(0,0,0,0.2) 100%)' }} /></div>
                        <div className="w-[110%] h-8 self-center" style={{ backgroundColor: theme.gridLines, border: `2px solid ${theme.boardBackground}`, borderRadius: '6px 6px 0 0', boxShadow: 'inset 0 4px 6px rgba(0,0,0,0.4)' }} />
                      </div>
                      <div ref={el => pipeRefs.current[i * 2 + 1] = el} className="absolute z-10 flex flex-col" style={{ width: PIPE_WIDTH, height: GAME_HEIGHT, willChange: 'transform, top' }}>
                        <div className="w-[110%] h-8 self-center" style={{ backgroundColor: theme.gridLines, border: `2px solid ${theme.boardBackground}`, borderRadius: '0 0 6px 6px', boxShadow: 'inset 0 -4px 6px rgba(0,0,0,0.4)' }} />
                        <div className="w-full flex-1 relative" style={{ backgroundColor: theme.gridLines, borderLeft: `2px solid ${theme.boardBackground}`, borderRight: `2px solid ${theme.boardBackground}` }}><div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(0,0,0,0.2) 0%, transparent 40%, transparent 60%, rgba(0,0,0,0.2) 100%)' }} /></div>
                      </div>
                    </React.Fragment>
                  ))}

                  {gameState === 'idle' && ( <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 z-40 p-4 text-center text-white"><p className="text-xl font-mono animate-pulse mb-6">TAP OR PRESS SPACE TO START</p></div> )}
                  {gameState === 'gameover' && ( <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 z-40 p-4 text-white"><h2 className="text-5xl font-black text-red-500 italic mb-2">GAME OVER</h2><p className="text-lg font-mono animate-pulse">TAP TO RESTART</p></div> )}
                  {isPaused && gameState === 'paused' && ( <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 z-40 p-4 text-white" onClick={() => setGameState('playing')}><h2 className="text-5xl font-black italic mb-4">PAUSED</h2><button onClick={(e) => { e.stopPropagation(); setGameState('playing'); }} aria-label="Resume game" className="w-20 h-20 bg-white/80 rounded-full flex items-center justify-center text-black transition-transform hover:scale-110"><PlayIcon /></button></div> )}
              </div>
          </div>
      </div>

      {/* LANDSCAPE RIGHT COLUMN (Hidden in Portrait) */}
      <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 z-10">
        <div className="w-full max-w-[240px] p-4 rounded-xl bg-black/20 border border-white/10 text-center">
            <h3 className="text-xs font-bold tracking-wider mb-2 opacity-60">HOW TO PLAY</h3>
            <p className="text-sm opacity-80">Tap anywhere or press <span className="font-mono p-1 rounded bg-black/50">SPACE</span> to flap.</p>
        </div>
      </div>


      <Modal isOpen={showTutorial} onClose={() => setShowTutorial(false)} title="HOW TO PLAY" titleIcon={<QuestionMarkIcon size={24}/>} theme={theme}>
        <div className="space-y-4 text-sm" style={{ color: theme.textColor }}>
            <div>
                <h3 className="font-bold text-lg mb-1" style={{color: theme.accentColor}}>Objective</h3>
                <p className="opacity-80">Tap the screen or press the Spacebar to make the bird flap upwards. Navigate through the pipe gaps to score points. The game ends if you hit the pipes or the ground!</p>
            </div>
        </div>
        <button onClick={() => setShowTutorial(false)} className="w-full mt-6 py-3 rounded-lg font-bold" style={{ backgroundColor: theme.accentColor, color: theme.background }}>GOT IT!</button>
      </Modal>

      <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="SETTINGS" titleIcon={<SettingsIcon />} theme={theme}>
        <div className="space-y-6">
            <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Difficulty</label>
                <div className="flex gap-2 bg-black/20 p-1 rounded-lg">
                    {(Object.keys(FLAPPY_DIFFICULTIES) as Difficulty[]).map(d => (
                        <button key={d} onClick={() => { setDifficulty(d); resetGame(); }} className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${difficulty === d ? 'bg-white/10 shadow' : 'opacity-50'}`} style={{ color: difficulty === d ? theme.accentColor : theme.textColor }}>{d}</button>
                    ))}
                </div>
                <p className="text-[10px] mt-1 opacity-50 text-center" style={{color: theme.textColor}}>Changing difficulty restarts game</p>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Audio</label>
              <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1" style={{color: theme.textColor}}><span>Music</span><span>{musicVolume}%</span></div>
                      <input type="range" min="0" max="100" value={musicVolume} onChange={e => setMusicVolume(Number(e.target.value))} className="w-full h-2 bg-black/30 rounded-lg appearance-none cursor-pointer" style={{ accentColor: theme.accentColor }}/>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1" style={{color: theme.textColor}}><span>SFX</span><span>{sfxVolume}%</span></div>
                      <input type="range" min="0" max="100" value={sfxVolume} onChange={e => setSfxVolume(Number(e.target.value))} className="w-full h-2 bg-black/30 rounded-lg appearance-none cursor-pointer" style={{ accentColor: theme.accentColor }}/>
                    </div>
              </div>
            </div>
            <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Theme</label>
                <div className="grid grid-cols-2 gap-2">
                    {THEMES.map((t, i) => (<button key={t.name} onClick={() => setCurrentThemeIndex(i)} className={`p-2 text-xs rounded border transition-all ${currentThemeIndex === i ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-100'}`} style={{ backgroundColor: t.boardBackground, borderColor: t.gridLines, color: t.textColor }}>{t.name}</button>))}
                </div>
            </div>
        </div>
        <button onClick={() => setShowSettings(false)} className="w-full mt-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-transform active:scale-95" style={{ backgroundColor: theme.accentColor, color: theme.background }}>CLOSE</button>
      </Modal>
    </div>
  );
};
