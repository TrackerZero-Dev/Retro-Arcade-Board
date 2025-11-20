
import React, { useState, useEffect, useCallback } from 'react';
import { audioService } from '../services/audioService';
import { THEMES } from '../constants';
import { Difficulty, Theme } from '../types';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { Modal } from '../components/Modal';

// --- Icons ---
const HomeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
    <polyline points="9 22 9 12 15 12 15 22"></polyline>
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

const IconX = ({ color }: { color: string }) => (
  <svg viewBox="0 0 52 52" fill="none" stroke={color} strokeWidth="8" className="w-full h-full p-2">
    <path d="M10 10 L42 42 M42 10 L10 42" strokeLinecap="round" />
  </svg>
);

const IconO = ({ color }: { color: string }) => (
  <svg viewBox="0 0 52 52" fill="none" stroke={color} strokeWidth="8" className="w-full h-full p-2">
    <circle cx="26" cy="26" r="16" />
  </svg>
);

// --- Game Logic ---
type Player = 'X' | 'O';
type BoardState = (Player | null)[];

const calculateWinner = (squares: BoardState) => {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
    [0, 4, 8], [2, 4, 6]             // diags
  ];
  for (let i = 0; i < lines.length; i++) {
    const [a, b, c] = lines[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return squares[a];
    }
  }
  if (squares.every(Boolean)) return 'Draw';
  return null;
};

// --- Minimax AI Logic ---
const evaluateBoard = (b: BoardState): number => {
    const winner = calculateWinner(b);
    if (winner === 'O') return 10;
    if (winner === 'X') return -10;
    return 0;
};

const minimax = (board: BoardState, depth: number, isMax: boolean): number => {
    const score = evaluateBoard(board);
    if (score === 10) return score - depth;
    if (score === -10) return score + depth;
    if (board.every(Boolean)) return 0;

    if (isMax) {
        let best = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] === null) {
                const newBoard = [...board];
                newBoard[i] = 'O';
                best = Math.max(best, minimax(newBoard, depth + 1, !isMax));
            }
        }
        return best;
    } else {
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
            if (board[i] === null) {
                const newBoard = [...board];
                newBoard[i] = 'X';
                best = Math.min(best, minimax(newBoard, depth + 1, !isMax));
            }
        }
        return best;
    }
};

const findBestMove = (board: BoardState): number => {
    let bestVal = -Infinity;
    let bestMove = -1;
    for (let i = 0; i < 9; i++) {
        if (board[i] === null) {
            const newBoard = [...board];
            newBoard[i] = 'O';
            const moveVal = minimax(newBoard, 0, false);
            if (moveVal > bestVal) {
                bestMove = i;
                bestVal = moveVal;
            }
        }
    }
    return bestMove;
};

// --- Component ---
type TicTacToeDifficulty = Difficulty | 'Impossible';
type TicTacToeStats = { player: number; ai: number; draws: number };

const initialStats: Record<TicTacToeDifficulty, TicTacToeStats> = {
  'Easy': { player: 0, ai: 0, draws: 0 },
  'Medium': { player: 0, ai: 0, draws: 0 },
  'Hard': { player: 0, ai: 0, draws: 0 },
  'Impossible': { player: 0, ai: 0, draws: 0 },
};

interface TicTacToeProps {
  onBack: () => void;
}

