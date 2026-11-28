
import React, { useState, lazy, Suspense, useCallback } from 'react';

const Tetris = lazy(() => import('./games/Tetris').then(module => ({ default: module.Tetris })));
const Snake = lazy(() => import('./games/Snake').then(module => ({ default: module.Snake })));
const TicTacToe = lazy(() => import('./games/TicTacToe').then(module => ({ default: module.TicTacToe })));
const FlappyFly = lazy(() => import('./games/FlappyFly').then(module => ({ default: module.FlappyFly })));
const Pong = lazy(() => import('./games/Pong').then(module => ({ default: module.Pong })));
const Twenty48 = lazy(() => import('./games/2048').then(module => ({ default: module.Twenty48 })));
const Bubbles = lazy(() => import('./games/Bubbles').then(module => ({ default: module.Bubbles })));
const RockPaperScissors = lazy(() => import('./games/RockPaperScissors').then(module => ({ default: module.RockPaperScissors })));


interface GameCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  color: string;
}

const GameCard: React.FC<GameCardProps> = React.memo(({ title, description, icon, onClick, disabled, color }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`
      relative group overflow-hidden rounded-2xl p-4 md:p-6 text-left transition-all duration-300 h-full flex flex-col justify-between
      ${disabled ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:scale-105 hover:shadow-2xl cursor-pointer'}
      bg-gray-800 border-2
    `}
    style={{ borderColor: disabled ? '#4b5563' : color }}
  >
    {!disabled && (
       <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    )}
    <div className="relative z-10 flex flex-col h-full gap-3 md:gap-4">
      <div className="w-12 h-12 md:w-14 md:h-14 rounded-xl flex items-center justify-center bg-black/30 shadow-inner shrink-0" style={{ color: color }}>
        {icon}
      </div>
      <div>
        <h3 className="text-lg md:text-xl font-black italic tracking-tight uppercase leading-tight" style={{ color: disabled ? '#9ca3af' : '#fff' }}>{title}</h3>
        <p className="text-[10px] md:text-xs font-mono mt-2 opacity-70 text-gray-300 leading-relaxed line-clamp-3">
          {disabled ? 'COMING SOON' : description}
        </p>
      </div>
    </div>
    {/* Decorative glow */}
    {!disabled && (
      <div className="absolute -bottom-4 -right-4 w-16 h-16 md:w-24 md:h-24 blur-xl md:blur-2xl opacity-20 rounded-full pointer-events-none" style={{ backgroundColor: color }} />
    )}
  </button>
));

const LoadingScreen = () => (
    <div className="h-[100dvh] w-full flex items-center justify-center bg-gray-900 text-white font-mono">
        LOADING GAME...
    </div>
);


// --- ICONS ---

const TetrisIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 md:w-8 md:h-8">
     <path d="M2 12h4v8H2zM6 12h4v4H6zM6 8h4v4H6zM10 8h4v4h-4z" />
  </svg>
);

const SnakeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="M8 11h.01" /><path d="M16 11h.01" /><path d="M12 16s-1-1.5-3-1.5" />
  </svg>
);

const SpaceIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
    <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
    <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
    <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
  </svg>
);

const PongIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <rect x="2" y="8" width="4" height="8" />
    <rect x="18" y="4" width="4" height="8" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

const TicTacToeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <path d="M3 3L21 21" />
    <path d="M21 3L3 21" />
    <circle cx="12" cy="12" r="9" />
  </svg>
);

const FlappyIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <path d="M2 12h20" />
    <path d="M17 7l-3-3-3 3" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const BubbleIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <circle cx="12" cy="12" r="10" />
    <circle cx="8" cy="9" r="2" />
    <circle cx="16" cy="9" r="2" />
    <circle cx="12" cy="16" r="2" />
  </svg>
);

const BreakoutIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <rect x="3" y="3" width="18" height="4" />
    <rect x="3" y="8" width="18" height="4" />
    <rect x="8" y="20" width="8" height="2" />
    <circle cx="12" cy="16" r="2" />
  </svg>
);

const PacmanIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <path d="M21 12a9 9 0 1 1-6-8.3" />
    <path d="M15 12l6-4" />
    <path d="M15 12l6 4" />
  </svg>
);

const MinesweeperIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <circle cx="12" cy="12" r="6" />
    <path d="M12 2L12 6" />
    <path d="M12 18L12 22" />
    <path d="M2 12L6 12" />
    <path d="M18 12L22 12" />
    <path d="M4.93 4.93L7.76 7.76" />
    <path d="M16.24 16.24L19.07 19.07" />
    <path d="M19.07 4.93L16.24 7.76" />
    <path d="M7.76 16.24L4.93 19.07" />
  </svg>
);

const Game2048Icon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 12h18" />
    <path d="M12 3v18" />
    <path d="M7.5 7.5h.01" />
    <path d="M16.5 16.5h.01" />
  </svg>
);

const AsteroidsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <path d="M12 2L19 21L12 17L5 21L12 2Z" />
    <circle cx="5" cy="6" r="1" />
    <circle cx="20" cy="10" r="1" />
  </svg>
);

const SudokuIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M9 3v18" />
    <path d="M15 3v18" />
    <path d="M3 9h18" />
    <path d="M3 15h18" />
  </svg>
);

const RockPaperScissorsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 md:w-8 md:h-8">
    {/* Rock (Polygon Boulder) */}
    <polygon points="3,11 6,4 11,5 12,11 9,15 4,14" />
    {/* Paper (Document with folded corner) */}
    <path d="M14 3h5l2 2v6h-7z" />
    <line x1="16" y1="7" x2="19" y2="7" />
    {/* Scissors (Loops + crossed blades) */}
    <circle cx="14" cy="20" r="2" />
    <circle cx="20" cy="20" r="2" />
    <path d="M14.5 18.5L20 13" />
    <path d="M19.5 18.5L14 13" />
  </svg>
);

