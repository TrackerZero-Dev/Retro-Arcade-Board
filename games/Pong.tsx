
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { audioService } from '../services/audioService';
import { THEMES } from '../constants';
import { Difficulty, Theme } from '../types';
import { Modal } from '../components/Modal';

// --- Icons ---
const HomeIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg> );
const PauseIcon = () => ( <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg> );
const PlayIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg> );
const RestartIcon = () => ( <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg> );
const SettingsIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg> );
const ThemeIcon = () => ( <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg> );
const QuestionMarkIcon = ({ size = 24 }: { size?: number }) => ( <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg> );

// --- Constants ---
const GAME_COORDS = { width: 100, height: 100 };
const PADDLE_WIDTH = 20;
const PADDLE_HEIGHT = 3;
const BALL_SIZE = 3;
const WIN_SCORE = 10;
const MAX_BOUNCE_ANGLE_RAD = (4 * Math.PI) / 12; // 60 degrees

const PONG_DIFFICULTIES: Record<Difficulty, { ballSpeed: number, aiSpeed: number, maxSpeed: number }> = {
  'Easy': { ballSpeed: 0.6, aiSpeed: 0.4, maxSpeed: 1.0 },
  'Medium': { ballSpeed: 0.9, aiSpeed: 0.6, maxSpeed: 1.5 },
  'Hard': { ballSpeed: 1.3, aiSpeed: 0.95, maxSpeed: 2.0 },
};

interface PongProps {
  onBack: () => void;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  width: number;
  height: number;
  lifespan: number;
  color: string;
  shape: 'square' | 'circle';
  sizeDecay: number;
  vyBonus: number;
}
interface Shockwave {
  id: number;
  x: number;
  y: number;
  lifespan: number;
  color: string;
  type: 'ring' | 'square';
}

