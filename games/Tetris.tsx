import React, { useState, useEffect, useCallback } from 'react';
import { useTetris } from '../hooks/useTetris';
import { Board } from '../components/Board';
import { Controls } from '../components/Controls';
import { NextPiece } from '../components/NextPiece';
import { THEMES, DIFFICULTIES } from '../constants';
import { Difficulty, SoundEvent } from '../types';
import { audioService } from '../services/audioService';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { Modal } from '../components/Modal';

// --- Icons ---
const SettingsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"></circle>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
  </svg>
);

const ThemeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
     <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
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

const HomeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
    <polyline points="9 22 9 12 15 12 15 22"></polyline>
  </svg>
);

const QuestionMarkIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"></circle>
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
    <line x1="12" y1="17" x2="12.01" y2="17"></line>
  </svg>
);


interface TetrisProps {
  onBack: () => void;
}

export const Tetris: React.FC<TetrisProps> = ({ onBack }) => {
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [musicVolume, setMusicVolume] = useState(30);
  const [sfxVolume, setSfxVolume] = useState(40);
  const [highScores, setHighScores] = useLocalStorage<Record<Difficulty, number>>('tetrisHighScores', {
    'Easy': 0,
    'Medium': 0,
    'Hard': 0,
  });
  
  const highScoreForDifficulty = highScores[difficulty] ?? 0;

  const playSound = useCallback((event: SoundEvent) => {
      audioService.playSound(event);
  }, []);

  const {
    grid,
    activePiece,
    nextPieceType,
    score,
    level,
    gameOver,
    paused,
    isPlaying,
    startGame,
    setPaused,
    resetGame,
    move,
    setColumn,
    rotatePiece,
    drop,
    hardDrop
  } = useTetris(difficulty, playSound);

  const [currentThemeIndex, setCurrentThemeIndex] = useState(0);
  const [controlMode, setControlMode] = useState<'buttons' | 'slider'>('buttons');
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  
  const theme = THEMES[currentThemeIndex];

  const handleStartGame = useCallback(() => {
    audioService.init();
    audioService.setVolumes(musicVolume, sfxVolume);
    audioService.startMusic();
    startGame();
  }, [startGame, musicVolume, sfxVolume]);

  // Check for new high score on game over
  useEffect(() => {
    if (gameOver && score > highScoreForDifficulty) {
      setHighScores(prev => ({
        ...prev,
        [difficulty]: score,
      }));
    }
  }, [gameOver, score, highScoreForDifficulty, setHighScores, difficulty]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      audioService.stopMusic();
    };
  }, []);

  // Update Audio Service Theme
  useEffect(() => {
    audioService.setTheme(theme.name);
  }, [theme.name]);

  // Handle Volumes
  useEffect(() => {
    audioService.setVolumes(musicVolume, sfxVolume);
  }, [musicVolume, sfxVolume]);

  // Handle Play/Pause Music
  useEffect(() => {
      if (isPlaying && !paused && !gameOver) {
          audioService.startMusic();
      } else {
          audioService.stopMusic();
      }
  }, [paused, gameOver, isPlaying]);

  const toggleTheme = () => {
    setCurrentThemeIndex((prev) => (prev + 1) % THEMES.length);
  };

  const openSettings = () => {
      setPaused(true);
      setShowSettings(true);
  };
  
  const openTutorial = useCallback(() => {
    setPaused(true);
    setShowTutorial(true);
  }, [setPaused]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showSettings || showTutorial) return;

      // Prevent scrolling for game keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      
      // Start game if waiting
      if (!isPlaying) {
         if (['Enter', ' '].includes(e.key)) {
             handleStartGame();
         }
         return;
      }

      if (gameOver) {
        if (['Enter', ' '].includes(e.key)) {
            resetGame();
        }
        return;
      }

      switch (e.key) {
        case 'ArrowLeft': move(-1); break;
        case 'ArrowRight': move(1); break;
        case 'ArrowDown': drop(); break;
        case 'ArrowUp': rotatePiece(); break;
        case ' ': hardDrop(); break;
        case 'p':
        case 'P': setPaused(prev => !prev); break;
        case 'Escape': 
            if (!showSettings) {
                setPaused(true);
                setShowSettings(true);
            }
            break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, isPlaying, move, drop, rotatePiece, hardDrop, setPaused, showSettings, showTutorial, handleStartGame, resetGame]);

  return (
    <div 
      className="h-[100dvh] w-full flex flex-col items-center justify-center transition-colors duration-500 overflow-hidden touch-none absolute inset-0 landscape:py-2"
      style={{ backgroundColor: theme.background }}
    >
      {/* Game Container */}
      <div className="w-full h-full max-w-7xl flex flex-col md:flex-row landscape:flex-row items-center justify-center md:gap-12 landscape:gap-4">
        
        {/* Left Column: Header / Stats */}
        <div className="w-full md:w-auto landscape:w-auto shrink-0 flex flex-col gap-2 md:gap-6 items-center md:items-end p-2 md:p-0 order-1 z-10 relative">
          
          {/* Header Row */}
          <div className="w-full flex justify-between md:flex-col md:items-end items-center px-2 md:px-0">
            {/* Home Button (Mobile/Desktop) */}
            <button
                onClick={onBack}
                className="w-9 h-9 md:w-10 md:h-10 md:absolute md:-left-16 landscape:-left-12 md:top-2 rounded-lg md:rounded-xl flex items-center justify-center transition-all hover:scale-110 bg-black/20 backdrop-blur-sm border-2 mr-2"
                style={{ borderColor: theme.textColor, color: theme.textColor }}
                aria-label="Back to Games"
            >
                <HomeIcon />
            </button>

            <h1 className="text-4xl md:text-8xl landscape:text-6xl font-black tracking-tighter italic transform -skew-x-12 leading-none" 
                style={{ color: theme.accentColor, textShadow: '2px 2px 0px rgba(0,0,0,0.3)' }}>
              TETRIS
            </h1>
            
            {/* Top Controls (Mobile Visible) */}
            <div className="flex items-center gap-2 md:gap-3 md:mt-4">
               {/* Pause (Mobile/Desktop) */}
               {isPlaying && !gameOver && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); setPaused(!paused); }}
                    className="w-9 h-9 md:hidden landscape:hidden rounded-lg border flex items-center justify-center bg-black/20"
                    style={{ borderColor: theme.textColor, color: theme.textColor }}
                    aria-label={paused ? "Resume" : "Pause"}
                  >
                     {paused ? <PlayIcon /> : <PauseIcon />}
                  </button>
               )}

               {/* Restart (Mobile/Desktop) */}
               {isPlaying && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); resetGame(); }}
                    className="w-9 h-9 md:hidden landscape:hidden rounded-lg border flex items-center justify-center hover:bg-red-500/20 bg-black/20"
                    style={{ borderColor: '#ef4444', color: '#ef4444' }}
                    aria-label="Restart"
                  >
                     <RestartIcon />
                  </button>
               )}

               <button
                onClick={(e) => { e.stopPropagation(); openTutorial(); }}
                className="w-9 h-9 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center transition-all hover:scale-110 bg-black/20 backdrop-blur-sm border-2"
                style={{ borderColor: theme.textColor, color: theme.textColor }}
                aria-label="How to Play"
               >
                 <QuestionMarkIcon />
               </button>

               <button 
                onClick={(e) => { e.stopPropagation(); toggleTheme(); }}
                className="group relative w-9 h-9 md:w-10 md:h-10 rounded-lg md:rounded-xl border-2 flex items-center justify-center transition-all hover:scale-110 shadow-lg overflow-hidden"
                style={{ borderColor: theme.accentColor, backgroundColor: theme.boardBackground, color: theme.accentColor }}
                aria-label="Switch Theme"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <ThemeIcon />
              </button>

               <button 
                onClick={(e) => { e.stopPropagation(); openSettings(); }}
                className="w-9 h-9 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center transition-all hover:scale-110 hover:rotate-90 bg-black/20 backdrop-blur-sm border-2"
                style={{ borderColor: theme.textColor, color: theme.textColor }}
                aria-label="Settings"
              >
                <SettingsIcon />
              </button>
            </div>
          </div>

          {/* Desktop/Landscape Stats Panel */}
          <div className="hidden md:flex landscape:flex flex-col gap-4 w-full max-w-[240px]">
             <div className="bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.accentColor }}>
              <p className="text-xs font-bold tracking-wider mb-1 opacity-80" style={{ color: theme.textColor }}>HIGH SCORE ({difficulty})</p>
              <p className="text-4xl landscape:text-2xl font-retro leading-none" style={{ color: theme.textColor }}>
                {highScoreForDifficulty.toString().padStart(6, '0')}
              </p>
            </div>
            <div className="bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.accentColor }}>
              <p className="text-xs font-bold tracking-wider mb-1 opacity-80" style={{ color: theme.textColor }}>SCORE</p>
              <p className="text-4xl landscape:text-2xl font-retro leading-none" style={{ color: theme.accentColor }}>
                {score.toString().padStart(6, '0')}
              </p>
            </div>
            <div className="bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.accentColor }}>
              <p className="text-xs font-bold tracking-wider mb-1 opacity-80" style={{ color: theme.textColor }}>LEVEL</p>
              <p className="text-4xl landscape:text-2xl font-retro leading-none" style={{ color: theme.accentColor }}>
                {level}
              </p>
            </div>

            {/* Desktop/Landscape Action Buttons (Large Icons) */}
            <div className="flex gap-4 justify-end mt-2">
                 <button 
                    onClick={(e) => { e.stopPropagation(); setPaused(!paused); }}
                    className="w-16 h-16 landscape:w-14 landscape:h-14 rounded-2xl border-2 flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-lg"
                    style={{ borderColor: theme.accentColor, color: theme.background, backgroundColor: theme.accentColor }}
                    aria-label={paused ? "Resume" : "Pause"}
                    disabled={!isPlaying}
                >
                    {paused ? <PlayIcon /> : <PauseIcon />}
                </button>

                <button 
                    onClick={(e) => { e.stopPropagation(); resetGame(); }}
                    className="w-16 h-16 landscape:w-14 landscape:h-14 rounded-2xl border-2 flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-lg hover:bg-red-500/20"
                    style={{ borderColor: '#ef4444', color: '#ef4444', backgroundColor: 'transparent' }}
                    aria-label="Restart"
                    disabled={!isPlaying}
                >
                    <RestartIcon />
                </button>
            </div>
          </div>
        </div>

        {/* Center Play Area (Board and mobile controls) */}
        <div className="flex-1 min-h-0 w-full flex flex-col landscape:flex-row items-center justify-center order-2 py-1 px-2 md:p-0 overflow-hidden landscape:gap-4">
           <div className="relative h-full w-auto aspect-[10/20] max-w-full">
             <div className="w-full h-full relative p-1 md:p-4 rounded-xl shadow-2xl bg-black/40 border-2 md:border-4 backdrop-blur-sm" style={{ borderColor: theme.accentColor }}>
                <Board grid={grid} activePiece={activePiece} theme={theme} />
                
                {/* Start Screen Overlay */}
                {!isPlaying && !gameOver && (
                   <div className="absolute inset-0 flex flex-col items-center justify-center z-30 bg-black/90 backdrop-blur-md rounded-lg p-4 text-center">
                       <h2 className="text-4xl md:text-6xl font-black text-white mb-2 italic transform -skew-x-6">READY?</h2>
                       <p className="text-sm md:text-base opacity-70 mb-6 font-mono" style={{color: theme.textColor}}>USE ARROW KEYS OR TOUCH CONTROLS</p>
                       <button 
                           onClick={(e) => { e.stopPropagation(); handleStartGame(); }}
                           className="px-8 py-4 text-xl md:text-2xl font-bold rounded-full hover:scale-105 transition-transform shadow-[0_0_30px_rgba(255,255,255,0.4)] animate-pulse"
                           style={{ backgroundColor: theme.accentColor, color: theme.background }}
                       >
                           PRESS START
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

                {/* Game Over Overlay */}
                {gameOver && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center z-30 bg-black/90 backdrop-blur-md rounded-lg p-4 text-center">
                          <h2 className="text-4xl md:text-5xl font-black text-white mb-2 italic transform -skew-x-6">GAME OVER</h2>
                          <p className="text-xl md:text-2xl text-gray-300 mb-6 md:mb-8 font-retro">SCORE: {score}</p>
                          <button 
                              onClick={(e) => { e.stopPropagation(); resetGame(); }}
                              className="px-6 py-3 md:px-8 md:py-4 text-lg md:text-xl font-bold rounded-full hover:scale-105 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.3)] animate-pulse flex items-center gap-2"
                              style={{ backgroundColor: theme.accentColor, color: theme.background }}
                          >
                              <RestartIcon /> PLAY AGAIN
                          </button>
                      </div>
                  )}

                  {/* Pause Overlay */}
                  {paused && !gameOver && isPlaying && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-black/60 backdrop-blur-sm rounded-lg gap-4">
                          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-widest border-4 px-6 py-3 md:px-8 md:py-4 rounded-xl transform -rotate-2" style={{borderColor: theme.accentColor}}>PAUSED</h2>
                          <button 
                              onClick={(e) => { e.stopPropagation(); setPaused(false); }}
                              className="w-16 h-16 rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-xl"
                              style={{ backgroundColor: theme.accentColor, color: theme.background }}
                              aria-label="Resume Game"
                          >
                              <PlayIcon />
                          </button>
                          
                          <button 
                              onClick={onBack}
                              className="px-6 py-2 rounded-full font-bold text-sm hover:bg-white/10 transition-colors border border-white/20"
                              style={{ color: theme.textColor }}
                          >
                              EXIT TO MENU
                          </button>
                      </div>
                  )}
             </div>
           </div>
           {/* Mobile/Tablet Controls Area */}
           <div className="shrink-0 w-full max-w-[550px] md:hidden landscape:w-auto landscape:h-full landscape:flex landscape:items-center">
             <Controls 
                 onMoveLeft={() => move(-1)}
                 onMoveRight={() => move(1)}
                 onRotate={rotatePiece}
                 onDrop={drop}
                 onHardDrop={hardDrop}
                 onSetColumn={setColumn}
                 currentX={activePiece.pos.x}
                 controlMode={controlMode}
                 theme={theme}
             />
           </div>
        </div>

        {/* Right Column: Next Piece (Desktop/Landscape) */}
        <div className="hidden md:flex landscape:flex flex-1 w-full md:w-auto landscape:w-auto flex-col items-start gap-6 order-3">
           <div className="bg-black/20 p-6 rounded-xl border-2 flex flex-col items-center w-full max-w-[240px]" style={{ borderColor: theme.accentColor }}>
              <p className="text-xs font-bold tracking-wider mb-4 opacity-80 self-start" style={{ color: theme.textColor }}>NEXT PIECE</p>
              <div className="transform scale-125 my-2">
                <NextPiece type={nextPieceType} theme={theme} />
              </div>
           </div>
           
           <div className="bg-black/20 p-6 rounded-xl border border-white/10 w-full max-w-[240px]">
             <h3 className="text-xs font-bold tracking-wider mb-2 opacity-60" style={{ color: theme.textColor }}>CONTROLS</h3>
             <ul className="text-xs space-y-2 opacity-80 font-mono" style={{ color: theme.textColor }}>
               <li className="flex justify-between"><span>Move</span> <span>← →</span></li>
               <li className="flex justify-between"><span>Rotate</span> <span>↑</span></li>
               <li className="flex justify-between"><span>Drop</span> <span>↓</span></li>
               <li className="flex justify-between"><span>Hard Drop</span> <span>Space</span></li>
               <li className="flex justify-between"><span>Pause</span> <span>P</span></li>
             </ul>
           </div>
        </div>
        
        {/* Mobile Stats Bar (Portrait only) */}
        <div className="flex md:hidden landscape:hidden w-full justify-between items-stretch gap-2 max-w-[550px] px-2 order-2">
            <div className="flex flex-col gap-1 flex-1">
                <div className="flex-1 bg-black/20 px-3 py-1 rounded border border-white/10 flex justify-between items-center">
                    <span className="text-[10px] font-bold opacity-70" style={{ color: theme.textColor }}>SCORE</span>
                    <span className="text-xl font-retro leading-none" style={{ color: theme.accentColor }}>{score}</span>
                </div>
                <div className="flex-1 flex gap-1">
                    <div className="flex-1 bg-black/20 px-3 py-1 rounded border border-white/10 flex justify-between items-center">
                    <span className="text-[10px] font-bold opacity-70" style={{ color: theme.textColor }}>LVL</span>
                    <span className="text-xl font-retro leading-none" style={{ color: theme.accentColor }}>{level}</span>
                    </div>
                    <div className="flex-1 bg-black/20 px-3 py-1 rounded border border-white/10 flex justify-between items-center">
                    <span className="text-[10px] font-bold opacity-70" style={{ color: theme.textColor }}>HI-{difficulty.substring(0,1)}</span>
                    <span className="text-xl font-retro leading-none" style={{ color: theme.accentColor }}>{highScoreForDifficulty}</span>
                    </div>
                </div>
            </div>
            {/* Mini Next Piece for Mobile */}
            <div className="bg-black/20 p-1 rounded border border-white/10 flex items-center justify-center aspect-square h-[4.5rem]">
                <div className="scale-75">
                <NextPiece type={nextPieceType} theme={theme} />
                </div>
            </div>
        </div>

      </div>

      <Modal
        isOpen={showTutorial}
        onClose={() => setShowTutorial(false)}
        title="HOW TO PLAY TETRIS"
        titleIcon={<QuestionMarkIcon size={24} />}
        theme={theme}
      >
        <div className="space-y-4 text-sm" style={{ color: theme.textColor }}>
            <div>
                <h3 className="font-bold text-lg mb-1" style={{color: theme.accentColor}}>Objective</h3>
                <p className="opacity-80">Complete horizontal lines with blocks to clear them and score points. Don't let the blocks stack to the top!</p>
            </div>
            
            <div>
                <h3 className="font-bold text-lg mb-2" style={{color: theme.accentColor}}>Desktop Controls</h3>
                <ul className="space-y-1 opacity-80 list-disc list-inside font-mono">
                    <li><span className="font-sans font-semibold">Move:</span> Arrow Keys ← →</li>
                    <li><span className="font-sans font-semibold">Rotate:</span> Arrow Key ↑</li>
                    <li><span className="font-sans font-semibold">Soft Drop:</span> Arrow Key ↓</li>
                    <li><span className="font-sans font-semibold">Hard Drop:</span> Spacebar</li>
                </ul>
            </div>

            <div>
                <h3 className="font-bold text-lg mb-1" style={{color: theme.accentColor}}>Mobile Controls</h3>
                <p className="opacity-80">Use the on-screen D-pad and action buttons. You can also switch to a <span className="font-bold">Slider</span> control in the Settings menu.</p>
            </div>

            <div>
                <h3 className="font-bold text-lg mb-1" style={{color: theme.accentColor}}>Scoring</h3>
                <p className="opacity-80">You get more points for clearing multiple lines at once. The game gets faster as you clear more lines and level up.</p>
            </div>
        </div>
        <button
            onClick={() => setShowTutorial(false)}
            className="w-full mt-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-transform active:scale-95"
            style={{ backgroundColor: theme.accentColor, color: theme.background }}
        >
            GOT IT!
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
                      {(Object.keys(DIFFICULTIES) as Difficulty[]).map(d => (
                          <button 
                              key={d}
                              onClick={() => { setDifficulty(d); resetGame(); }}
                              className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${difficulty === d ? 'bg-white/10 shadow' : 'opacity-50'}`}
                              style={{ color: difficulty === d ? theme.accentColor : theme.textColor }}
                          >
                              {d}
                          </button>
                      ))}
                  </div>
                  <p className="text-[10px] mt-1 opacity-50 text-center" style={{color: theme.textColor}}>Changing difficulty restarts game</p>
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

              {/* Control Mode */}
              <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Controls</label>
                  <div className="flex gap-2 bg-black/20 p-1 rounded-lg">
                      <button
                          onClick={() => setControlMode('buttons')}
                          className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${controlMode === 'buttons' ? 'bg-white/10 shadow' : 'opacity-50'}`}
                          style={{ color: controlMode === 'buttons' ? theme.accentColor : theme.textColor }}
                      >
                          Buttons
                      </button>
                      <button
                          onClick={() => setControlMode('slider')}
                          className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${controlMode === 'slider' ? 'bg-white/10 shadow' : 'opacity-50'}`}
                          style={{ color: controlMode === 'slider' ? theme.accentColor : theme.textColor }}
                      >
                          Slider
                      </button>
                  </div>
              </div>
              
              {/* Mobile Actions */}
              <div className="md:hidden border-t border-white/10 pt-4 flex flex-col gap-2">
                  <button 
                      onClick={() => { resetGame(); setShowSettings(false); }}
                      className="w-full py-3 rounded font-bold text-xs border border-red-500 text-red-500 hover:bg-red-500/10"
                  >
                      <span className="flex items-center justify-center gap-1"><RestartIcon /> Restart</span>
                  </button>
                  <button 
                      onClick={onBack}
                      className="w-full py-3 rounded font-bold text-xs border hover:bg-black/5 transition-colors"
                      style={{ borderColor: theme.textColor + '50', color: theme.textColor }}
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