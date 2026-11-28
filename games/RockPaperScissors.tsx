
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { audioService } from '../services/audioService';
import { THEMES } from '../constants';
import { Difficulty } from '../types';
import { Modal } from '../components/Modal';

// --- Icons ---
const HomeIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg> );
const RestartIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg> );
const SettingsIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33-1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg> );
const ThemeIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg> );
const QuestionMarkIcon = ({ size = 24 }: { size?: number }) => ( <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg> );

const RockIcon = () => (
  <svg viewBox="0 0 24 24" className="w-full h-full">
    <polygon points="12,2 20,7 22,15 16,22 8,22 2,15 4,7" fill="currentColor" fillOpacity="0.2" />
    <polygon points="12,2 20,7 22,15 16,22 8,22 2,15 4,7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    <polyline points="12,2 10,11 2,15" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    <polyline points="20,7 10,11 8,22" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    <polyline points="10,11 22,15" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
  </svg>
);

const PaperIcon = () => (
  <svg viewBox="0 0 24 24" className="w-full h-full">
    <path d="M6 2h8l6 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" fill="currentColor" fillOpacity="0.2" />
    <path d="M6 2h8l6 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    <polyline points="14,2 14,8 20,8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    <line x1="9" y1="13" x2="15" y2="13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <line x1="9" y1="17" x2="15" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const ScissorsIcon = () => (
  <svg viewBox="0 0 24 24" className="w-full h-full">
    <circle cx="6" cy="18" r="3" fill="currentColor" fillOpacity="0.2" />
    <circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="18" cy="18" r="3" fill="currentColor" fillOpacity="0.2" />
    <circle cx="18" cy="18" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M8.2 16.1L12 12L19 4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15.8 16.1L12 12L5 4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
  </svg>
);

// --- Types ---
type Move = 'rock' | 'paper' | 'scissors';
type Result = 'win' | 'lose' | 'draw' | null;

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    color: string;
    size: number;
    type: 'dust' | 'confetti' | 'spark';
}