export const Pong: React.FC<PongProps> = ({ onBack }) => {
  // --- State ---
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'paused' | 'gameover'>('idle');
  const [score, setScore] = useState({ player: 0, ai: 0 });
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [highScores, setHighScores] = useLocalStorage<Record<Difficulty, number>>('pongHighScores', {'Easy': 0, 'Medium': 0, 'Hard': 0});
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [musicVolume, setMusicVolume] = useState(30);
  const [sfxVolume, setSfxVolume] = useState(40);
  const [currentThemeIndex, setCurrentThemeIndex] = useState(0);

  // --- Refs ---
  const gameLoopRef = useRef<number>();
  const ballRef = useRef({ x: 50, y: 50, vx: 0, vy: 0 });
  const paddlesRef = useRef({ player: 40, ai: 40 }); // Left position (0-80)
  const lastTimeRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const keysDown = useRef(new Set<string>());
  const isScoringRef = useRef(false);
  const screenShakeRef = useRef({ intensity: 0 });
  
  // DOM & Canvas Refs for direct manipulation
  const ballElemRef = useRef<HTMLDivElement>(null);
  const playerPaddleElemRef = useRef<HTMLDivElement>(null);
  const aiPaddleElemRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);


  const theme = THEMES[currentThemeIndex];
  const diffConfig = PONG_DIFFICULTIES[difficulty];
  const highScore = highScores[difficulty] ?? 0;

  // --- Audio Init ---
  useEffect(() => {
    audioService.init();
    return () => audioService.stopMusic();
  }, []);

  useEffect(() => { audioService.setTheme(theme.name); }, [theme.name]);
  useEffect(() => { audioService.setVolumes(musicVolume, sfxVolume); }, [musicVolume, sfxVolume]);
  
  useEffect(() => {
    if (gameState === 'playing' && !showSettings && !showTutorial) audioService.startMusic();
    else audioService.stopMusic();
  }, [gameState, showSettings, showTutorial]);

  // --- Game Logic ---
  const createHitEffect = useCallback((x: number, y: number, isCritical: boolean, color: string) => {
    const newParticles: Particle[] = [];
    const count = isCritical ? 40 : 15;
    
    // --- Thematic Effect Properties ---
    let baseSpeed = isCritical ? 0.6 : 0.3;
    let particleShape: 'square' | 'circle' = 'circle';
    let particleColors = [color];
    let shockwaveType: 'ring' | 'square' = 'ring';
    let shockwaveColor = color;
    let sizeDecay = 0.98;
    let vyBonus = 0; // For floaty particles

    switch (theme.name) {
      case 'Cyberpunk':
        particleShape = 'square';
        baseSpeed = isCritical ? 0.8 : 0.4;
        particleColors = [theme.accentColor, theme.pieces.T, '#ffffff'];
        shockwaveType = 'square';
        shockwaveColor = theme.accentColor;
        break;
      case 'Retro Handheld':
        baseSpeed = isCritical ? 0.4 : 0.2;
        particleShape = 'square';
        particleColors = [theme.textColor];
        shockwaveType = 'square';
        shockwaveColor = theme.textColor;
        sizeDecay = 1; // No size decay for blocky pixels
        break;
      case 'Vaporwave':
        particleColors = [theme.pieces.I, theme.pieces.J, theme.accentColor, theme.pieces.T];
        shockwaveType = 'ring';
        shockwaveColor = theme.pieces.T;
        vyBonus = -0.01; // Make them float up
        break;
      case 'Dark Mode':
        particleColors = [theme.textColor, '#aaaaaa'];
        shockwaveType = 'ring';
        shockwaveColor = theme.textColor;
        sizeDecay = 0.95; // Faster decay
        break;
    }
    // --- End Thematic Properties ---

    for (let i = 0; i < count; i++) {
        const angle = Math.random() * 2 * Math.PI;
        const speed = Math.random() * baseSpeed + 0.1;
        const size = Math.random() * (isCritical ? (theme.name === 'Retro Handheld' ? 5 : 3) : 2) + 1;
        
        const isGlitchTrail = theme.name === 'Cyberpunk' && isCritical && Math.random() > 0.8;
        
        newParticles.push({
            id: Math.random(),
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: size,
            width: isGlitchTrail ? size * 4 : size,
            height: isGlitchTrail ? size * 0.5 : size,
            lifespan: isCritical ? 40 : 25,
            color: particleColors[Math.floor(Math.random() * particleColors.length)],
            shape: particleShape,
            sizeDecay,
            vyBonus
        });
    }
    particlesRef.current.push(...newParticles);

    if(isCritical) {
        screenShakeRef.current.intensity = 5;
        shockwavesRef.current.push({ 
          id: Math.random(), 
          x, y, 
          lifespan: 20, 
          color: shockwaveColor, 
          type: shockwaveType 
        });
        audioService.playSound('pongCriticalHit');
    } else {
        audioService.playSound('pongHit');
    }
  }, [theme]);

  const resetBall = useCallback((winner?: 'player' | 'ai') => {
    ballRef.current.x = 50 - (BALL_SIZE / 2);
    ballRef.current.y = 50 - ((BALL_SIZE * 0.75) / 2);
    
    const angle = (Math.random() * Math.PI / 2) - (Math.PI / 4); // -45 to 45 degrees
    const speed = diffConfig.ballSpeed;
    
    ballRef.current.vx = speed * Math.sin(angle);
    ballRef.current.vy = speed * Math.cos(angle) * (winner === 'player' ? -1 : 1);
  }, [diffConfig.ballSpeed]);

  const resetGame = useCallback((start = false) => {
    setScore({ player: 0, ai: 0 });
    ballRef.current = { x: 50, y: 50, vx: 0, vy: 0 };
    paddlesRef.current = { player: 40, ai: 40 };
    particlesRef.current = [];
    shockwavesRef.current = [];
    setGameState(start ? 'playing' : 'idle');
    if (start) {
        setTimeout(() => resetBall(), 500);
    }
  }, [resetBall]);

  const updatePhysics = (dt: number) => {
    if (isScoringRef.current) return;
    
    const delta = Math.min(dt, 30); 
    const speedMultiplier = delta / 16.66;

    const PADDLE_KEY_SPEED = 1.2;
    if (keysDown.current.has('ArrowLeft')) {
        paddlesRef.current.player -= PADDLE_KEY_SPEED * speedMultiplier;
    }
    if (keysDown.current.has('ArrowRight')) {
        paddlesRef.current.player += PADDLE_KEY_SPEED * speedMultiplier;
    }
    paddlesRef.current.player = Math.max(0, Math.min(GAME_COORDS.width - PADDLE_WIDTH, paddlesRef.current.player));

    const ball = ballRef.current;
    const paddles = paddlesRef.current;

    ball.x += ball.vx * speedMultiplier;
    ball.y += ball.vy * speedMultiplier;

    if (ball.x <= 0) {
        ball.x = 0;
        ball.vx *= -1;
        audioService.playSound('pongWall');
    } else if (ball.x >= GAME_COORDS.width - BALL_SIZE) {
        ball.x = GAME_COORDS.width - BALL_SIZE;
        ball.vx *= -1;
        audioService.playSound('pongWall');
    }

    const playerY = 95;
    if (ball.y + BALL_SIZE >= playerY && ball.y < playerY + PADDLE_HEIGHT && ball.vy > 0) {
        if (ball.x + BALL_SIZE >= paddles.player && ball.x <= paddles.player + PADDLE_WIDTH) {
            const paddleCenter = paddles.player + PADDLE_WIDTH / 2;
            const hitPoint = (ball.x + BALL_SIZE / 2) - paddleCenter;
            const normalizedHitPoint = hitPoint / (PADDLE_WIDTH / 2);

            const isCritical = Math.abs(normalizedHitPoint) > 0.6;
            createHitEffect(ball.x + BALL_SIZE / 2, ball.y + BALL_SIZE, isCritical, theme.accentColor);

            const bounceAngle = normalizedHitPoint * MAX_BOUNCE_ANGLE_RAD;

            let currentSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
            let newSpeed = Math.min(currentSpeed * 1.05, diffConfig.maxSpeed);

            ball.vx = newSpeed * Math.sin(bounceAngle);
            ball.vy = -newSpeed * Math.cos(bounceAngle);
        }
    }

    const aiY = 5;
    if (ball.y <= aiY + PADDLE_HEIGHT && ball.y > aiY && ball.vy < 0) {
        if (ball.x + BALL_SIZE >= paddles.ai && ball.x <= paddles.ai + PADDLE_WIDTH) {
             const paddleCenter = paddles.ai + PADDLE_WIDTH / 2;
             const hitPoint = (ball.x + BALL_SIZE / 2) - paddleCenter;
             const normalizedHitPoint = hitPoint / (PADDLE_WIDTH / 2);

             const isCritical = Math.abs(normalizedHitPoint) > 0.6;
             createHitEffect(ball.x + BALL_SIZE / 2, ball.y, isCritical, theme.pieces.J);

             const bounceAngle = normalizedHitPoint * MAX_BOUNCE_ANGLE_RAD;

             let currentSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
             let newSpeed = Math.min(currentSpeed * 1.05, diffConfig.maxSpeed);
             
             ball.vx = newSpeed * Math.sin(bounceAngle);
             ball.vy = newSpeed * Math.cos(bounceAngle);
        }
    }

    if (ball.y > 105) {
        isScoringRef.current = true;
        setScore(s => {
            const newScore = { ...s, ai: s.ai + 1 };
            if (newScore.ai >= WIN_SCORE) {
                audioService.playSound('gameOver');
                setGameState('gameover');
                isScoringRef.current = false;
            } else {
                audioService.playSound('drop');
                ballRef.current = { x: 50, y: 50, vx: 0, vy: 0 };
                setTimeout(() => {
                    resetBall('ai');
                    isScoringRef.current = false;
                }, 1000);
            }
            return newScore;
        });
    } else if (ball.y < -5) {
        isScoringRef.current = true;
        setScore(s => {
            const newScore = { ...s, player: s.player + 1 };
            if (newScore.player >= WIN_SCORE) {
                 audioService.playSound('levelUp');
                 setGameState('gameover');
                 if (newScore.player > highScore) {
                     setHighScores(prev => ({...prev, [difficulty]: newScore.player }));
                 }
                 isScoringRef.current = false;
            } else {
                 audioService.playSound('scorePoint');
                 ballRef.current = { x: 50, y: 50, vx: 0, vy: 0 };
                 setTimeout(() => {
                    resetBall('player');
                    isScoringRef.current = false;
                 }, 1000);
            }
            return newScore;
        });
    }

    const aiCenter = paddles.ai + PADDLE_WIDTH / 2;
    const ballCenter = ball.x + BALL_SIZE / 2;
    const targetOffset = (Math.random() - 0.5) * 10; // make AI slightly less perfect
    if (aiCenter < ballCenter + targetOffset - 5) {
        paddles.ai += diffConfig.aiSpeed * speedMultiplier;
    } else if (aiCenter > ballCenter + targetOffset + 5) {
        paddles.ai -= diffConfig.aiSpeed * speedMultiplier;
    }
    paddles.ai = Math.max(0, Math.min(GAME_COORDS.width - PADDLE_WIDTH, paddles.ai));
  };

  const updateEffects = (dt: number) => {
    const delta = Math.min(dt, 30); 
    const speedMultiplier = delta / 16.66;
    
    const updatedParticles = particlesRef.current.map(p => ({
        ...p,
        x: p.x + p.vx * speedMultiplier,
        y: p.y + p.vy * speedMultiplier,
        vy: p.vy + (0.01 + p.vyBonus) * speedMultiplier,
        lifespan: p.lifespan - 1,
        size: p.size * p.sizeDecay,
        width: p.width * p.sizeDecay,
        height: p.height * p.sizeDecay,
    }));
    particlesRef.current = updatedParticles.filter(p => p.lifespan > 0);

    const updatedShockwaves = shockwavesRef.current.map(sw => ({ ...sw, lifespan: sw.lifespan - 1 }));
    shockwavesRef.current = updatedShockwaves.filter(sw => sw.lifespan > 0);
    
    if (screenShakeRef.current.intensity > 0.1) {
        screenShakeRef.current.intensity *= 0.9;
    } else {
        screenShakeRef.current.intensity = 0;
    }
  };

  const renderLoop = useCallback(() => {
     if (ballElemRef.current) {
         ballElemRef.current.style.transform = `translate(${ballRef.current.x}cqw, ${ballRef.current.y}cqh)`;
     }
     if (playerPaddleElemRef.current) {
         playerPaddleElemRef.current.style.transform = `translateX(${paddlesRef.current.player}cqw)`;
     }
     if (aiPaddleElemRef.current) {
         aiPaddleElemRef.current.style.transform = `translateX(${paddlesRef.current.ai}cqw)`;
     }
     if (containerRef.current) {
         const intensity = screenShakeRef.current.intensity;
         if (intensity > 0) {
             const x = (Math.random() - 0.5) * intensity;
             const y = (Math.random() - 0.5) * intensity;
             containerRef.current.style.transform = `translate(${x}px, ${y}px)`;
         } else {
             containerRef.current.style.transform = 'translate(0, 0)';
         }
     }
  }, []);

  const drawEffects = useCallback(() => {
    const ctx = ctxRef.current;
    const container = containerRef.current;
    if (!ctx || !container) return;

    const { width, height } = container.getBoundingClientRect();
    ctx.clearRect(0, 0, width, height);

    for (const p of particlesRef.current) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.lifespan / 40;
        const drawX = (p.x / GAME_COORDS.width) * width;
        const drawY = (p.y / GAME_COORDS.height) * height;
        
        const drawWidth = (p.width / GAME_COORDS.width) * width;
        const drawHeight = (p.height / GAME_COORDS.width) * width;
        
        if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(drawX, drawY, drawWidth / 2, 0, 2 * Math.PI);
            ctx.fill();
        } else {
            ctx.fillRect(drawX - drawWidth / 2, drawY - drawHeight / 2, drawWidth, drawHeight);
        }
    }

    for (const sw of shockwavesRef.current) {
        const progress = (20 - sw.lifespan) / 20;
        const size = (progress * 50 / GAME_COORDS.width) * width;
        const drawX = (sw.x / GAME_COORDS.width) * width;
        const drawY = (sw.y / GAME_COORDS.height) * height;

        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = Math.max(0, sw.lifespan / 20);

        if (sw.type === 'ring') {
            ctx.beginPath();
            ctx.arc(drawX, drawY, size / 2, 0, 2 * Math.PI);
            ctx.stroke();
        } else {
            ctx.strokeRect(drawX - size / 2, drawY - size / 2, size, size);
        }

        if (theme.name === 'Cyberpunk' && sw.type === 'square') {
            ctx.shadowColor = sw.color;
            ctx.shadowBlur = 15;
            ctx.strokeRect(drawX - size / 2, drawY - size / 2, size, size);
            ctx.shadowBlur = 0;
        }
    }
    ctx.globalAlpha = 1;
  }, [theme.name]);

  const gameLoop = useCallback((timestamp: number) => {
    if (lastTimeRef.current === 0) lastTimeRef.current = timestamp;
    const dt = timestamp - lastTimeRef.current;
    lastTimeRef.current = timestamp;

    if (gameState === 'playing' && !showSettings && !showTutorial) {
        updatePhysics(dt);
    }
    updateEffects(dt);
    renderLoop();
    drawEffects();

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, showSettings, showTutorial, updatePhysics, renderLoop, drawEffects]);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    ctxRef.current = canvas.getContext('2d');
    
    const resizeObserver = new ResizeObserver(entries => {
        for (let entry of entries) {
            const { width, height } = entry.contentRect;
            canvas.width = width;
            canvas.height = height;
        }
    });

    resizeObserver.observe(container);

    return () => {
        if (container) {
            resizeObserver.unobserve(container);
        }
    };
}, []);

  useEffect(() => {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
      return () => {
          if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
      }
  }, [gameLoop]);

  const movePaddle = (xPercent: number) => {
      if (gameState !== 'playing') return;
      let newPos = xPercent - PADDLE_WIDTH / 2;
      newPos = Math.max(0, Math.min(100 - PADDLE_WIDTH, newPos));
      paddlesRef.current.player = newPos;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
      if (!containerRef.current || gameState !== 'playing') return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const xPercent = (x / rect.width) * 100;
      movePaddle(xPercent);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
      if (!containerRef.current || gameState !== 'playing') return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.touches[0].clientX - rect.left;
      const xPercent = (x / rect.width) * 100;
      movePaddle(xPercent);
  };
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (showSettings || showTutorial) return;
        
        if (gameState === 'idle' || gameState === 'gameover') {
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                resetGame(true);
            }
            return;
        }

        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
            setGameState(gs => gs === 'playing' ? 'paused' : 'playing');
        }

        if (gameState === 'playing') {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
                keysDown.current.add(e.key);
            }
        }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            keysDown.current.delete(e.key);
        }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        keysDown.current.clear();
    };
  }, [gameState, showSettings, showTutorial, resetGame]);


  return (
    <div className="h-[100dvh] w-full flex flex-col landscape:flex-row items-stretch justify-center transition-colors duration-500 overflow-hidden touch-none select-none p-2 md:p-4"
         style={{ backgroundColor: theme.background, color: theme.textColor }}>
      
      {/* LANDSCAPE LEFT COLUMN (Hidden in Portrait) */}
      <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 gap-6 z-10">
        <div className="flex items-center justify-between w-full max-w-[240px]">
            <button onClick={onBack} className="p-2 rounded-lg hover:bg-white/10 border-2 border-transparent hover:border-white/10" aria-label="Back"><HomeIcon /></button>
            <h1 className="text-3xl font-black italic" style={{color: theme.accentColor}}>PONG</h1>
        </div>
        <div className="flex gap-2 w-full max-w-[240px] justify-center">
               <button onClick={() => { if (gameState === 'playing') setGameState('paused'); setShowTutorial(true); }} className="p-2 rounded-lg hover:bg-white/10"><QuestionMarkIcon /></button>
               <button onClick={() => setCurrentThemeIndex(i => (i + 1) % THEMES.length)} className="p-2 rounded-lg hover:bg-white/10" style={{color: theme.accentColor}}><ThemeIcon /></button>
               <button onClick={() => { if (gameState === 'playing') setGameState('paused'); setShowSettings(true); }} className="p-2 rounded-lg hover:bg-white/10"><SettingsIcon /></button>
        </div>
        <div className="w-full max-w-[240px] text-center bg-black/20 p-4 rounded-xl border border-white/10">
            <p className="text-sm font-bold opacity-80 mb-2">SCORE</p>
            <div className="flex items-center justify-center gap-4 text-5xl font-mono">
                <span style={{color: theme.pieces.J}}>{score.ai}</span>
                <span className="opacity-50 text-3xl">-</span>
                <span style={{color: theme.accentColor}}>{score.player}</span>
            </div>
            <p className="text-xs mt-2 opacity-50">FIRST TO {WIN_SCORE} WINS</p>
        </div>
      </div>

      {/* PORTRAIT HEADER (Hidden in Landscape) */}
      <div className="landscape:hidden w-full shrink-0 flex flex-col gap-2 px-2 pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <button onClick={onBack} aria-label="Back" className="p-2 rounded-lg bg-black/20"><HomeIcon /></button>
                <h1 className="text-2xl font-black italic" style={{color: theme.accentColor}}>PONG</h1>
            </div>
            <div className="flex gap-2">
               <button onClick={() => { if (gameState === 'playing') setGameState('paused'); setShowTutorial(true); }} className="p-2 rounded-lg bg-black/20"><QuestionMarkIcon /></button>
               <button onClick={() => setCurrentThemeIndex(i => (i + 1) % THEMES.length)} className="p-2 rounded-lg bg-black/20" style={{color: theme.accentColor}}><ThemeIcon /></button>
               <button onClick={() => { if (gameState === 'playing') setGameState('paused'); setShowSettings(true); }} className="p-2 rounded-lg bg-black/20"><SettingsIcon /></button>
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 text-3xl font-mono p-2 rounded-lg bg-black/20 border border-white/10">
                <span style={{color: theme.pieces.J}}>{score.ai}</span>
                <span className="opacity-50 text-xl">-</span>
                <span style={{color: theme.accentColor}}>{score.player}</span>
          </div>
      </div>

      {/* CENTER COLUMN (Board) */}
      <div className="flex-grow landscape:flex-grow-0 landscape:basis-1/2 w-full flex items-center justify-center min-h-0 p-2">
        <div 
          ref={containerRef}
          className="relative w-full max-h-full aspect-[3/4] rounded-xl border-2 overflow-hidden shadow-2xl cursor-none"
          style={{ 
              borderColor: theme.accentColor, 
              backgroundColor: theme.boardBackground,
              containerType: 'size' 
          }}
          onPointerMove={handlePointerMove}
          onTouchMove={handleTouchMove}
        >
          <div className="absolute top-1/2 left-0 w-full border-t-2 border-dashed opacity-20" style={{ borderColor: theme.gridLines }} />
          
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

          <div ref={aiPaddleElemRef} className="absolute top-[5%] left-0 rounded-full z-10" style={{ width: `${PADDLE_WIDTH}%`, height: `${PADDLE_HEIGHT}%`, backgroundColor: theme.pieces.J, boxShadow: `0 0 10px ${theme.pieces.J}` }} />
          <div ref={playerPaddleElemRef} className="absolute top-[95%] left-0 rounded-full z-10" style={{ width: `${PADDLE_WIDTH}%`, height: `${PADDLE_HEIGHT}%`, backgroundColor: theme.accentColor, boxShadow: `0 0 10px ${theme.accentColor}` }} />
          <div ref={ballElemRef} className="absolute top-0 left-0 rounded-full z-10" style={{ width: `${BALL_SIZE}cqw`, height: `${BALL_SIZE}cqw`, backgroundColor: theme.textColor, boxShadow: `0 0 8px ${theme.textColor}` }} />
          
          {gameState === 'idle' && ( <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-30"><button onClick={(e) => {e.stopPropagation(); resetGame(true);}} className="px-8 py-3 rounded-full font-bold shadow-lg hover:scale-105 transition" style={{backgroundColor: theme.accentColor, color: theme.background}}>START</button></div> )}
          {gameState === 'gameover' && ( <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-30"><h2 className="text-5xl font-black italic mb-2" style={{ color: score.player >= WIN_SCORE ? theme.accentColor : '#ef4444' }}>{score.player >= WIN_SCORE ? 'YOU WIN!' : 'GAME OVER'}</h2><button onClick={(e) => {e.stopPropagation(); resetGame(true);}} className="px-8 py-3 rounded-full font-bold shadow-lg hover:scale-105 transition flex items-center gap-2" style={{backgroundColor: theme.textColor, color: theme.background}}><RestartIcon /> REPLAY</button></div> )}
          {(gameState === 'paused' || showSettings || showTutorial) && gameState !== 'idle' && gameState !== 'gameover' &&( <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-30"><button onClick={(e) => {e.stopPropagation(); setShowSettings(false); setShowTutorial(false); setGameState('playing');}} className="w-20 h-20 rounded-full bg-white/90 flex items-center justify-center shadow-xl hover:scale-110 transition" style={{ color: theme.background }}><PlayIcon /></button></div> )}
          {gameState === 'playing' && !showSettings && !showTutorial && ( <button onClick={(e) => {e.stopPropagation(); setGameState('paused');}} className="absolute top-4 right-4 p-2 bg-black/20 rounded-full hover:bg-black/40 text-white/50 hover:text-white transition-colors z-20"><PauseIcon /></button> )}
        </div>
      </div>
      
      {/* LANDSCAPE RIGHT COLUMN (Hidden in Portrait) */}
      <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 gap-4 z-10">
        <div className="w-full max-w-[240px] p-4 rounded-xl bg-black/20 border border-white/10">
            <h3 className="text-xs font-bold tracking-wider mb-2 opacity-60">CONTROLS</h3>
            <ul className="text-xs space-y-2 opacity-80 font-mono">
                <li className="flex justify-between"><span>Move</span> <span>Mouse / Touch</span></li>
                <li className="flex justify-between"><span>Move</span> <span>← →</span></li>
                <li className="flex justify-between"><span>Pause</span> <span>P / Esc</span></li>
            </ul>
        </div>
      </div>

      <Modal isOpen={showTutorial} onClose={() => setShowTutorial(false)} title="HOW TO PLAY" titleIcon={<QuestionMarkIcon />} theme={theme}>
         <div className="space-y-4 text-sm" style={{color: theme.textColor}}>
             <p>Use your Mouse, Touch, or the Left/Right Arrow Keys to move your paddle. Defend your goal at the bottom!</p>
             <p>First to {WIN_SCORE} points wins.</p>
         </div>
         <button onClick={() => setShowTutorial(false)} className="w-full mt-6 py-3 rounded-lg font-bold" style={{ backgroundColor: theme.accentColor, color: theme.background }}>GOT IT</button>
      </Modal>

      <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="SETTINGS" titleIcon={<SettingsIcon />} theme={theme}>
        <div className="space-y-6">
            <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-70" style={{color: theme.textColor}}>Difficulty</label>
                <div className="flex gap-2 bg-black/20 p-1 rounded-lg">
                    {(Object.keys(PONG_DIFFICULTIES) as Difficulty[]).map(d => (
                        <button key={d} onClick={() => { setDifficulty(d); resetGame(); }} className={`flex-1 py-2 rounded-md text-xs font-bold transition-colors ${difficulty === d ? 'bg-white/10 shadow' : 'opacity-50'}`} style={{ color: difficulty === d ? theme.accentColor : theme.textColor }}>{d}</button>
                    ))}
                </div>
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
        <button onClick={() => setShowSettings(false)} className="w-full mt-6 py-3 rounded-lg font-bold uppercase tracking-wider" style={{ backgroundColor: theme.accentColor, color: theme.background }}>CLOSE</button>
      </Modal>
    </div>
  );
};
