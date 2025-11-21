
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

// --- Constants & Types ---
const GRID_ROWS = 16; // Increased height for more immersion
const GRID_COLS = 12; 
const BUBBLE_RADIUS = 18;
const CELL_WIDTH = BUBBLE_RADIUS * 2;
const ROW_HEIGHT = BUBBLE_RADIUS * 1.732; // sqrt(3) * radius
const GAME_WIDTH = GRID_COLS * CELL_WIDTH + CELL_WIDTH / 2; 
const GAME_HEIGHT = GRID_ROWS * ROW_HEIGHT + 120; // + shooter area

const FIXED_BUBBLE_COLORS = [
    '#ef4444', // Red
    '#22c55e', // Green
    '#3b82f6', // Blue
    '#eab308', // Yellow
    '#a855f7', // Purple
    '#06b6d4', // Cyan
    '#f97316'  // Orange
];

interface BubbleEntity {
    r: number;
    c: number;
    color: string;
    x: number;
    y: number;
    active: boolean;
}

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    color: string;
    size: number;
}

interface FallingBubbleEntity {
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
    rot: number;
    vRot: number;
}

type GameStatus = 'idle' | 'playing' | 'won' | 'gameover';

export const Bubbles: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    // --- State ---
    const [status, setStatus] = useState<GameStatus>('idle');
    const [score, setScore] = useState(0);
    const [highScores, setHighScores] = useLocalStorage<Record<Difficulty, number>>('bubblesHighScores', { 'Easy': 0, 'Medium': 0, 'Hard': 0 });
    const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
    const [showSettings, setShowSettings] = useState(false);
    const [showTutorial, setShowTutorial] = useState(false);
    const [musicVolume, setMusicVolume] = useState(30);
    const [sfxVolume, setSfxVolume] = useState(40);
    const [currentThemeIndex, setCurrentThemeIndex] = useState(0);

    // --- Refs ---
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const requestRef = useRef<number>();
    const gridRef = useRef<(BubbleEntity | null)[][]>([]);
    const shooterRef = useRef({
        angle: -Math.PI / 2, // Pointing up
        x: GAME_WIDTH / 2,
        y: GAME_HEIGHT - 50,
        currentBubble: null as { color: string, x: number, y: number } | null,
        nextBubbleColor: '',
        projectile: null as { x: number, y: number, vx: number, vy: number, color: string } | null,
        isCancelled: false, // New flag for cancellation
    });
    const particlesRef = useRef<Particle[]>([]);
    const fallingBubblesRef = useRef<FallingBubbleEntity[]>([]);
    const isAimingRef = useRef(false);

    const theme = THEMES[currentThemeIndex];
    const highScore = highScores[difficulty] ?? 0;

    // Fixed colors instead of theme based
    const getColors = useCallback(() => {
        const count = difficulty === 'Easy' ? 4 : difficulty === 'Medium' ? 5 : 7;
        return FIXED_BUBBLE_COLORS.slice(0, count);
    }, [difficulty]);

    // Get colors currently present on the board
    const getGridColors = useCallback(() => {
        const colors = new Set<string>();
        gridRef.current.forEach(row => row.forEach(b => {
            if (b) colors.add(b.color);
        }));
        // If grid is empty or we are just starting, return all possible colors
        if (colors.size === 0) return getColors();
        return Array.from(colors);
    }, [getColors]);

    const getNextColorFromGrid = useCallback(() => {
        const available = getGridColors();
        return available[Math.floor(Math.random() * available.length)];
    }, [getGridColors]);

    // --- Helpers ---
    const getBubblePos = (r: number, c: number) => {
        const isEvenRow = r % 2 === 0;
        const x = (c * CELL_WIDTH) + (isEvenRow ? CELL_WIDTH / 2 : CELL_WIDTH);
        const y = (r * ROW_HEIGHT) + BUBBLE_RADIUS;
        return { x, y };
    };

    // Initialize Grid
    const initGrid = useCallback(() => {
        const newGrid: (BubbleEntity | null)[][] = [];
        const startRows = difficulty === 'Easy' ? 4 : difficulty === 'Medium' ? 5 : 6;
        const possibleColors = getColors(); // Use full palette for init

        for (let r = 0; r < GRID_ROWS; r++) {
            const row: (BubbleEntity | null)[] = [];
            const colsInRow = r % 2 === 0 ? GRID_COLS : GRID_COLS - 1;
            
            for (let c = 0; c < colsInRow; c++) {
                if (r < startRows) {
                    const { x, y } = getBubblePos(r, c);
                    row.push({ r, c, color: possibleColors[Math.floor(Math.random() * possibleColors.length)], x, y, active: true });
                } else {
                    row.push(null);
                }
            }
            newGrid.push(row);
        }
        return newGrid;
    }, [difficulty, getColors]);

    const startGame = useCallback(() => {
        gridRef.current = initGrid();
        shooterRef.current.projectile = null;
        shooterRef.current.isCancelled = false;
        // Need to get initial colors after grid is built
        const available = getGridColors(); 
        shooterRef.current.nextBubbleColor = available[Math.floor(Math.random() * available.length)];
        shooterRef.current.currentBubble = {
            color: available[Math.floor(Math.random() * available.length)],
            x: shooterRef.current.x,
            y: shooterRef.current.y
        };
        particlesRef.current = [];
        fallingBubblesRef.current = [];
        setScore(0);
        setStatus('playing');
        
        audioService.init();
        audioService.setVolumes(musicVolume, sfxVolume);
        audioService.startMusic();
    }, [initGrid, getGridColors, musicVolume, sfxVolume]);

    // Explicit cleanup for music on unmount
    useEffect(() => {
        return () => {
            audioService.stopMusic();
        };
    }, []);

    // --- Core Game Logic ---
    
    const shoot = () => {
        if (status !== 'playing' || shooterRef.current.projectile) return;
        if (shooterRef.current.isCancelled) return; // Do not shoot if cancelled
        
        const { angle, x, y, currentBubble } = shooterRef.current;
        if (!currentBubble) return;

        const speed = 15; // Faster shot
        shooterRef.current.projectile = {
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: currentBubble.color
        };
        
        // Prepare next
        shooterRef.current.currentBubble = null;
        audioService.playSound('shoot');
    };

    const getNeighbors = (r: number, c: number) => {
        const neighbors: {r: number, c: number}[] = [];
        const isEven = r % 2 === 0;
        const offsets = [
            { r: 0, c: -1 }, { r: 0, c: 1 }, // Left, Right
            { r: -1, c: isEven ? -1 : 0 }, { r: -1, c: isEven ? 0 : 1 }, // Top Left, Top Right
            { r: 1, c: isEven ? -1 : 0 }, { r: 1, c: isEven ? 0 : 1 }  // Bot Left, Bot Right
        ];

        for (const o of offsets) {
            const nr = r + o.r;
            const nc = c + o.c;
            // Bounds check
            if (nr >= 0 && nr < GRID_ROWS) {
                const cols = nr % 2 === 0 ? GRID_COLS : GRID_COLS - 1;
                if (nc >= 0 && nc < cols) {
                    neighbors.push({ r: nr, c: nc });
                }
            }
        }
        return neighbors;
    };

    const findCluster = (r: number, c: number, color: string, visited: Set<string>, cluster: BubbleEntity[]) => {
        const key = `${r},${c}`;
        if (visited.has(key)) return;
        visited.add(key);

        const bubble = gridRef.current[r][c];
        if (bubble && bubble.color === color) {
            cluster.push(bubble);
            const neighbors = getNeighbors(r, c);
            for (const n of neighbors) {
                findCluster(n.r, n.c, color, visited, cluster);
            }
        }
    };

    const removeFloating = () => {
        const visited = new Set<string>();
        const queue: {r: number, c: number}[] = [];

        // Add top row to queue
        for (let c = 0; c < GRID_COLS; c++) {
            if (gridRef.current[0][c]) {
                queue.push({ r: 0, c });
                visited.add(`0,${c}`);
            }
        }

        // BFS
        let head = 0;
        while(head < queue.length) {
            const {r, c} = queue[head++];
            const neighbors = getNeighbors(r, c);
            for (const n of neighbors) {
                if (gridRef.current[n.r][n.c] && !visited.has(`${n.r},${n.c}`)) {
                    visited.add(`${n.r},${n.c}`);
                    queue.push(n);
                }
            }
        }

        // Remove unvisited - convert to falling bubbles
        let removedCount = 0;
        for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < (r % 2 === 0 ? GRID_COLS : GRID_COLS - 1); c++) {
                if (gridRef.current[r][c] && !visited.has(`${r},${c}`)) {
                    const b = gridRef.current[r][c]!;
                    // Add to falling list instead of exploding
                    fallingBubblesRef.current.push({
                        x: b.x,
                        y: b.y,
                        vx: (Math.random() - 0.5) * 4,
                        vy: -2 - Math.random() * 2, // Initial pop up
                        color: b.color,
                        rot: 0,
                        vRot: (Math.random() - 0.5) * 0.2
                    });

                    gridRef.current[r][c] = null;
                    removedCount++;
                }
            }
        }
        if (removedCount > 0) {
            setScore(s => s + removedCount * 20);
            audioService.playSound('pop');
        }
    };

    const createExplosion = (x: number, y: number, color: string) => {
        for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 3 + 1;
            particlesRef.current.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                color,
                size: Math.random() * 4 + 2
            });
        }
    };

    const snapToGrid = (proj: { x: number, y: number, color: string }) => {
        let bestDist = Infinity;
        let bestGrid: { r: number, c: number } | null = null;

        // Find closest empty cell
        for (let r = 0; r < GRID_ROWS; r++) {
            const cols = r % 2 === 0 ? GRID_COLS : GRID_COLS - 1;
            for (let c = 0; c < cols; c++) {
                if (!gridRef.current[r][c]) {
                    const pos = getBubblePos(r, c);
                    const dx = pos.x - proj.x;
                    const dy = pos.y - proj.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    // Always track the absolute closest valid cell
                    if (dist < bestDist) {
                        bestDist = dist;
                        bestGrid = { r, c };
                    }
                }
            }
        }

        // Use a loose threshold to prevent the ball from disappearing if it's just slightly off
        if (bestGrid && bestDist < BUBBLE_RADIUS * 3.5) {
            const { r, c } = bestGrid;
            const pos = getBubblePos(r, c);
            const newBubble: BubbleEntity = { r, c, color: proj.color, x: pos.x, y: pos.y, active: true };
            gridRef.current[r][c] = newBubble;
            audioService.playSound('bounce');

            // Check matches
            const cluster: BubbleEntity[] = [];
            findCluster(r, c, proj.color, new Set(), cluster);
            
            if (cluster.length >= 3) {
                cluster.forEach(b => {
                    gridRef.current[b.r][b.c] = null;
                    createExplosion(b.x, b.y, b.color);
                });
                setScore(s => s + cluster.length * 10 + (cluster.length > 3 ? (cluster.length - 3) * 20 : 0));
                audioService.playSound('pop');
                removeFloating();
            }

            // Check Game Over
            for (let c = 0; c < GRID_COLS; c++) {
                if (gridRef.current[GRID_ROWS - 1][c]) {
                    setStatus('gameover');
                    audioService.playSound('gameOver');
                }
            }
             // Check Win (Empty grid)
            let isEmpty = true;
            for (let row of gridRef.current) {
                for (let cell of row) {
                    if (cell) { isEmpty = false; break; }
                }
            }
            if (isEmpty) {
                setStatus('won');
                audioService.playSound('levelUp');
            }
        }

        // Reload with smart color selection
        shooterRef.current.projectile = null;
        
        const nextColor = shooterRef.current.nextBubbleColor;
        shooterRef.current.currentBubble = {
            color: nextColor,
            x: shooterRef.current.x,
            y: shooterRef.current.y
        };
        // Generate new next based on remaining grid
        shooterRef.current.nextBubbleColor = getNextColorFromGrid();
    };

    const update = useCallback(() => {
        const { projectile } = shooterRef.current;
        
        if (projectile) {
            projectile.x += projectile.vx;
            projectile.y += projectile.vy;

            // Wall Bounce with forced velocity correction to prevent sticking
            if (projectile.x < BUBBLE_RADIUS) {
                projectile.x = BUBBLE_RADIUS;
                projectile.vx = Math.abs(projectile.vx);
            } else if (projectile.x > GAME_WIDTH - BUBBLE_RADIUS) {
                projectile.x = GAME_WIDTH - BUBBLE_RADIUS;
                projectile.vx = -Math.abs(projectile.vx);
            }

            // Ceiling Collision
            if (projectile.y < BUBBLE_RADIUS) {
                snapToGrid(projectile);
            } else {
                 // Bubble Collision Check
                let hit = false;
                for (let r = 0; r < GRID_ROWS; r++) {
                    for (let c = 0; c < gridRef.current[r].length; c++) {
                        const b = gridRef.current[r][c];
                        if (b) {
                            const dx = b.x - projectile.x;
                            const dy = b.y - projectile.y;
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            if (dist < BUBBLE_RADIUS * 1.8) { 
                                hit = true;
                                break;
                            }
                        }
                    }
                    if (hit) break;
                }
                if (hit) snapToGrid(projectile);
            }
        }

        // Particles
        particlesRef.current.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.05;
        });
        particlesRef.current = particlesRef.current.filter(p => p.life > 0);

        // Falling Bubbles Physics
        fallingBubblesRef.current.forEach(b => {
            b.vy += 0.5; // gravity
            b.x += b.vx;
            b.y += b.vy;
            b.rot += b.vRot;
        });
        fallingBubblesRef.current = fallingBubblesRef.current.filter(b => b.y < GAME_HEIGHT + 50);

    }, [getNextColorFromGrid]);

    const drawAimHelper = (ctx: CanvasRenderingContext2D, color: string) => {
        if (shooterRef.current.projectile || shooterRef.current.isCancelled) return;
        
        let simX = shooterRef.current.x;
        let simY = shooterRef.current.y;
        let simAngle = shooterRef.current.angle;
        const step = 25; 
        const maxSteps = difficulty === 'Hard' ? 8 : 40; 
        
        ctx.fillStyle = color;
        
        for (let i = 0; i < maxSteps; i++) {
            const nextX = simX + Math.cos(simAngle) * step;
            const nextY = simY + Math.sin(simAngle) * step;

            // Wall Check for Simulation
            let hitWall = false;
            if (nextX < BUBBLE_RADIUS || nextX > GAME_WIDTH - BUBBLE_RADIUS) {
                hitWall = true;
                if (difficulty === 'Medium') {
                    // Stop
                    break;
                } else if (difficulty === 'Easy') {
                    // Bounce
                    simAngle = Math.PI - simAngle;
                } else {
                     // Hard stop
                }
            }
            
            // Draw Dot (Bigger circles)
            ctx.beginPath();
            ctx.arc(simX, simY, 4, 0, Math.PI * 2);
            ctx.fill();

            // Bubble/Ceiling collision check for aim line stopping
            let hitSomething = false;
            if (nextY < BUBBLE_RADIUS) hitSomething = true;
            if (!hitSomething) {
                for (let r = 0; r < GRID_ROWS; r++) {
                    for (let c = 0; c < gridRef.current[r].length; c++) {
                        const b = gridRef.current[r][c];
                        if (b) {
                            const dx = b.x - nextX;
                            const dy = b.y - nextY;
                            if (dx*dx + dy*dy < (BUBBLE_RADIUS*2)*(BUBBLE_RADIUS*2)) {
                                hitSomething = true;
                                break;
                            }
                        }
                    }
                    if (hitSomething) break;
                }
            }

            simX = nextX;
            simY = nextY;
            
            if (hitSomething) break;
            if (hitWall && difficulty === 'Medium') break;
        }
    };

    const draw = useCallback((ctx: CanvasRenderingContext2D) => {
        // Background
        ctx.fillStyle = theme.boardBackground;
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        
        const drawBubble = (bx: number, by: number, color: string, scale = 1, alpha = 1) => {
            const r = BUBBLE_RADIUS * scale;
            
            ctx.save();
            ctx.globalAlpha = alpha;

            // Base circle
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            
            // Shine
            ctx.beginPath();
            ctx.arc(bx - r * 0.3, by - r * 0.3, r * 0.25, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.fill();
            
            // Border
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(0,0,0,0.1)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.restore();
        };

        // Aim Helper
        const curr = shooterRef.current.currentBubble;
        if (isAimingRef.current && curr) {
            drawAimHelper(ctx, curr.color);
        } else if (!shooterRef.current.projectile && curr && !shooterRef.current.isCancelled) {
             // Optional: Draw short idle aim line for visual consistency, 
             // but let's stick to only showing when interacting or maybe a very faint short one.
             // For now, only show on drag to keep it clean as requested.
        }

        // Grid
        gridRef.current.forEach(row => {
            row.forEach(b => {
                if (b) drawBubble(b.x, b.y, b.color);
            });
        });
        
        // Falling Bubbles
        fallingBubblesRef.current.forEach(b => {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.rot);
            drawBubble(0, 0, b.color);
            ctx.restore();
        });

        // Projectile
        const proj = shooterRef.current.projectile;
        if (proj) drawBubble(proj.x, proj.y, proj.color);

        // Shooter Cannon Base
        ctx.beginPath();
        ctx.arc(shooterRef.current.x, shooterRef.current.y + 15, 40, Math.PI, 0); // Larger Base
        ctx.fillStyle = theme.gridLines;
        ctx.fill();

        // Current Shooter Bubble (Ball Container)
        if (curr) {
            // Draw a container ring
            ctx.beginPath();
            ctx.arc(curr.x, curr.y, BUBBLE_RADIUS + 6, 0, Math.PI * 2);
            ctx.strokeStyle = theme.textColor;
            ctx.lineWidth = 3;
            ctx.stroke();
            
            const alpha = shooterRef.current.isCancelled ? 0.3 : 1.0;
            drawBubble(curr.x, curr.y, curr.color, 1.0, alpha);
            
            if (shooterRef.current.isCancelled) {
                // Draw X if cancelled
                ctx.beginPath();
                ctx.moveTo(curr.x - 10, curr.y - 10);
                ctx.lineTo(curr.x + 10, curr.y + 10);
                ctx.moveTo(curr.x + 10, curr.y - 10);
                ctx.lineTo(curr.x - 10, curr.y + 10);
                ctx.strokeStyle = '#ef4444'; // Red
                ctx.lineWidth = 4;
                ctx.stroke();
            }
        }

        // Next Bubble Preview
        ctx.fillStyle = theme.textColor;
        ctx.font = '14px sans-serif';
        ctx.fillText('NEXT', 30, GAME_HEIGHT - 35);
        drawBubble(50, GAME_HEIGHT - 20, shooterRef.current.nextBubbleColor, 0.8);

        // Particles
        particlesRef.current.forEach(p => {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        });
        
    }, [theme, difficulty]);

    const gameLoop = useCallback(() => {
        if (status === 'playing' && !showSettings && !showTutorial) {
            update();
        }
        
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) draw(ctx);
        }

        requestRef.current = requestAnimationFrame(gameLoop);
    }, [status, showSettings, showTutorial, update, draw]);

    useEffect(() => {
        requestRef.current = requestAnimationFrame(gameLoop);
        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [gameLoop]);

    useEffect(() => {
        audioService.setTheme(theme.name);
        audioService.setVolumes(musicVolume, sfxVolume);
    }, [theme, musicVolume, sfxVolume]);

    useEffect(() => {
        if (score > highScore) {
            setHighScores(prev => ({ ...prev, [difficulty]: score }));
        }
    }, [score, highScore, difficulty, setHighScores]);

    const handleInput = (clientX: number, clientY: number) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        
        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;
        
        const dx = x - shooterRef.current.x;
        const dy = y - shooterRef.current.y;
        
        // Check cancellation (aiming below the shooter)
        if (y > shooterRef.current.y + 20) {
            shooterRef.current.isCancelled = true;
            return;
        } else {
            shooterRef.current.isCancelled = false;
        }
        
        let angle = Math.atan2(dy, dx);
        // Clamp angle to roughly upward cone
        if (angle > -0.2) angle = -0.2;
        if (angle < -Math.PI + 0.2) angle = -Math.PI + 0.2;
        
        shooterRef.current.angle = angle;
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (status !== 'playing') return;
        isAimingRef.current = true;
        handleInput(e.clientX, e.clientY);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (isAimingRef.current && status === 'playing') {
            handleInput(e.clientX, e.clientY);
        }
    };

    const handlePointerUp = () => {
        if (isAimingRef.current && status === 'playing') {
            isAimingRef.current = false;
            shoot();
        }
    };

    const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
        if (status !== 'playing') return;
        isAimingRef.current = true;
        const touch = e.touches[0];
        handleInput(touch.clientX, touch.clientY);
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
        if (isAimingRef.current && status === 'playing') {
            const touch = e.touches[0];
            handleInput(touch.clientX, touch.clientY);
        }
    };
    
    const handleTouchEnd = () => {
         if (isAimingRef.current && status === 'playing') {
            isAimingRef.current = false;
            shoot();
        }
    };

    return (
        <div className="h-[100dvh] w-full flex flex-col landscape:flex-row items-stretch justify-center transition-colors duration-500 overflow-hidden touch-none select-none p-2 md:p-4"
             style={{ backgroundColor: theme.background, color: theme.textColor }}>
            
             {/* LEFT COLUMN */}
             <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 gap-6 z-10">
                 <div className="flex items-center justify-between w-full max-w-[240px]">
                    <button onClick={onBack} className="p-2 rounded-lg hover:bg-white/10"><HomeIcon/></button>
                    <h1 className="text-3xl font-black italic" style={{color: theme.accentColor}}>BUBBLES</h1>
                 </div>
                 <div className="flex gap-2 w-full max-w-[240px] justify-center">
                     <button onClick={() => setShowTutorial(true)} className="p-2 rounded-lg hover:bg-white/10"><QuestionMarkIcon/></button>
                     <button onClick={() => setCurrentThemeIndex(i => (i + 1) % THEMES.length)} className="p-2 rounded-lg hover:bg-white/10" style={{color: theme.accentColor}}><ThemeIcon/></button>
                     <button onClick={() => setShowSettings(true)} className="p-2 rounded-lg hover:bg-white/10"><SettingsIcon/></button>
                 </div>
                 <div className="w-full max-w-[240px] bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.accentColor }}>
                    <p className="text-xs font-bold opacity-70">SCORE</p>
                    <p className="text-4xl font-retro">{score}</p>
                 </div>
                 <div className="w-full max-w-[240px] bg-black/20 p-4 rounded-xl border-2 backdrop-blur-sm" style={{ borderColor: theme.textColor + '50' }}>
                    <p className="text-xs font-bold opacity-70">BEST ({difficulty})</p>
                    <p className="text-4xl font-retro">{highScore}</p>
                 </div>
                 <button onClick={startGame} className="w-full max-w-[240px] py-3 rounded-xl bg-white/10 hover:bg-white/20 font-bold flex items-center justify-center gap-2 border border-white/20">
                    <RestartIcon/> New Game
                </button>
             </div>

             {/* HEADER PORTRAIT */}
             <header className="flex landscape:hidden items-center justify-between mb-2 px-2 pt-2 shrink-0">
                <div className="flex items-center gap-2">
                    <button onClick={onBack} className="p-2 rounded-lg hover:bg-white/10"><HomeIcon/></button>
                    <h1 className="text-2xl font-black italic" style={{ color: theme.accentColor }}>BUBBLES</h1>
                </div>
                <div className="flex items-center gap-2">
                    <div className="text-center p-1 px-2 rounded bg-black/20"><div className="text-[10px] opacity-70">SCORE</div><div className="font-bold">{score}</div></div>
                    <button onClick={() => setShowSettings(true)} className="p-2 rounded-lg hover:bg-white/10"><SettingsIcon/></button>
                </div>
            </header>

             {/* GAME BOARD */}
             <div className="flex-grow landscape:flex-grow-0 landscape:basis-1/2 w-full flex items-center justify-center min-h-0 p-2">
                 <div className="relative shadow-2xl rounded-lg overflow-hidden" style={{ width: '100%', maxWidth: '500px', aspectRatio: `${GAME_WIDTH}/${GAME_HEIGHT}`, border: `4px solid ${theme.accentColor}` }}>
                    <canvas
                        ref={canvasRef}
                        width={GAME_WIDTH}
                        height={GAME_HEIGHT}
                        className="w-full h-full cursor-crosshair touch-none"
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerLeave={handlePointerUp}
                        onTouchStart={handleTouchStart}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={handleTouchEnd}
                    />
                    {status !== 'playing' && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-20 p-4 text-center">
                            {status === 'idle' && (
                                <>
                                    <h2 className="text-4xl font-black mb-2 italic text-white">READY?</h2>
                                    <button onClick={startGame} className="px-8 py-3 rounded-full font-bold shadow-lg hover:scale-105 transition" style={{ backgroundColor: theme.accentColor, color: theme.background }}>START</button>
                                </>
                            )}
                            {status === 'gameover' && (
                                <>
                                    <h2 className="text-4xl font-black mb-2 italic text-red-500">GAME OVER</h2>
                                    <p className="mb-4 text-white font-retro text-xl">SCORE: {score}</p>
                                    <button onClick={startGame} className="px-8 py-3 rounded-full font-bold shadow-lg hover:scale-105 transition" style={{ backgroundColor: theme.textColor, color: theme.background }}>RETRY</button>
                                </>
                            )}
                            {status === 'won' && (
                                <>
                                    <h2 className="text-4xl font-black mb-2 italic" style={{ color: theme.accentColor }}>CLEARED!</h2>
                                    <p className="mb-4 text-white font-retro text-xl">SCORE: {score}</p>
                                    <button onClick={startGame} className="px-8 py-3 rounded-full font-bold shadow-lg hover:scale-105 transition" style={{ backgroundColor: theme.accentColor, color: theme.background }}>PLAY AGAIN</button>
                                </>
                            )}
                        </div>
                    )}
                 </div>
             </div>

             {/* RIGHT COLUMN */}
             <div className="hidden landscape:flex w-full basis-1/4 flex-col items-center justify-center p-4 shrink-0 z-10">
                <div className="bg-black/20 p-6 rounded-xl border border-white/10 max-w-[240px] w-full text-center">
                     <h3 className="font-bold mb-4 opacity-80 tracking-widest">CONTROLS</h3>
                     <p className="text-sm opacity-70 font-mono mb-2">Drag to Aim</p>
                     <p className="text-sm opacity-70 font-mono">Release to Shoot</p>
                     <p className="text-sm opacity-70 font-mono text-red-300 mt-1">Drag down to cancel</p>
                     <p className="text-sm opacity-70 font-mono mt-4">Match 3 to pop!</p>
                 </div>
             </div>

             {/* PORTRAIT FOOTER */}
             <footer className="flex landscape:hidden items-center justify-center gap-4 mt-2 w-full pb-2 shrink-0">
                <button onClick={() => setShowTutorial(true)} className="p-3 rounded-lg hover:bg-white/10"><QuestionMarkIcon/></button>
                <button onClick={() => setCurrentThemeIndex(i => (i + 1) % THEMES.length)} className="p-3 rounded-lg hover:bg-white/10" style={{color: theme.accentColor}}><ThemeIcon/></button>
                <button onClick={startGame} className="p-3 rounded-lg hover:bg-white/10"><RestartIcon/></button>
            </footer>

            <Modal isOpen={showTutorial} onClose={() => setShowTutorial(false)} title="HOW TO PLAY BUBBLES" theme={theme} titleIcon={<QuestionMarkIcon/>}>
                <div className="space-y-4">
                    <p><strong>Drag</strong> on the screen to aim the laser sight.</p>
                    <p><strong>Release</strong> to shoot the bubble.</p>
                    <p><strong>Drag Down</strong> below the shooter to cancel a shot.</p>
                    <p>Create clusters of 3 or more of the same color to pop them.</p>
                </div>
                <button onClick={() => setShowTutorial(false)} className="w-full mt-6 py-3 rounded-lg font-bold" style={{ backgroundColor: theme.accentColor, color: theme.background }}>GOT IT!</button>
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
                        <p className="text-[10px] mt-1 opacity-50 text-center">Affects aiming guide & number of colors</p>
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