const App: React.FC = () => {
  const [activeGame, setActiveGame] = useState<string | null>(null);

  const handleBack = useCallback(() => setActiveGame(null), []);

  // Render Active Game
  if (activeGame) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        {activeGame === 'tetris' && <Tetris onBack={handleBack} />}
        {activeGame === 'snake' && <Snake onBack={handleBack} />}
        {activeGame === 'tictactoe' && <TicTacToe onBack={handleBack} />}
        {activeGame === 'flappyfly' && <FlappyFly onBack={handleBack} />}
        {activeGame === 'pong' && <Pong onBack={handleBack} />}
        {activeGame === '2048' && <Twenty48 onBack={handleBack} />}
        {activeGame === 'bubbles' && <Bubbles onBack={handleBack} />}
        {activeGame === 'rps' && <RockPaperScissors onBack={handleBack} />}
      </Suspense>
    );
  }

  return (
    <div className="h-[100dvh] w-full bg-gray-900 text-white font-sans relative overflow-x-hidden overflow-y-auto">
      {/* Background Elements - Fixed so they don't scroll away */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple-900/20 blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-900/20 blur-[100px]" />
        {/* Grid Overlay */}
        <div 
          className="absolute inset-0 opacity-[0.03]" 
          style={{ 
            backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
            backgroundSize: '40px 40px'
          }} 
        />
      </div>

      {/* Content Wrapper - Allows scrolling naturally */}
      <div className="relative z-10 min-h-[100dvh] flex flex-col items-center justify-center p-4 md:p-8">
        <div className="max-w-7xl w-full flex flex-col gap-8 md:gap-12 py-8">
          
          {/* Header */}
          <header className="text-center flex flex-col items-center gap-2 md:gap-4">
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-blue-400 to-purple-600 transform -skew-x-6 drop-shadow-sm">
              ARCADE
            </h1>
            <p className="text-sm md:text-xl font-mono opacity-60 tracking-widest">SELECT YOUR GAME</p>
          </header>

          {/* Game Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6 w-full">
            
            {/* Tetris (Active) */}
            <GameCard 
              title="Tetris" 
              description="Classic block stacking. Clear lines & survive."
              icon={<TetrisIcon />}
              color="#06b6d4"
              onClick={() => setActiveGame('tetris')}
            />

            {/* Snake */}
            <GameCard 
              title="Neon Snake" 
              description="Eat pixels, grow long, don't crash."
              icon={<SnakeIcon />}
              color="#22c55e"
              onClick={() => setActiveGame('snake')}
            />

            {/* Pong */}
             <GameCard 
              title="Retro Pong" 
              description="Defend your goal. Vertical arcade action."
              icon={<PongIcon />}
              color="#eab308"
              onClick={() => setActiveGame('pong')}
            />

            {/* Tic Tac Toe */}
             <GameCard 
              title="Tic Tac Toe" 
              description="The classic X and O strategy game."
              icon={<TicTacToeIcon />}
              color="#f472b6"
              onClick={() => setActiveGame('tictactoe')}
            />

            {/* Flappy Bird */}
             <GameCard 
              title="Flappy Fly" 
              description="Tap to fly through pipes."
              icon={<FlappyIcon />}
              color="#facc15"
              onClick={() => setActiveGame('flappyfly')}
            />

            {/* 2048 */}
            <GameCard 
              title="2048" 
              description="Merge numbers. Slide tiles. Reach 2048."
              icon={<Game2048Icon />}
              color="#f59e0b"
              onClick={() => setActiveGame('2048')}
            />

            {/* Bubble Shooter */}
            <GameCard 
              title="Bubbles" 
              description="Match 3 colors to pop bubbles."
              icon={<BubbleIcon />}
              color="#8b5cf6"
              onClick={() => setActiveGame('bubbles')}
            />

             {/* Rock Paper Scissors */}
            <GameCard 
              title="R.P.S." 
              description="Rock beats Scissors. Classic hand game."
              icon={<RockPaperScissorsIcon />}
              color="#ec4899"
              onClick={() => setActiveGame('rps')}
            />

            {/* Space Invaders */}
            <GameCard 
              title="Invaders" 
              description="Defend earth from aliens."
              icon={<SpaceIcon />}
              color="#ef4444"
              disabled
            />

             {/* Breakout */}
             <GameCard 
              title="Breakout" 
              description="Destroy bricks with a ball."
              icon={<BreakoutIcon />}
              color="#f97316"
              disabled
            />

            {/* Pac-Run */}
             <GameCard 
              title="Pac-Run" 
              description="Eat dots and avoid ghosts."
              icon={<PacmanIcon />}
              color="#fbbf24"
              disabled
            />

            {/* Minesweeper */}
            <GameCard 
              title="Minesweeper" 
              description="Logic puzzle. Flag bombs, clear the grid."
              icon={<MinesweeperIcon />}
              color="#94a3b8"
              disabled
            />

             {/* Asteroids */}
             <GameCard 
              title="Asteroids" 
              description="360° Shooter. Blast rocks in zero gravity."
              icon={<AsteroidsIcon />}
              color="#d1d5db"
              disabled
            />

             {/* Sudoku */}
             <GameCard 
              title="Sudoku" 
              description="Logic grid. Fill numbers 1 through 9."
              icon={<SudokuIcon />}
              color="#6366f1"
              disabled
            />
            
            {/* Coming Soon Generic */}
            <div className="hidden lg:flex items-center justify-center opacity-20 font-mono border-2 border-dashed border-gray-700 rounded-2xl p-4 min-h-[140px]">
                <span className="text-xs text-center">MORE COMING SOON</span>
            </div>

          </div>
          
          <footer className="text-center mt-8 opacity-30 text-[10px] md:text-xs font-mono pb-4">
             RETRO ARCADE PLATFORM © 2025
          </footer>
        </div>
      </div>
    </div>
  );
};

export default App;