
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
      className="h-[100dvh] w-full flex flex-col landscape:flex-row items-stretch justify-center transition-colors duration-500 overflow-hidden touch-none p-2 md:p-4"
      style={{ backgroundColor: theme.background }}
    >
        {/* LANDSCAPE LEFT COLUMN (Hidden in Portrait) */}
        <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 gap-6 z-10">
            {/* Title Header */}
            <div className="flex items-center justify-between w-full max-w-[240px]">
                <button onClick={onBack} className="p-2 rounded-lg hover:bg-white/10 transition-colors border-2 border-transparent hover:border-white/10">
                    <HomeIcon />
                </button>
                <h1 className="text-5xl font-black italic tracking-tighter transform -skew-x-12" style={{ color: theme.accentColor }}>TETRIS</h1>
            </div>
            
            {/* Menu Icons */}
            <div className="flex gap-2 w-full max-w-[240px] justify-center">
                 <button onClick={openTutorial} className="p-2 rounded-lg hover:bg-white/10 transition-colors"><QuestionMarkIcon/></button>
                 <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-white/10 transition-colors" style={{color: theme.accentColor}}><ThemeIcon/></button>
                 <button onClick={openSettings} className="p-2 rounded-lg hover:bg-white/10 transition-colors"><SettingsIcon/></button>
            </div>
            
            {/* Stats Cards */}
            <div className="w-full max-w-[240px] flex flex-col gap-3">
                 <div className="bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.accentColor }}>
                    <p className="text-xs font-bold tracking-wider mb-1 opacity-80" style={{ color: theme.textColor }}>SCORE</p>
                    <p className="text-3xl font-retro leading-none" style={{ color: theme.accentColor }}>{score.toString().padStart(6, '0')}</p>
                 </div>
                 <div className="bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.textColor + '50' }}>
                    <p className="text-xs font-bold tracking-wider mb-1 opacity-80" style={{ color: theme.textColor }}>LEVEL</p>
                    <p className="text-3xl font-retro leading-none">{level}</p>
                 </div>
                  <div className="bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.textColor + '50' }}>
                    <p className="text-xs font-bold tracking-wider mb-1 opacity-80" style={{ color: theme.textColor }}>BEST</p>
                    <p className="text-3xl font-retro leading-none">{highScoreForDifficulty.toString().padStart(6, '0')}</p>
                 </div>
            </div>
        </div>

        {/* PORTRAIT HEADER (Hidden in Landscape) */}
        <header className="flex landscape:hidden items-center justify-between px-2 pb-2 w-full shrink-0">
             <div className="flex items-center gap-2">
                <button onClick={onBack} className="p-2 rounded-lg bg-black/20"><HomeIcon /></button>
                <h1 className="text-4xl font-black italic tracking-tighter" style={{ color: theme.accentColor }}>TETRIS</h1>
             </div>
             <div className="flex items-center gap-2">
                  <button onClick={openTutorial} className="p-2 rounded-lg bg-black/20"><QuestionMarkIcon/></button>
                  <button onClick={toggleTheme} className="p-2 rounded-lg bg-black/20" style={{color: theme.accentColor}}><ThemeIcon/></button>
                  <button onClick={openSettings} className="p-2 rounded-lg bg-black/20"><SettingsIcon/></button>
             </div>
        </header>

        <div className="landscape:hidden w-full px-2 pb-2 flex gap-2 shrink-0">
             <div className="flex-1 bg-black/20 p-2 rounded border border-white/10 flex flex-col items-center justify-center">
                 <span className="text-[10px] font-bold opacity-60">SCORE</span>
                 <span className="text-xl font-retro" style={{color: theme.accentColor}}>{score}</span>
             </div>
              <div className="flex-1 bg-black/20 p-2 rounded border border-white/10 flex flex-col items-center justify-center">
                 <span className="text-[10px] font-bold opacity-60">LEVEL</span>
                 <span className="text-xl font-retro">{level}</span>
             </div>
        </div>

        {/* CENTER COLUMN (Board) */}
        <div className="flex-grow landscape:flex-grow-0 landscape:basis-1/2 w-full flex items-center justify-center min-h-0 p-2">
             <div className="relative h-full max-h-full aspect-[10/20] shadow-2xl rounded-xl border-4 backdrop-blur-sm overflow-hidden bg-black/30" style={{ borderColor: theme.accentColor }}>
                  <Board grid={grid} activePiece={activePiece} theme={theme} />

                  {/* Overlays */}
                  {!isPlaying && !gameOver && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-30 bg-black/80 backdrop-blur-md p-4 text-center">
                        <h2 className="text-5xl font-black italic transform -skew-x-6 mb-2 text-white">READY?</h2>
                        <p className="text-sm opacity-70 mb-6 font-mono" style={{color: theme.textColor}}>USE ARROWS OR TOUCH</p>
                        <button onClick={handleStartGame} className="px-8 py-4 text-xl font-bold rounded-full hover:scale-105 transition-transform shadow-lg animate-pulse" style={{ backgroundColor: theme.accentColor, color: theme.background }}>
                            START GAME
                        </button>
                        <button onClick={() => setShowTutorial(true)} className="mt-4 text-sm underline opacity-60 hover:opacity-100">How to play</button>
                    </div>
                  )}
                  
                  {gameOver && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-30 bg-black/90 backdrop-blur-md p-4 text-center">
                        <h2 className="text-5xl font-black text-red-500 italic transform -skew-x-6 mb-2">GAME OVER</h2>
                        <p className="text-2xl mb-8 font-retro text-white">SCORE: {score}</p>
                        <button onClick={resetGame} className="px-8 py-4 text-xl font-bold rounded-full hover:scale-105 transition-transform shadow-lg flex items-center gap-2" style={{ backgroundColor: theme.textColor, color: theme.background }}>
                            <RestartIcon /> PLAY AGAIN
                        </button>
                    </div>
                  )}

                  {paused && !gameOver && isPlaying && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-30 bg-black/60 backdrop-blur-sm p-4 text-center">
                        <h2 className="text-4xl font-bold text-white mb-6 tracking-widest">PAUSED</h2>
                        <button onClick={() => setPaused(false)} className="w-20 h-20 rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-xl mb-4" style={{ backgroundColor: theme.accentColor, color: theme.background }}>
                            <PlayIcon />
                        </button>
                        <button onClick={onBack} className="px-6 py-2 rounded-full border border-white/20 text-sm font-bold hover:bg-white/10">EXIT</button>
                    </div>
                  )}
             </div>
        </div>

        {/* LANDSCAPE RIGHT COLUMN (Hidden in Portrait) */}
        <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 gap-6 z-10">
             {/* Next Piece */}
             <div className="bg-black/20 p-6 rounded-xl border-2 flex flex-col items-center w-full max-w-[240px]" style={{ borderColor: theme.accentColor }}>
                <p className="text-xs font-bold tracking-wider mb-4 opacity-80 self-start" style={{ color: theme.textColor }}>NEXT</p>
                <div className="transform scale-125"><NextPiece type={nextPieceType} theme={theme} /></div>
             </div>
             
             {/* Controls Legend */}
             <div className="bg-black/20 p-6 rounded-xl border border-white/10 w-full max-w-[240px]">
               <h3 className="text-xs font-bold tracking-wider mb-3 opacity-60" style={{ color: theme.textColor }}>CONTROLS</h3>
               <ul className="text-xs space-y-2 opacity-80 font-mono" style={{ color: theme.textColor }}>
                 <li className="flex justify-between"><span>Move</span> <span>← →</span></li>
                 <li className="flex justify-between"><span>Rotate</span> <span>↑</span></li>
                 <li className="flex justify-between"><span>Drop</span> <span>↓</span></li>
                 <li className="flex justify-between"><span>Hard Drop</span> <span>Space</span></li>
                 <li className="flex justify-between"><span>Pause</span> <span>P</span></li>
               </ul>
             </div>

             <div className="flex gap-2 w-full max-w-[240px]">
                <button onClick={() => setPaused(!paused)} className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center border border-white/20" disabled={!isPlaying}>
                    {paused ? <PlayIcon/> : <PauseIcon/>}
                </button>
                <button onClick={resetGame} className="flex-1 py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 flex items-center justify-center border border-red-500/20" disabled={!isPlaying}>
                    <RestartIcon/>
                </button>
             </div>
        </div>

        {/* PORTRAIT CONTROLS/FOOTER */}
        <div className="landscape:hidden w-full shrink-0 pb-4 px-2 flex flex-col gap-2 items-center">
             <div className="flex w-full justify-center py-2">
                 <NextPiece type={nextPieceType} theme={theme} />
             </div>
             <div className="w-full max-w-sm">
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

      <Modal isOpen={showTutorial} onClose={() => setShowTutorial(false)} title="HOW TO PLAY TETRIS" titleIcon={<QuestionMarkIcon size={24} />} theme={theme}>
        <div className="space-y-4 text-sm" style={{ color: theme.textColor }}>
            <div>
                <h3 className="font-bold text-lg mb-1" style={{color: theme.accentColor}}>Objective</h3>
                <p className="opacity-80">Complete horizontal lines with blocks to clear them and score points. Don't let the blocks stack to the top!</p>
            </div>
            <div>
                <h3 className="font-bold text-lg mb-2" style={{color: theme.accentColor}}>Controls</h3>
                <ul className="space-y-1 opacity-80 list-disc list-inside font-mono">
                    <li><span className="font-sans font-semibold">Move:</span> Arrow Keys ← →</li>
                    <li><span className="font-sans font-semibold">Rotate:</span> Arrow Key ↑</li>
                    <li><span className="font-sans font-semibold">Soft Drop:</span> Arrow Key ↓</li>
                    <li><span className="font-sans font-semibold">Hard Drop:</span> Spacebar</li>
                </ul>
            </div>
        </div>
        <button onClick={() => setShowTutorial(false)} className="w-full mt-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-transform active:scale-95" style={{ backgroundColor: theme.accentColor, color: theme.background }}>
            GOT IT!
        </button>
      </Modal>

      <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="SETTINGS" titleIcon={<SettingsIcon />} theme={theme}>
          <div className="space-y-6">
              <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Difficulty</label>
                  <div className="flex gap-2 bg-black/20 p-1 rounded-lg">
                      {(Object.keys(DIFFICULTIES) as Difficulty[]).map(d => (
                          <button key={d} onClick={() => { setDifficulty(d); resetGame(); }} className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${difficulty === d ? 'bg-white/10 shadow' : 'opacity-50'}`} style={{ color: difficulty === d ? theme.accentColor : theme.textColor }}>
                              {d}
                          </button>
                      ))}
                  </div>
                  <p className="text-[10px] mt-1 opacity-50 text-center" style={{color: theme.textColor}}>Changing difficulty restarts game</p>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Audio</label>
                <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-xs mb-1" style={{color: theme.textColor}}><span>Music</span><span>{musicVolume}%</span></div>
                        <input type="range" min="0" max="100" value={musicVolume} onChange={(e) => setMusicVolume(Number(e.target.value))} className="w-full h-2 bg-black/30 rounded-lg appearance-none cursor-pointer" style={{ accentColor: theme.accentColor }}/>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1" style={{color: theme.textColor}}><span>SFX</span><span>{sfxVolume}%</span></div>
                        <input type="range" min="0" max="100" value={sfxVolume} onChange={(e) => setSfxVolume(Number(e.target.value))} className="w-full h-2 bg-black/30 rounded-lg appearance-none cursor-pointer" style={{ accentColor: theme.accentColor }}/>
                      </div>
                </div>
              </div>
              <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Theme</label>
                  <div className="grid grid-cols-2 gap-2">
                      {THEMES.map((t, i) => (
                          <button key={t.name} onClick={() => setCurrentThemeIndex(i)} className={`p-2 text-xs rounded border transition-all ${currentThemeIndex === i ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-100'}`} style={{ backgroundColor: t.boardBackground, borderColor: t.gridLines, color: t.textColor }}>
                              {t.name}
                          </button>
                      ))}
                  </div>
              </div>
              <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Controls</label>
                  <div className="flex gap-2 bg-black/20 p-1 rounded-lg">
                      <button onClick={() => setControlMode('buttons')} className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${controlMode === 'buttons' ? 'bg-white/10 shadow' : 'opacity-50'}`} style={{ color: controlMode === 'buttons' ? theme.accentColor : theme.textColor }}>
                          Buttons
                      </button>
                      <button onClick={() => setControlMode('slider')} className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${controlMode === 'slider' ? 'bg-white/10 shadow' : 'opacity-50'}`} style={{ color: controlMode === 'slider' ? theme.accentColor : theme.textColor }}>
                          Slider
                      </button>
                  </div>
              </div>
          </div>
          <button onClick={() => setShowSettings(false)} className="w-full mt-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-transform active:scale-95" style={{ backgroundColor: theme.accentColor, color: theme.background }}>
              Resume
          </button>
      </Modal>
    </div>
  );
};
