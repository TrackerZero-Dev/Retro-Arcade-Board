
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { audioService } from '../services/audioService';
import { THEMES } from '../constants';
import { Difficulty, Theme } from '../types';
import { Modal } from '../components/Modal';

// --- Icons ---
const HomeIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg> );
const RestartIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg> );
const SettingsIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33-1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg> );
const ThemeIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg> );
const QuestionMarkIcon = ({ size = 24 }: { size?: number }) => ( <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg> );


// --- Game Constants & Types ---
const GRID_SIZE = 4;
interface Tile { id: number; value: number; }
type Cell = Tile | null;
type Board = Cell[][];
type GameStatus = 'idle' | 'playing' | 'won' | 'gameover';

// --- Game Logic Helpers ---
let tileIdCounter = 1;
const createTile = (value: number): Tile => ({ id: tileIdCounter++, value });

const createEmptyBoard = (): Board => Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));

const getRandomEmptyCell = (board: Board): { r: number, c: number } | null => {
    const emptyCells: {r: number, c: number}[] = [];
    board.forEach((row, r) => row.forEach((cell, c) => {
        if (!cell) emptyCells.push({ r, c });
    }));
    if (emptyCells.length === 0) return null;
    return emptyCells[Math.floor(Math.random() * emptyCells.length)];
};

const addRandomTile = (board: Board, difficulty: Difficulty): Board => {
    const newBoard = board.map(row => [...row]);
    const cellPos = getRandomEmptyCell(newBoard);
    if (cellPos) {
        let value = 2;
        if (difficulty === 'Medium' && Math.random() > 0.9) value = 4;
        if (difficulty === 'Hard' && Math.random() > 0.75) value = 4;
        newBoard[cellPos.r][cellPos.c] = createTile(value);
    }
    return newBoard;
};

// --- Movement Logic ---
const slide = (row: Cell[]): Cell[] => {
    const filtered = row.filter(cell => cell);
    const newRow: Cell[] = Array(GRID_SIZE).fill(null);
    filtered.forEach((cell, index) => { newRow[index] = cell; });
    return newRow;
};

const merge = (row: Cell[], onMerge: (value: number) => void): Cell[] => {
    const newRow = [...row];
    for (let i = 0; i < GRID_SIZE - 1; i++) {
        if (newRow[i] && newRow[i]?.value === newRow[i+1]?.value) {
            const newValue = newRow[i]!.value * 2;
            newRow[i] = createTile(newValue);
            newRow[i+1] = null;
            onMerge(newValue);
        }
    }
    return newRow;
};

const rotateBoard = (board: Board): Board => {
    const newBoard = createEmptyBoard();
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            newBoard[r][c] = board[GRID_SIZE - 1 - c][r];
        }
    }
    return newBoard;
};

const moveBoard = (board: Board, direction: 'left' | 'right' | 'up' | 'down', onMerge: (v: number) => void) => {
    let newBoard = board.map(row => [...row]);
    let rotatedBoard = newBoard;
    let rotations = 0;
    
    if (direction === 'up') { rotatedBoard = rotateBoard(newBoard); rotations = 1; }
    if (direction === 'right') { rotatedBoard = rotateBoard(rotateBoard(newBoard)); rotations = 2; }
    if (direction === 'down') { rotatedBoard = rotateBoard(rotateBoard(rotateBoard(newBoard))); rotations = 3; }

    const movedBoard = rotatedBoard.map(row => {
        const slided = slide(row);
        const merged = merge(slided, onMerge);
        return slide(merged);
    });

    let finalBoard = movedBoard;
    for (let i = 0; i < (4 - rotations) % 4; i++) {
        finalBoard = rotateBoard(finalBoard);
    }
    return finalBoard;
};

const boardsAreEqual = (b1: Board, b2: Board) => JSON.stringify(b1) === JSON.stringify(b2);

const canMove = (board: Board): boolean => {
    for (const dir of ['up', 'down', 'left', 'right'] as const) {
        const newBoard = moveBoard(board, dir, () => {});
        if (!boardsAreEqual(board, newBoard)) return true;
    }
    return false;
};