export const RockPaperScissors: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    // --- State ---
    const [playerMove, setPlayerMove] = useState<Move | null>(null);
    const [aiMove, setAiMove] = useState<Move | null>(null);
    const [result, setResult] = useState<Result>(null);
    const [streak, setStreak] = useState(0);
    const [bestStreak, setBestStreak] = useLocalStorage<number>('rpsBestStreak', 0);
    const [history, setHistory] = useState<{p: Move, a: Move, r: Result}[]>([]);
    
    // AI tracking (Hard Mode)
    const [playerMoveHistory, setPlayerMoveHistory] = useState<Move[]>([]);

    // Settings
    const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
    const [showSettings, setShowSettings] = useState(false);
    const [showTutorial, setShowTutorial] = useState(false);
    const [musicVolume, setMusicVolume] = useState(30);
    const [sfxVolume, setSfxVolume] = useState(40);
    const [currentThemeIndex, setCurrentThemeIndex] = useState(0);

    // --- Refs ---
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const particlesRef = useRef<Particle[]>([]);
    const requestRef = useRef<number>();
    const gameStatusRef = useRef<'idle' | 'revealing'>('idle');

    const theme = THEMES[currentThemeIndex];

    // --- Logic ---
    const moves: Move[] = ['rock', 'paper', 'scissors'];
    
    const getAiMove = (): Move => {
        if (difficulty === 'Easy') {
            return moves[Math.floor(Math.random() * 3)];
        } 
        else if (difficulty === 'Medium') {
            // Counter last move (Simple heuristic: assume player repeats)
            if (playerMoveHistory.length > 0) {
                const last = playerMoveHistory[playerMoveHistory.length - 1];
                // Play the counter to what defeated the player last time? 
                // Let's assume player repeats: beat their last move.
                if (last === 'rock') return 'paper';
                if (last === 'paper') return 'scissors';
                if (last === 'scissors') return 'rock';
            }
            return moves[Math.floor(Math.random() * 3)];
        } 
        else { // Hard - Pattern Matching
            if (playerMoveHistory.length < 2) return moves[Math.floor(Math.random() * 3)];
            
            const lastMove = playerMoveHistory[playerMoveHistory.length - 1];
            // Count what usually follows the last move
            const counts = { rock: 0, paper: 0, scissors: 0 };
            for(let i = 0; i < playerMoveHistory.length - 1; i++) {
                if (playerMoveHistory[i] === lastMove) {
                    counts[playerMoveHistory[i+1]]++;
                }
            }
            
            // Predict player's likely next move
            let predicted: Move = moves[Math.floor(Math.random() * 3)];
            if (counts.rock > counts.paper && counts.rock > counts.scissors) predicted = 'rock';
            else if (counts.paper > counts.rock && counts.paper > counts.scissors) predicted = 'paper';
            else if (counts.scissors > counts.rock && counts.scissors > counts.paper) predicted = 'scissors';
            
            // Counter the prediction
            if (predicted === 'rock') return 'paper';
            if (predicted === 'paper') return 'scissors';
            return 'rock';
        }
    };

    const determineResult = (p: Move, a: Move): Result => {
        if (p === a) return 'draw';
        if ((p === 'rock' && a === 'scissors') || 
            (p === 'paper' && a === 'rock') || 
            (p === 'scissors' && a === 'paper')) {
            return 'win';
        }
        return 'lose';
    };

    const playHand = (move: Move) => {
        if (gameStatusRef.current === 'revealing') return;
        
        audioService.playSound('rpsShoot');
        gameStatusRef.current = 'revealing';
        
        const ai = getAiMove();
        const res = determineResult(move, ai);

        setPlayerMove(move);
        setAiMove(null); // Hide AI initially
        setResult(null);
        
        // Animation Sequence
        setTimeout(() => {
             setAiMove(ai);
             setResult(res);
             
             // Update Stats
             if (res === 'win') {
                 setStreak(s => {
                     const newS = s + 1;
                     if (newS > bestStreak) setBestStreak(newS);
                     return newS;
                 });
                 audioService.playSound('rpsWin');
                 createParticles('win', move);
             } else if (res === 'lose') {
                 setStreak(0);
                 audioService.playSound('rpsLose');
             } else {
                 audioService.playSound('rpsDraw');
             }
             
             setHistory(h => [{p: move, a: ai, r: res}, ...h].slice(0, 5));
             setPlayerMoveHistory(prev => [...prev, move]);
             gameStatusRef.current = 'idle';

        }, 600);
    };

    // --- Canvas Effects ---
    const createParticles = (type: 'win' | 'draw', move: Move) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const count = 40;
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 5 + 2;
            
            let pColor = theme.accentColor;
            let pType: 'dust' | 'confetti' | 'spark' = 'confetti';

            if (move === 'rock') { pType = 'dust'; pColor = '#a8a29e'; } // Grey dust
            if (move === 'paper') { pType = 'confetti'; pColor = ['#ef4444', '#3b82f6', '#eab308'][Math.floor(Math.random()*3)]; }
            if (move === 'scissors') { pType = 'spark'; pColor = '#fbbf24'; }

            particlesRef.current.push({
                x: centerX,
                y: centerY,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                color: pColor,
                size: Math.random() * 5 + 2,
                type: pType
            });
        }
    };

    const updateCanvas = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        particlesRef.current.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.02;
            
            if (p.type === 'dust') p.vy += 0.1; // Gravity
            if (p.type === 'confetti') { 
                p.vx *= 0.95; 
                p.vy += 0.05; 
                p.x += Math.sin(p.y * 0.1) * 0.5; // Flutter
            }

            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            
            if (p.type === 'spark') {
                ctx.beginPath();
                ctx.moveTo(p.x, p.y - p.size);
                ctx.lineTo(p.x + p.size, p.y);
                ctx.lineTo(p.x, p.y + p.size);
                ctx.lineTo(p.x - p.size, p.y);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        });

        particlesRef.current = particlesRef.current.filter(p => p.life > 0);
        requestRef.current = requestAnimationFrame(updateCanvas);
    }, []);

    useEffect(() => {
        requestRef.current = requestAnimationFrame(updateCanvas);
        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [updateCanvas]);

    // Audio & Theme Sync
    useEffect(() => {
        audioService.init();
        return () => audioService.stopMusic();
    }, []);
    
    useEffect(() => { audioService.setTheme(theme.name) }, [theme.name]);
    useEffect(() => { audioService.setVolumes(musicVolume, sfxVolume); }, [musicVolume, sfxVolume]);
    useEffect(() => {
        // Play music constantly for this game as it's turn based
        if (!showSettings && !showTutorial) audioService.startMusic();
        else audioService.stopMusic();
    }, [showSettings, showTutorial]);


    const getMoveIcon = (m: Move) => {
        switch(m) {
            case 'rock': return <RockIcon />;
            case 'paper': return <PaperIcon />;
            case 'scissors': return <ScissorsIcon />;
        }
    };

    return (
        <div className="h-[100dvh] w-full flex flex-col landscape:flex-row items-stretch justify-center transition-colors duration-500 overflow-hidden touch-none select-none p-2 md:p-4"
             style={{ backgroundColor: theme.background, color: theme.textColor }}>
             
             {/* LEFT COLUMN */}
             <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 gap-6 z-10">
                 <div className="flex items-center justify-between w-full max-w-[240px]">
                    <button onClick={onBack} className="p-2 rounded-lg hover:bg-white/10"><HomeIcon/></button>
                    <h1 className="text-2xl font-black italic" style={{color: theme.accentColor}}>R.P.S.</h1>
                 </div>
                 <div className="flex gap-2 w-full max-w-[240px] justify-center">
                     <button onClick={() => setShowTutorial(true)} className="p-2 rounded-lg hover:bg-white/10"><QuestionMarkIcon/></button>
                     <button onClick={() => setCurrentThemeIndex(i => (i + 1) % THEMES.length)} className="p-2 rounded-lg hover:bg-white/10" style={{color: theme.accentColor}}><ThemeIcon/></button>
                     <button onClick={() => setShowSettings(true)} className="p-2 rounded-lg hover:bg-white/10"><SettingsIcon/></button>
                 </div>
                 <div className="w-full max-w-[240px] bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.accentColor }}>
                    <p className="text-xs font-bold opacity-70">STREAK</p>
                    <p className="text-4xl font-retro">{streak}</p>
                 </div>
                 <div className="w-full max-w-[240px] bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.textColor + '50' }}>
                    <p className="text-xs font-bold opacity-70">BEST STREAK</p>
                    <p className="text-4xl font-retro">{bestStreak}</p>
                 </div>
             </div>

             {/* PORTRAIT HEADER */}
             <header className="flex landscape:hidden items-center justify-between mb-2 px-2 pt-2 shrink-0">
                <div className="flex items-center gap-2">
                    <button onClick={onBack} className="p-2 rounded-lg hover:bg-white/10"><HomeIcon/></button>
                    <h1 className="text-xl font-black italic" style={{ color: theme.accentColor }}>R.P.S.</h1>
                </div>
                <div className="flex items-center gap-2">
                     <div className="text-center px-2 rounded bg-black/20"><span className="text-[10px]">STREAK</span> <span className="font-bold">{streak}</span></div>
                     <button onClick={() => setShowSettings(true)} className="p-2 rounded-lg hover:bg-white/10"><SettingsIcon/></button>
                </div>
             </header>

             {/* CENTER COLUMN (Arena) */}
             <div className="flex-grow landscape:flex-grow-0 landscape:basis-1/2 w-full flex flex-col items-center justify-center min-h-0 p-2">
                 <div className="relative w-full max-w-lg aspect-[3/4] rounded-xl shadow-2xl border-4 flex flex-col overflow-hidden bg-black/10" style={{ borderColor: theme.boardBackground }}>
                     <canvas ref={canvasRef} width={400} height={500} className="absolute inset-0 w-full h-full pointer-events-none z-20" />

                     {/* AI Area */}
                     <div className="flex-1 flex items-center justify-center relative border-b-2 border-dashed p-4" style={{ borderColor: theme.gridLines }}>
                         <div className={`w-32 h-32 rounded-full flex items-center justify-center transition-transform duration-500 ${gameStatusRef.current === 'revealing' ? 'scale-110 animate-pulse' : ''}`}
                              style={{ backgroundColor: theme.boardBackground, color: theme.accentColor }}>
                             {aiMove ? getMoveIcon(aiMove) : <span className="text-6xl font-black opacity-20">?</span>}
                         </div>
                         <span className="absolute top-2 right-2 text-xs font-bold opacity-50">OPPONENT ({difficulty})</span>
                     </div>

                     {/* Result Message Area */}
                     <div className="h-16 flex items-center justify-center z-30" style={{ backgroundColor: theme.boardBackground }}>
                         {result ? (
                             <span className="text-3xl font-black italic animate-bounce" style={{ color: result === 'win' ? theme.accentColor : result === 'lose' ? '#ef4444' : theme.textColor }}>
                                 {result === 'win' ? 'VICTORY' : result === 'lose' ? 'DEFEAT' : 'DRAW'}
                             </span>
                         ) : (
                             <span className="text-sm font-mono opacity-50 animate-pulse">CHOOSE YOUR WEAPON</span>
                         )}
                     </div>

                     {/* Player Area */}
                     <div className="flex-1 flex flex-col items-center justify-center p-4 gap-6 relative">
                          {/* Current Selection Display if hidden */}
                          <div className={`absolute top-4 w-24 h-24 rounded-full flex items-center justify-center opacity-20 pointer-events-none transition-all duration-300 ${playerMove ? 'scale-100 opacity-100 -translate-y-8' : 'scale-0'}`} style={{ color: theme.accentColor }}>
                              {playerMove && getMoveIcon(playerMove)}
                          </div>

                          <div className="flex gap-4 z-30 mt-auto mb-4">
                                {moves.map(m => (
                                    <button 
                                        key={m}
                                        onClick={() => playHand(m)}
                                        disabled={gameStatusRef.current === 'revealing'}
                                        className={`
                                            w-20 h-20 md:w-24 md:h-24 rounded-xl flex items-center justify-center 
                                            transition-all duration-200 active:scale-95 hover:scale-105 shadow-lg border-b-4
                                            ${playerMove === m && gameStatusRef.current === 'revealing' ? 'ring-4 ring-white scale-110' : ''}
                                        `}
                                        style={{ 
                                            backgroundColor: theme.accentColor, 
                                            color: theme.background,
                                            borderColor: 'rgba(0,0,0,0.2)',
                                            opacity: gameStatusRef.current === 'revealing' && playerMove !== m ? 0.5 : 1
                                        }}
                                    >
                                        <div className="w-12 h-12 md:w-16 md:h-16 pointer-events-none">
                                            {getMoveIcon(m)}
                                        </div>
                                    </button>
                                ))}
                          </div>
                          <span className="text-xs font-bold opacity-50">YOU</span>
                     </div>
                 </div>
             </div>

             {/* RIGHT COLUMN (History) */}
             <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 shrink-0 z-10">
                <div className="bg-black/20 p-4 rounded-xl border border-white/10 max-w-[240px] w-full h-[300px] overflow-hidden flex flex-col">
                     <h3 className="font-bold mb-4 opacity-80 tracking-widest text-center border-b border-white/10 pb-2">HISTORY</h3>
                     <div className="flex-1 flex flex-col gap-2">
                         {history.map((h, i) => (
                             <div key={i} className="flex items-center justify-between text-xs opacity-80 bg-black/10 p-2 rounded">
                                 <div className="w-6 h-6" style={{ color: theme.accentColor }}>{getMoveIcon(h.p)}</div>
                                 <span className={`font-bold ${h.r === 'win' ? 'text-green-400' : h.r === 'lose' ? 'text-red-400' : ''}`}>
                                     {h.r === 'win' ? '>' : h.r === 'lose' ? '<' : '='}
                                 </span>
                                 <div className="w-6 h-6 opacity-50">{h.a ? getMoveIcon(h.a) : '?'}</div>
                             </div>
                         ))}
                         {history.length === 0 && <p className="text-center text-xs opacity-30 mt-10">No matches yet</p>}
                     </div>
                 </div>
             </div>
             
             {/* PORTRAIT FOOTER */}
             <footer className="flex landscape:hidden items-center justify-center gap-4 mt-2 w-full pb-2 shrink-0">
                <button onClick={() => setShowTutorial(true)} className="p-3 rounded-lg hover:bg-white/10"><QuestionMarkIcon/></button>
                <button onClick={() => setCurrentThemeIndex(i => (i + 1) % THEMES.length)} className="p-3 rounded-lg hover:bg-white/10" style={{color: theme.accentColor}}><ThemeIcon/></button>
            </footer>

             <Modal isOpen={showTutorial} onClose={() => setShowTutorial(false)} title="HOW TO PLAY" theme={theme} titleIcon={<QuestionMarkIcon/>}>
                <div className="space-y-4 text-center">
                    <div className="flex justify-center gap-4 text-2xl font-black">
                         <span style={{color: theme.accentColor}}>ROCK</span>
                         <span>&gt;</span>
                         <span style={{color: theme.accentColor}}>SCISSORS</span>
                    </div>
                    <div className="flex justify-center gap-4 text-2xl font-black">
                         <span style={{color: theme.accentColor}}>SCISSORS</span>
                         <span>&gt;</span>
                         <span style={{color: theme.accentColor}}>PAPER</span>
                    </div>
                    <div className="flex justify-center gap-4 text-2xl font-black">
                         <span style={{color: theme.accentColor}}>PAPER</span>
                         <span>&gt;</span>
                         <span style={{color: theme.accentColor}}>ROCK</span>
                    </div>
                    <p className="opacity-80 text-sm mt-4">Try to build the longest win streak against the AI!</p>
                </div>
                <button onClick={() => setShowTutorial(false)} className="w-full mt-6 py-3 rounded-lg font-bold" style={{ backgroundColor: theme.accentColor, color: theme.background }}>GOT IT!</button>
            </Modal>

            <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="SETTINGS" theme={theme} titleIcon={<SettingsIcon/>}>
                 <div className="space-y-6">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70">Difficulty</label>
                        <div className="flex gap-2 bg-black/20 p-1 rounded-lg">
                            {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map(d => (
                                <button key={d} onClick={() => { setDifficulty(d); setStreak(0); }} className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${difficulty === d ? 'bg-white/10 shadow' : 'opacity-50'}`} style={{ color: difficulty === d ? theme.accentColor : theme.textColor }}>{d}</button>
                            ))}
                        </div>
                        <p className="text-[10px] mt-1 opacity-50 text-center">Hard mode adapts to your patterns</p>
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