export const TicTacToe: React.FC<TicTacToeProps> = ({ onBack }) => {
  // Game State
  const [board, setBoard] = useState<BoardState>(Array(9).fill(null));
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [status, setStatus] = useState<'idle' | 'playing' | 'win' | 'lose' | 'draw'>('idle');
  
  // Settings State
  const [difficulty, setDifficulty] = useState<TicTacToeDifficulty>('Medium');
  const [allStats, setAllStats] = useLocalStorage('tictactoeStatsPerDifficulty', initialStats);
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [musicVolume, setMusicVolume] = useState(30);
  const [sfxVolume, setSfxVolume] = useState(40);
  const [currentThemeIndex, setCurrentThemeIndex] = useState(0);

  const theme = THEMES[currentThemeIndex];
  const statsForDifficulty = allStats[difficulty] ?? initialStats[difficulty];

  // Theme-specific color overrides
  const isRetro = theme.name === 'Retro Handheld';
  const gridBgColor = isRetro ? theme.gridLines : theme.boardBackground;
  const cellBgColor = isRetro ? theme.boardBackground : theme.gridLines;
  const playerXColor = isRetro ? theme.textColor : theme.accentColor;
  const playerOColor = isRetro ? theme.textColor : theme.textColor;

  // --- Audio ---
  useEffect(() => {
    audioService.init();
    return () => audioService.stopMusic();
  }, []);

  useEffect(() => {
    audioService.setTheme(theme.name);
  }, [theme.name]);

  useEffect(() => {
    audioService.setVolumes(musicVolume, sfxVolume);
  }, [musicVolume, sfxVolume]);

  useEffect(() => {
    if (status === 'playing') {
       audioService.startMusic();
    } else {
       audioService.stopMusic();
    }
  }, [status]);
  
  // --- Game Flow ---
  const startGame = useCallback(() => {
    setBoard(Array(9).fill(null));
    setIsPlayerTurn(true);
    setStatus('playing');
  }, []);

  const handleCellClick = useCallback((index: number) => {
    if (!isPlayerTurn || status !== 'playing' || board[index]) return;
    
    const newBoard = [...board];
    newBoard[index] = 'X';
    setBoard(newBoard);
    setIsPlayerTurn(false);
    audioService.playSound('place');
  }, [isPlayerTurn, status, board]);

  // Check for winner after board updates
  useEffect(() => {
    if (status !== 'playing') return;
    const winner = calculateWinner(board);
    if (winner) {
      if (winner === 'X') {
        setStatus('win');
        setAllStats(s => {
          const current = s[difficulty] ?? { player: 0, ai: 0, draws: 0 };
          return { ...s, [difficulty]: { ...current, player: current.player + 1 } };
        });
        audioService.playSound('levelUp');
      } else if (winner === 'O') {
        setStatus('lose');
        setAllStats(s => {
          const current = s[difficulty] ?? { player: 0, ai: 0, draws: 0 };
          return { ...s, [difficulty]: { ...current, ai: current.ai + 1 } };
        });
        audioService.playSound('gameOver');
      } else {
        setStatus('draw');
        setAllStats(s => {
          const current = s[difficulty] ?? { player: 0, ai: 0, draws: 0 };
          return { ...s, [difficulty]: { ...current, draws: current.draws + 1 } };
        });
        audioService.playSound('clear');
      }
    }
  }, [board, status, setAllStats, difficulty]);
  
  // AI Move
  useEffect(() => {
    if (!isPlayerTurn && status === 'playing') {
      const timeout = setTimeout(() => {
        const emptySquares = board.map((sq, i) => (sq === null ? i : null)).filter(i => i !== null) as number[];
        if (emptySquares.length === 0) return;

        let move = -1;
        // AI Logic
        if (difficulty === 'Impossible') {
            move = findBestMove(board);
        } else if (difficulty === 'Easy') {
          move = emptySquares[Math.floor(Math.random() * emptySquares.length)];
        } else { // Medium & Hard AI
          // 1. Check if AI can win
          for (const i of emptySquares) {
            const boardCopy = [...board];
            boardCopy[i] = 'O';
            if (calculateWinner(boardCopy) === 'O') {
              move = i;
              break;
            }
          }
          // 2. Check if player is about to win and block
          if (move === -1) {
            for (const i of emptySquares) {
              const boardCopy = [...board];
              boardCopy[i] = 'X';
              if (calculateWinner(boardCopy) === 'X') {
                move = i;
                break;
              }
            }
          }
          // 3. Take center
          if (move === -1 && emptySquares.includes(4)) {
            move = 4;
          }
          // 4. Take random corner
          if (move === -1) {
              const corners = [0, 2, 6, 8].filter(i => emptySquares.includes(i));
              if(corners.length > 0) {
                 move = corners[Math.floor(Math.random() * corners.length)];
              }
          }
          // 5. Take random side
          if(move === -1) {
              move = emptySquares[Math.floor(Math.random() * emptySquares.length)];
          }
        }
        
        if (move !== -1) {
            const newBoard = [...board];
            newBoard[move] = 'O';
            setBoard(newBoard);
            setIsPlayerTurn(true);
            audioService.playSound('move');
        }
      }, 500);
      return () => clearTimeout(timeout);
    }
  }, [isPlayerTurn, board, status, difficulty]);

  const getStatusMessage = () => {
      switch(status) {
          case 'playing': return isPlayerTurn ? 'Your Turn (X)' : "AI's Turn (O)";
          case 'win': return "You Win!";
          case 'lose': return "AI Wins!";
          case 'draw': return "It's a Draw!";
          default: return "Tic Tac Toe";
      }
  }

  return (
    <div 
        className="h-[100dvh] w-full flex flex-col landscape:flex-row items-stretch justify-center transition-colors duration-500 overflow-hidden touch-none select-none p-4"
        style={{ backgroundColor: theme.background, color: theme.textColor }}
    >
        {/* LANDSCAPE LEFT COLUMN (Hidden in Portrait) */}
        <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 gap-6 z-10">
            <div className="flex items-center justify-between w-full max-w-[240px]">
                <button onClick={onBack} className="p-2 rounded-lg hover:bg-white/10 border-2 border-transparent hover:border-white/10" aria-label="Back to menu"><HomeIcon /></button>
                <h1 className="text-2xl font-black italic" style={{ color: theme.accentColor }}>TIC TAC TOE</h1>
            </div>
             <div className="flex gap-2 w-full max-w-[240px] justify-center">
                 <button onClick={() => setShowTutorial(true)} className="p-2 rounded-lg hover:bg-white/10" aria-label="How to Play"><QuestionMarkIcon /></button>
                 <button onClick={() => setCurrentThemeIndex(i => (i + 1) % THEMES.length)} className="p-2 rounded-lg hover:bg-white/10" style={{color: theme.accentColor}} aria-label="Change theme"><ThemeIcon /></button>
                 <button onClick={() => setShowSettings(true)} className="p-2 rounded-lg hover:bg-white/10" aria-label="Settings"><SettingsIcon /></button>
            </div>
            <div className="w-full max-w-[240px] bg-black/20 p-4 rounded-xl border border-white/10">
                <p className="text-xs font-bold opacity-50 mb-2">STATS ({difficulty})</p>
                <div className="flex justify-between text-center gap-2">
                    <div>
                        <p className="text-[10px] opacity-50">WIN</p>
                        <p className="text-2xl font-mono" style={{color: theme.accentColor}}>{statsForDifficulty.player}</p>
                    </div>
                    <div>
                        <p className="text-[10px] opacity-50">DRAW</p>
                        <p className="text-2xl font-mono">{statsForDifficulty.draws}</p>
                    </div>
                    <div>
                        <p className="text-[10px] opacity-50">LOSS</p>
                        <p className="text-2xl font-mono text-red-500">{statsForDifficulty.ai}</p>
                    </div>
                </div>
            </div>
        </div>

        {/* PORTRAIT HEADER (Hidden in Landscape) */}
        <div className="landscape:hidden w-full shrink-0 flex flex-col gap-2 pb-4">
             <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <button onClick={onBack} className="p-2 rounded-lg bg-black/20"><HomeIcon /></button>
                    <h1 className="text-2xl font-black italic" style={{ color: theme.accentColor }}>TIC TAC TOE</h1>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => setShowTutorial(true)} className="p-2 rounded-lg bg-black/20"><QuestionMarkIcon /></button>
                    <button onClick={() => setCurrentThemeIndex(i => (i + 1) % THEMES.length)} className="p-2 rounded-lg bg-black/20" style={{color: theme.accentColor}}><ThemeIcon /></button>
                    <button onClick={() => setShowSettings(true)} className="p-2 rounded-lg bg-black/20"><SettingsIcon /></button>
                </div>
             </div>
             <div className="flex justify-center text-center gap-4 bg-black/20 p-2 rounded-lg">
                    <div><span className="text-[10px] opacity-50 block">WIN</span><span className="font-mono font-bold">{statsForDifficulty.player}</span></div>
                    <div><span className="text-[10px] opacity-50 block">DRAW</span><span className="font-mono font-bold">{statsForDifficulty.draws}</span></div>
                    <div><span className="text-[10px] opacity-50 block">LOSS</span><span className="font-mono font-bold">{statsForDifficulty.ai}</span></div>
             </div>
        </div>

        {/* CENTER COLUMN (Board) */}
        <div className="flex-grow landscape:flex-grow-0 landscape:basis-1/2 w-full flex flex-col items-center justify-center relative p-2 min-h-0">
            <div className="w-full max-w-md flex flex-col items-center justify-center relative">
                <div className="h-12 flex items-center justify-center mb-2">
                    <p className="font-bold text-lg tracking-wider transition-opacity duration-300 bg-black/30 px-4 py-1 rounded-full border border-white/10">{getStatusMessage()}</p>
                </div>
                <div className="grid grid-cols-3 grid-rows-3 gap-2 w-full aspect-square shadow-2xl rounded-xl p-2 border-2" style={{ backgroundColor: gridBgColor, borderColor: theme.accentColor }}>
                    {board.map((cell, index) => (
                        <button key={index} onClick={() => handleCellClick(index)} className="flex items-center justify-center rounded-lg transition-all hover:bg-white/5 active:bg-white/10 disabled:cursor-not-allowed relative overflow-hidden" style={{ backgroundColor: cellBgColor }} disabled={!isPlayerTurn || status !== 'playing' || !!cell} aria-label={`Board square ${index + 1}`}>
                            {cell === 'X' && <IconX color={playerXColor} />}
                            {cell === 'O' && <IconO color={playerOColor} />}
                        </button>
                    ))}
                </div>
                {status !== 'playing' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-20 rounded-xl p-4 text-center">
                        {status === 'idle' ? (
                            <>
                            <h2 className="text-4xl font-black italic mb-2 text-white">READY?</h2>
                            <p className="text-sm opacity-70 mb-6">Can you beat the AI?</p>
                            <button onClick={startGame} className="px-8 py-3 font-bold rounded-full hover:scale-105 transition shadow-lg" style={{ backgroundColor: theme.accentColor, color: theme.background }}>START GAME</button>
                            </>
                        ) : (
                            <>
                            <h2 className="text-5xl font-black italic mb-4" style={{color: status === 'win' ? theme.accentColor : status === 'lose' ? '#ef4444' : theme.textColor }}>{getStatusMessage()}</h2>
                            <button onClick={startGame} className="px-6 py-3 font-bold rounded-full hover:scale-105 transition shadow-lg flex items-center gap-2" style={{ backgroundColor: theme.textColor, color: theme.background }}><RestartIcon /> PLAY AGAIN</button>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
       
        {/* LANDSCAPE RIGHT COLUMN (Hidden in Portrait) */}
        <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 gap-4 z-10">
             <div className="w-full max-w-[240px] p-4 rounded-xl bg-black/20 border border-white/10">
                <h3 className="text-xs font-bold tracking-wider mb-2 opacity-60">HOW TO PLAY</h3>
                <p className="text-xs opacity-80 mb-2">Be the first player to get three marks (X) in a row - horizontally, vertically, or diagonally.</p>
                <p className="text-xs opacity-80">You are X. The AI is O.</p>
             </div>
        </div>

      <Modal isOpen={showTutorial} onClose={() => setShowTutorial(false)} title="HOW TO PLAY" titleIcon={<QuestionMarkIcon size={24} />} theme={theme}>
        <div className="space-y-4 text-sm" style={{ color: theme.textColor }}>
            <div>
                <h3 className="font-bold text-lg mb-1" style={{color: theme.accentColor}}>Objective</h3>
                <p className="opacity-80">Be the first player to get three of your marks in a row—horizontally, vertically, or diagonally.</p>
            </div>
            <div>
                <h3 className="font-bold text-lg mb-2" style={{color: theme.accentColor}}>How to Play</h3>
                  <p className="opacity-80">You play as 'X'. On your turn, simply tap or click on any empty square on the grid to place your mark. Then, it's the AI's turn to place an 'O'.</p>
            </div>
            <div>
                <h3 className="font-bold text-lg mb-1" style={{color: theme.accentColor}}>Difficulty</h3>
                <p className="opacity-80">You can change the AI's skill level in the <span className="font-bold">Settings</span> menu. Good luck beating the 'Impossible' mode!</p>
            </div>
        </div>
        <button onClick={() => setShowTutorial(false)} className="w-full mt-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-transform active:scale-95" style={{ backgroundColor: theme.accentColor, color: theme.background }}>I'M READY!</button>
      </Modal>

      <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="SETTINGS" titleIcon={<SettingsIcon />} theme={theme}>
        <div className="space-y-6">
            <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Difficulty</label>
                <div className="flex gap-2 bg-black/20 p-1 rounded-lg">
                    {(['Easy', 'Medium', 'Hard', 'Impossible'] as TicTacToeDifficulty[]).map(d => (
                        <button key={d} onClick={() => { setDifficulty(d); startGame(); }} className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${difficulty === d ? 'bg-white/10 shadow' : 'opacity-50'}`} style={{ color: difficulty === d ? theme.accentColor : theme.textColor }}>{d}</button>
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
                    {THEMES.map((t, i) => (<button key={t.name} onClick={() => setCurrentThemeIndex(i)} className={`p-2 text-xs rounded border transition-all ${currentThemeIndex === i ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-100'}`} style={{ backgroundColor: t.boardBackground, borderColor: t.gridLines, color: t.textColor }}>{t.name}</button>))}
                </div>
            </div>
        </div>
        <button onClick={() => setShowSettings(false)} className="w-full mt-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-transform active:scale-95" style={{ backgroundColor: theme.accentColor, color: theme.background }}>CLOSE</button>
      </Modal>
    </div>
  );
};