// --- Tile Styling ---
const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    hex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
        ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16),
          }
        : null;
};

const getTileStyles = (theme: Theme, value: number): React.CSSProperties => {
    const fontSize = value < 128 ? '5.0cqw' : value < 1024 ? '4.2cqw' : '3.2cqw';

    if (theme.name === 'Retro Handheld') {
        return { 
            background: theme.boardBackground, 
            color: theme.textColor, 
            border: `3px solid ${theme.textColor}`, 
            boxShadow: `inset 0 0 0 3px ${theme.boardBackground}`,
            fontSize,
            fontWeight: 'bold'
        };
    }

    let background: string | undefined = theme.accentColor;
    let color: string | undefined = theme.background;
    let boxShadow: string | undefined = 'none';
    let border: string | undefined = 'none';

    const cyberpunk = {
        2:    { bg: '#e0f2fe', color: '#0f172a', border: `2px solid ${theme.accentColor}` },
        4:    { bg: '#bae6fd', color: '#0f172a', border: `2px solid ${theme.accentColor}` },
        8:    { bg: '#0ea5e9', color: '#ffffff', shadow: '0 0 10px #0ea5e9' },
        16:   { bg: '#0284c7', color: '#ffffff', shadow: '0 0 10px #0284c7' },
        32:   { bg: '#7e22ce', color: '#f3e8ff' },
        64:   { bg: '#a21caf', color: '#fae8ff' },
        128:  { bg: '#be185d', color: '#fdf2f8' },
        256:  { bg: '#e11d48', color: '#fff1f2' },
        512:  { bg: '#f59e0b', color: '#18181b' },
        1024: { bg: '#fbbf24', color: '#18181b', shadow: '0 0 15px #fbbf24' },
        2048: { bg: '#fde047', color: '#18181b', shadow: '0 0 20px #fde047, inset 0 0 5px #fff' },
        4096: { bg: '#84cc16', color: '#18181b', shadow: '0 0 25px #84cc16, inset 0 0 5px #fff' },
        8192: { bg: '#22d3ee', color: '#18181b', shadow: '0 0 30px #22d3ee, inset 0 0 10px #fff' },
    };

    const vaporwave = {
        2:    { bg: '#f0f9ff', color: '#2e1065', border: `2px solid ${theme.accentColor}` },
        4:    { bg: '#e9d5ff', color: '#2e1065', border: `2px solid ${theme.accentColor}` },
        8:    { bg: '#c084fc', color: '#ffffff' },
        16:   { bg: '#a855f7', color: '#ffffff' },
        32:   { bg: '#f0abfc', color: '#2e1065' },
        64:   { bg: '#f472b6', color: '#2e1065' },
        128:  { bg: '#fb7185', color: '#2e1065' },
        256:  { bg: '#fca5a5', color: '#2e1065' },
        512:  { bg: 'linear-gradient(45deg, #fde047, #fca5a5)', color: '#2e1065' },
        1024: { bg: 'linear-gradient(45deg, #86efac, #67e8f9)', color: '#2e1065' },
        2048: { bg: 'linear-gradient(45deg, #f472b6, #c084fc)', color: '#f5d0fe', shadow: '0 0 20px #f472b6' },
        4096: { bg: 'linear-gradient(45deg, #c084fc, #67e8f9)', color: '#f5d0fe', shadow: '0 0 25px #c084fc' },
        8192: { bg: 'linear-gradient(45deg, #fde047, #67e8f9)', color: '#2e1065', shadow: '0 0 30px #fde047' },
    };

    const darkMode = {
        2:    { bg: '#d1d5db', color: '#111827' }, 
        4:    { bg: '#9ca3af', color: '#111827' }, 
        8:    { bg: '#f59e0b', color: '#ffffff' }, 
        16:   { bg: '#f97316', color: '#ffffff' },
        32:   { bg: '#ef4444', color: '#ffffff' },
        64:   { bg: '#ec4899', color: '#ffffff' },
        128:  { bg: '#8b5cf6', color: '#ffffff' },
        256:  { bg: '#3b82f6', color: '#ffffff' },
        512:  { bg: '#10b981', color: '#ffffff' },
        1024: { bg: '#14b8a6', color: '#ffffff', shadow: '0 0 15px #14b8a6' },
        2048: { bg: '#ffffff', color: '#111', shadow: '0 0 20px #fff' },
        4096: { bg: '#ffffff', color: '#111', shadow: '0 0 25px #fff' },
        8192: { bg: '#ffffff', color: '#111', shadow: '0 0 30px #fff, inset 0 0 10px #60a5fa' },
    };

    let styleMap: any;
    switch (theme.name) {
        case 'Cyberpunk': styleMap = cyberpunk; break;
        case 'Vaporwave': styleMap = vaporwave; break;
        case 'Dark Mode': styleMap = darkMode; break;
        default: styleMap = null; 
    }

    if (styleMap && styleMap[value]) {
        background = styleMap[value].bg;
        color = styleMap[value].color;
        boxShadow = styleMap[value].shadow || 'none';
        border = styleMap[value].border || 'none';
    } else if (styleMap === null) {
        const logValue = Math.log2(value) - 1;
        const rgb = hexToRgb(theme.accentColor);
        const opacities = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0]; 

        if (rgb) {
            const effectiveOpacity = opacities[Math.min(logValue, 5)] ?? 1.0;
            background = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${effectiveOpacity})`;
            color = theme.background;
            border = `1px solid ${theme.accentColor}`;
        } else {
            background = theme.accentColor;
            color = theme.background;
        }
        
        if (value >= 1024) {
            boxShadow = `0 0 ${5 + logValue * 2}px ${theme.accentColor}`;
        }
    }
    
    return { background, color, boxShadow, fontSize, border, fontWeight: 'bold' };
};


// --- Component ---
export const Twenty48: React.FC<{onBack: () => void}> = ({ onBack }) => {
    const [board, setBoard] = useState<Board>(createEmptyBoard());
    const [score, setScore] = useState(0);
    const [status, setStatus] = useState<GameStatus>('idle');
    const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
    const [highScores, setHighScores] = useLocalStorage<Record<Difficulty, number>>('2048HighScores', {'Easy': 0, 'Medium': 0, 'Hard': 0});
    const [showSettings, setShowSettings] = useState(false);
    const [showTutorial, setShowTutorial] = useState(false);
    const [musicVolume, setMusicVolume] = useState(30);
    const [sfxVolume, setSfxVolume] = useState(40);
    const [currentThemeIndex, setCurrentThemeIndex] = useState(0);

    const touchStartRef = useRef<{x: number, y: number} | null>(null);

    const theme = THEMES[currentThemeIndex];
    const highScore = highScores[difficulty] ?? 0;

    const flatTiles = React.useMemo(() => {
        const tiles: (Tile & { r: number, c: number })[] = [];
        board.forEach((row, r) => row.forEach((cell, c) => {
            if (cell) tiles.push({ ...cell, r, c });
        }));
        return tiles;
    }, [board]);

    const startGame = useCallback(() => {
        tileIdCounter = 1;
        const boardWithTwoTiles = addRandomTile(addRandomTile(createEmptyBoard(), difficulty), difficulty);
        setBoard(boardWithTwoTiles);
        setScore(0);
        setStatus('playing');
        audioService.init();
        audioService.setVolumes(musicVolume, sfxVolume);
        audioService.startMusic();
    }, [difficulty, musicVolume, sfxVolume]);
    
    const handleMove = useCallback((direction: 'up' | 'down' | 'left' | 'right') => {
        if (status !== 'playing') return;

        let newScore = score;
        const onMerge = (value: number) => {
            newScore += value;
            audioService.playSound('merge');
        };

        const newBoard = moveBoard(board, direction, onMerge);

        if (!boardsAreEqual(board, newBoard)) {
            const boardWithNewTile = addRandomTile(newBoard, difficulty);
            setBoard(boardWithNewTile);
            setScore(newScore);
            audioService.playSound('spawn');

            if (boardWithNewTile.flat().some(t => t?.value === 2048) && status !== 'won') {
                setStatus('won');
                audioService.playSound('levelUp');
            } else if (!canMove(boardWithNewTile)) {
                setStatus('gameover');
                audioService.playSound('gameOver');
                if (newScore > highScore) {
                    setHighScores(prev => ({ ...prev, [difficulty]: newScore }));
                }
            }
        }
    }, [board, score, status, difficulty, highScore, setHighScores]);
    
    const toggleTheme = useCallback(() => {
        setCurrentThemeIndex(prev => (prev + 1) % THEMES.length);
    }, []);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (showSettings || showTutorial) return;
            if (status === 'idle' || status === 'gameover') {
                if(e.key === ' ' || e.key === 'Enter') startGame();
                return;
            }
            if (status === 'won' && (e.key === ' ' || e.key === 'Enter')) {
                setStatus('playing'); 
                return;
            }
            switch (e.key) {
                case 'ArrowUp': handleMove('up'); break;
                case 'ArrowDown': handleMove('down'); break;
                case 'ArrowLeft': handleMove('left'); break;
                case 'ArrowRight': handleMove('right'); break;
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleMove, status, showSettings, showTutorial, startGame]);

    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (!touchStartRef.current) return;
        const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
        const dy = e.changedTouches[0].clientY - touchStartRef.current.y;

        if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
            if (Math.abs(dx) > Math.abs(dy)) {
                handleMove(dx > 0 ? 'right' : 'left');
            } else {
                handleMove(dy > 0 ? 'up' : 'down');
            }
        }
        touchStartRef.current = null;
    };
    
    useEffect(() => { audioService.setTheme(theme.name) }, [theme.name]);
    useEffect(() => { audioService.setVolumes(musicVolume, sfxVolume) }, [musicVolume, sfxVolume]);
    useEffect(() => {
        if (status === 'playing' || status === 'won') audioService.startMusic();
        else audioService.stopMusic();
        return () => audioService.stopMusic();
    }, [status]);
    
    return (
        <div className="h-[100dvh] w-full flex flex-col landscape:flex-row items-stretch justify-center transition-colors duration-500 overflow-hidden touch-none select-none p-2 md:p-4" 
             style={{ backgroundColor: theme.background, color: theme.textColor }}>
            
            {/* LANDSCAPE LEFT COLUMN (Hidden in Portrait) */}
            <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 gap-6 shrink-0 z-10">
                {/* Header Row inside Left Col */}
                <div className="flex items-center justify-between w-full max-w-[240px]">
                    <button onClick={onBack} className="p-2 rounded-lg hover:bg-white/10"><HomeIcon/></button>
                    <h1 className="text-4xl font-black italic" style={{color: theme.accentColor}}>2048</h1>
                </div>
                
                {/* Icons Row */}
                <div className="flex gap-2 w-full max-w-[240px] justify-center">
                     <button onClick={() => setShowTutorial(true)} className="p-2 rounded-lg hover:bg-white/10"><QuestionMarkIcon/></button>
                     <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-white/10" style={{color: theme.accentColor}}><ThemeIcon/></button>
                     <button onClick={() => setShowSettings(true)} className="p-2 rounded-lg hover:bg-white/10"><SettingsIcon/></button>
                </div>

                {/* Scores */}
                <div className="w-full max-w-[240px] bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{borderColor: theme.accentColor}}>
                    <p className="text-xs font-bold opacity-70">SCORE</p>
                    <p className="text-4xl font-bold">{score}</p>
                </div>
                 <div className="w-full max-w-[240px] bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{borderColor: theme.textColor + '50'}}>
                    <p className="text-xs font-bold opacity-70">BEST</p>
                    <p className="text-4xl font-bold">{highScore}</p>
                </div>

                <button onClick={startGame} className="w-full max-w-[240px] py-3 rounded-xl bg-white/10 hover:bg-white/20 font-bold flex items-center justify-center gap-2 border border-white/20">
                    <RestartIcon/> New Game
                </button>
            </div>

            {/* PORTRAIT HEADER (Hidden in Landscape) */}
            <header className="flex landscape:hidden items-center justify-between mb-4 w-full max-w-lg px-2 pt-2 shrink-0">
                <div className="flex items-center gap-2">
                    <button onClick={onBack} className="p-2 rounded-lg hover:bg-white/10"><HomeIcon/></button>
                    <h1 className="text-3xl md:text-5xl font-black italic" style={{ color: theme.accentColor }}>2048</h1>
                </div>
                <div className="flex items-center gap-2">
                    <div className="text-center p-2 rounded-lg bg-black/20"><div className="text-xs opacity-70">SCORE</div><div className="font-bold text-lg">{score}</div></div>
                    <div className="text-center p-2 rounded-lg bg-black/20"><div className="text-xs opacity-70">BEST</div><div className="font-bold text-lg">{highScore}</div></div>
                </div>
            </header>

            {/* CENTER COLUMN (Board) */}
            <div className="flex-grow landscape:flex-grow-0 landscape:basis-1/2 w-full flex items-center justify-center min-h-0 p-2">
                <div 
                    className="relative rounded-lg aspect-square w-full max-w-lg max-h-full shadow-2xl" 
                    style={{ backgroundColor: theme.boardBackground, padding: '10px', containerType: 'inline-size' }}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                >
                    {Array.from({ length: 16 }).map((_, i) => {
                        const r = Math.floor(i / 4);
                        const c = i % 4;
                        return (
                            <div key={i} 
                                className="absolute rounded-md"
                                style={{ 
                                    width: 'calc(25% - 10px)',
                                    height: 'calc(25% - 10px)',
                                    backgroundColor: theme.gridLines,
                                    top: '10px',
                                    left: '10px',
                                    transform: `translate(calc(${c} * (100% + 5px)), calc(${r} * (100% + 5px)))`,
                                }}
                            />
                        );
                    })}
                    
                    {flatTiles.map(tile => (
                        <div key={tile.id} className="absolute flex items-center justify-center font-black rounded-md transition-all duration-200 z-10"
                                style={{
                                    width: 'calc(25% - 10px)',
                                    height: 'calc(25% - 10px)',
                                    transform: `translate(calc(${tile.c} * (100% + 5px)), calc(${tile.r} * (100% + 5px)))`,
                                    top: '10px', 
                                    left: '10px',
                                    ...getTileStyles(theme, tile.value)
                                }}
                        >
                            {tile.value}
                        </div>
                    ))}
                    
                    {status !== 'playing' && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm rounded-lg text-center z-20 p-4">
                            {status === 'idle' && <>
                                <h2 className="text-4xl font-black mb-4">Ready to slide?</h2>
                                <button onClick={startGame} className="px-8 py-3 rounded-full font-bold shadow-lg" style={{backgroundColor: theme.accentColor, color: theme.background}}>START GAME</button>
                            </>}
                            {status === 'gameover' && <>
                                <h2 className="text-4xl font-black text-red-500 mb-2">GAME OVER</h2>
                                <button onClick={startGame} className="px-6 py-3 mt-4 rounded-full font-bold shadow-lg flex items-center gap-2" style={{backgroundColor: theme.textColor, color: theme.background}}><RestartIcon /> TRY AGAIN</button>
                            </>}
                            {status === 'won' && <>
                                <h2 className="text-4xl font-black mb-2" style={{color: theme.accentColor}}>YOU WIN!</h2>
                                <p className="mb-4">You reached 2048! Keep playing to get a higher score.</p>
                                <button onClick={() => setStatus('playing')} className="px-8 py-3 rounded-full font-bold shadow-lg" style={{backgroundColor: theme.accentColor, color: theme.background}}>CONTINUE</button>
                            </>}
                        </div>
                    )}
                </div>
            </div>

            {/* RIGHT COLUMN (Hidden in Portrait) */}
            <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 shrink-0 z-10">
                 <div className="bg-black/20 p-6 rounded-xl border border-white/10 max-w-[240px] w-full text-center">
                     <h3 className="font-bold mb-4 opacity-80 tracking-widest">CONTROLS</h3>
                     <ul className="text-sm space-y-3 opacity-70 font-mono">
                         <li className="flex justify-between border-b border-white/5 pb-1"><span>Move</span> <span>Arrows</span></li>
                         <li className="flex justify-between border-b border-white/5 pb-1"><span>Move</span> <span>Swipe</span></li>
                         <li className="flex justify-between border-b border-white/5 pb-1"><span>Restart</span> <span>Space</span></li>
                     </ul>
                 </div>
            </div>

            {/* PORTRAIT FOOTER (Hidden in Landscape) */}
            <footer className="flex landscape:hidden items-center justify-center gap-4 mt-4 w-full pb-4 shrink-0">
                <button onClick={() => setShowTutorial(true)} className="p-3 rounded-lg hover:bg-white/10" aria-label="How to Play"><QuestionMarkIcon/></button>
                <button onClick={toggleTheme} className="p-3 rounded-lg hover:bg-white/10" style={{color: theme.accentColor}} aria-label="Change Theme"><ThemeIcon/></button>
                <button onClick={startGame} className="p-3 rounded-lg hover:bg-white/10" aria-label="Restart Game"><RestartIcon/></button>
                <button onClick={() => setShowSettings(true)} className="p-3 rounded-lg hover:bg-white/10" aria-label="Settings"><SettingsIcon/></button>
            </footer>

            <Modal isOpen={showTutorial} onClose={() => setShowTutorial(false)} title="HOW TO PLAY 2048" theme={theme} titleIcon={<QuestionMarkIcon/>}>
                <div className="space-y-4">
                    <p>Use your <strong>Arrow Keys</strong> or <strong>Swipe</strong> on the screen to move all tiles in a direction.</p>
                    <p>When two tiles with the same number touch, they <strong>merge into one!</strong></p>
                    <p>A new tile (a 2 or a 4) appears randomly on an empty spot after every move.</p>
                    <p className="font-bold" style={{color: theme.accentColor}}>Combine tiles to reach the 2048 tile to win!</p>
                </div>
                 <button onClick={() => setShowTutorial(false)} className="w-full mt-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-transform active:scale-95" style={{ backgroundColor: theme.accentColor, color: theme.background }}>
                    GOT IT!
                </button>
            </Modal>
            <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="SETTINGS" theme={theme} titleIcon={<SettingsIcon/>}>
                 <div className="space-y-6">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70">Difficulty</label>
                        <div className="flex gap-2 bg-black/20 p-1 rounded-lg">
                            {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map(d => (
                                <button key={d} onClick={() => { setDifficulty(d); startGame(); }} className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${difficulty === d ? 'bg-white/10 shadow' : 'opacity-50'}`} style={{ color: difficulty === d ? theme.accentColor : theme.textColor }}>{d}</button>
                            ))}
                        </div>
                        <p className="text-[10px] mt-1 opacity-50 text-center">Affects the chance of a '4' tile appearing.</p>
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70">Audio</label>
                        <div className="space-y-3">
                            <div>
                                <div className="flex justify-between text-xs mb-1"><span>Music</span><span>{musicVolume}%</span></div>
                                <input type="range" min="0" max="100" value={musicVolume} onChange={e => setMusicVolume(Number(e.target.value))} className="w-full h-2 bg-black/30 rounded-lg appearance-none cursor-pointer" style={{ accentColor: theme.accentColor }}/>
                            </div>
                            <div>
                                <div className="flex justify-between text-xs mb-1"><span>SFX</span><span>{sfxVolume}%</span></div>
                                <input type="range" min="0" max="100" value={sfxVolume} onChange={e => setSfxVolume(Number(e.target.value))} className="w-full h-2 bg-black/30 rounded-lg appearance-none cursor-pointer" style={{ accentColor: theme.accentColor }}/>
                            </div>
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70">Theme</label>
                        <div className="grid grid-cols-2 gap-2">
                            {THEMES.map((t, i) => (<button key={t.name} onClick={() => setCurrentThemeIndex(i)} className={`p-2 text-xs rounded border transition-all ${currentThemeIndex === i ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-100'}`} style={{ backgroundColor: t.boardBackground, borderColor: t.gridLines, color: t.textColor }}>{t.name}</button>))}
                        </div>
                    </div>
                </div>
                <button onClick={() => setShowSettings(false)} className="w-full mt-6 py-3 rounded-lg font-bold uppercase" style={{ backgroundColor: theme.accentColor, color: theme.background }}>CLOSE</button>
            </Modal>
        </div>
    );
};
