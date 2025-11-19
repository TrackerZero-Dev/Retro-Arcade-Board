import { useState, useCallback, useEffect } from 'react';
import { BOARD_HEIGHT, BOARD_WIDTH, TETROMINOES, DIFFICULTIES } from '../constants';
import { Grid, TetrominoType, Difficulty, SoundEvent } from '../types';
import { useInterval } from './useInterval';

// Helper to create empty grid
const createGrid = (): Grid =>
  Array.from(Array(BOARD_HEIGHT), () => Array(BOARD_WIDTH).fill(null));

// Helper to get random piece
const randomTetromino = () => {
  const types = Object.values(TetrominoType);
  const type = types[Math.floor(Math.random() * types.length)];
  return TETROMINOES[type];
};

export const useTetris = (difficulty: Difficulty, onSound: (event: SoundEvent) => void) => {
  const [grid, setGrid] = useState<Grid>(createGrid());
  const [score, setScore] = useState(0);
  const [rowsCleared, setRowsCleared] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const [activePiece, setActivePiece] = useState({
    pos: { x: 0, y: 0 },
    tetromino: TETROMINOES[TetrominoType.T], // Initial placeholder
    collided: false,
  });
  
  const [nextPieceType, setNextPieceType] = useState<TetrominoType>(randomTetromino().type);

  // Speed Calculation based on difficulty
  const level = Math.floor(rowsCleared / 10) + 1;
  const config = DIFFICULTIES[difficulty];
  
  // Only tick if game is playing, not over, and not paused
  const speed = (gameOver || paused || !isPlaying) ? null : Math.max(100, config.baseSpeed - (level - 1) * config.speedDecrease);

  const initGrid = useCallback(() => {
     setGrid(createGrid());
     setScore(0);
     setRowsCleared(0);
     setGameOver(false);
     setPaused(false);
     const firstPiece = randomTetromino();
     const next = randomTetromino();
     setActivePiece({
       pos: { x: Math.floor(BOARD_WIDTH / 2) - 2, y: 0 },
       tetromino: firstPiece,
       collided: false,
     });
     setNextPieceType(next.type);
  }, []);

  const startGame = useCallback(() => {
     initGrid();
     setIsPlaying(true);
  }, [initGrid]);

  const resetGame = useCallback(() => {
    initGrid();
    setIsPlaying(true);
  }, [initGrid]);

  // Initial Setup (Don't start yet)
  useEffect(() => {
    initGrid();
    setIsPlaying(false); 
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkCollision = (
    piece: typeof activePiece.tetromino,
    pos: { x: number; y: number },
    currentGrid: Grid
  ) => {
    for (let y = 0; y < piece.shape.length; y += 1) {
      for (let x = 0; x < piece.shape[y].length; x += 1) {
        // 1. Check that we're on an actual tetromino cell
        if (piece.shape[y][x] !== 0) {
          const boardY = y + pos.y;
          const boardX = x + pos.x;

          // Check boundaries
          if (boardX < 0 || boardX >= BOARD_WIDTH || boardY >= BOARD_HEIGHT) {
            return true;
          }

          // Check grid collision (ignore if above board)
          if (boardY >= 0) {
             if (currentGrid[boardY][boardX]?.locked) {
                return true;
             }
          }
        }
      }
    }
    return false;
  };

  const rotate = (matrix: number[][]) => {
    // Transpose then reverse rows
    return matrix[0].map((_, index) => 
      matrix.map(row => row[index])
    ).map(row => row.reverse());
  };

  const move = useCallback((dir: number) => {
    if (gameOver || paused || !isPlaying) return;
    
    if (!checkCollision(activePiece.tetromino, { x: activePiece.pos.x + dir, y: activePiece.pos.y }, grid)) {
      setActivePiece(prev => ({
        ...prev,
        pos: { x: prev.pos.x + dir, y: prev.pos.y }
      }));
      onSound('move');
    }
  }, [activePiece, grid, gameOver, paused, isPlaying, onSound]);

  // Move to specific column (for slider)
  const setColumn = useCallback((targetX: number) => {
    if (gameOver || paused || !isPlaying) return;

    const direction = targetX > activePiece.pos.x ? 1 : -1;
    const steps = Math.abs(targetX - activePiece.pos.x);
    
    let newX = activePiece.pos.x;
    let moved = false;
    // Try to move step by step towards target
    for (let i = 0; i < steps; i++) {
      if (!checkCollision(activePiece.tetromino, { x: newX + direction, y: activePiece.pos.y }, grid)) {
        newX += direction;
        moved = true;
      } else {
        break; // Stop if blocked
      }
    }

    if (newX !== activePiece.pos.x) {
      setActivePiece(prev => ({
        ...prev,
        pos: { ...prev.pos, x: newX }
      }));
      if (moved) onSound('move');
    }
  }, [activePiece, grid, gameOver, paused, isPlaying, onSound]);

  const rotatePiece = useCallback(() => {
    if (gameOver || paused || !isPlaying) return;

    const rotatedShape = rotate(activePiece.tetromino.shape);
    const clonedTetromino = { ...activePiece.tetromino, shape: rotatedShape };
    
    // Basic Wall Kick
    let offset = 0;
    let success = false;
    // Try current position, then left, then right
    if (!checkCollision(clonedTetromino, activePiece.pos, grid)) {
       success = true;
    } else if (!checkCollision(clonedTetromino, { ...activePiece.pos, x: activePiece.pos.x - 1 }, grid)) {
        offset = -1;
        success = true;
    } else if (!checkCollision(clonedTetromino, { ...activePiece.pos, x: activePiece.pos.x + 1 }, grid)) {
        offset = 1;
        success = true;
    } else if (!checkCollision(clonedTetromino, { ...activePiece.pos, x: activePiece.pos.x - 2 }, grid)) {
        offset = -2; 
        success = true;
    } else if (!checkCollision(clonedTetromino, { ...activePiece.pos, x: activePiece.pos.x + 2 }, grid)) {
        offset = 2;
        success = true;
    }

    if (success) {
        setActivePiece(prev => ({
          ...prev,
          tetromino: clonedTetromino,
          pos: { ...prev.pos, x: prev.pos.x + offset }
        }));
        onSound('rotate');
    }
  }, [activePiece, grid, gameOver, paused, isPlaying, onSound]);

  const sweepRows = (newGrid: Grid) => {
    let cleared = 0;
    const sweepedGrid = newGrid.reduce((acc, row) => {
      if (row.every(cell => cell?.locked)) {
        cleared += 1;
        acc.unshift(Array(BOARD_WIDTH).fill(null));
        return acc;
      }
      acc.push(row);
      return acc;
    }, [] as Grid);
    
    if (cleared > 0) {
      const prevLevel = Math.floor(rowsCleared / 10) + 1;
      const newTotalCleared = rowsCleared + cleared;
      const newLevel = Math.floor(newTotalCleared / 10) + 1;
      
      setRowsCleared(newTotalCleared);
      setScore(prev => prev + (cleared * 100 * level)); // Simple scoring
      setGrid(sweepedGrid);
      
      if (newLevel > prevLevel) {
          onSound('levelUp');
      } else {
          onSound('clear');
      }
    } else {
      onSound('drop');
    }
  };

  const drop = useCallback(() => {
    if (gameOver || paused || !isPlaying) return;

    // Increase y
    if (!checkCollision(activePiece.tetromino, { x: activePiece.pos.x, y: activePiece.pos.y + 1 }, grid)) {
      setActivePiece(prev => ({
        ...prev,
        pos: { x: prev.pos.x, y: prev.pos.y + 1 }
      }));
    } else {
      let isGameOver = false;
      const newGrid = [...grid];
      
      // Lock current piece
      activePiece.tetromino.shape.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            const boardY = y + activePiece.pos.y;
            const boardX = x + activePiece.pos.x;
            
            if (boardY < 0) {
                isGameOver = true;
            } else {
                if (newGrid[boardY]) {
                  newGrid[boardY][boardX] = {
                      type: activePiece.tetromino.type,
                      locked: true,
                  };
                }
            }
          }
        });
      });

      if (isGameOver) {
          setGameOver(true);
          onSound('gameOver');
          return;
      }

      setGrid(newGrid);
      sweepRows(newGrid);

      // Spawn next
      const newPiece = TETROMINOES[nextPieceType];
      const nextNext = randomTetromino();
      setNextPieceType(nextNext.type);
      
      // Start position
      const startPos = { x: Math.floor(BOARD_WIDTH / 2) - 2, y: 0 };
      
      if (checkCollision(newPiece, startPos, newGrid)) {
          setGameOver(true);
          onSound('gameOver');
          setActivePiece({
              pos: startPos,
              tetromino: newPiece,
              collided: true
          });
      } else {
          setActivePiece({
            pos: startPos,
            tetromino: newPiece,
            collided: false,
          });
      }
    }
  }, [activePiece, grid, gameOver, paused, isPlaying, nextPieceType, level, onSound]);

  const hardDrop = useCallback(() => {
     if (gameOver || paused || !isPlaying) return;
     let tempY = activePiece.pos.y;
     while (!checkCollision(activePiece.tetromino, {x: activePiece.pos.x, y: tempY + 1}, grid)) {
        tempY += 1;
     }
     
     let isGameOver = false;
     const newGrid = [...grid];
      activePiece.tetromino.shape.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            const boardY = y + tempY;
            const boardX = x + activePiece.pos.x;
             if (boardY < 0) {
                isGameOver = true;
            } else {
                if (newGrid[boardY]) {
                  newGrid[boardY][boardX] = {
                    type: activePiece.tetromino.type,
                    locked: true,
                  };
                }
            }
          }
        });
      });

      if (isGameOver) {
          setGameOver(true);
          onSound('gameOver');
          return;
      }

      setGrid(newGrid);
      onSound('hardDrop');
      // Use separate sweep check to ensure we don't double sound, but hardDrop usually feels better with its own thud + potential clear
      
      let cleared = 0;
      const sweepedGrid = newGrid.reduce((acc, row) => {
        if (row.every(cell => cell?.locked)) {
          cleared += 1;
          acc.unshift(Array(BOARD_WIDTH).fill(null));
          return acc;
        }
        acc.push(row);
        return acc;
      }, [] as Grid);
      
      if (cleared > 0) {
         const prevLevel = Math.floor(rowsCleared / 10) + 1;
         const newTotalCleared = rowsCleared + cleared;
         const newLevel = Math.floor(newTotalCleared / 10) + 1;
         
         setRowsCleared(newTotalCleared);
         setScore(prev => prev + (cleared * 100 * level));
         setGrid(sweepedGrid);
         
         // Small delay or just play clear sound immediately
         setTimeout(() => {
             if (newLevel > prevLevel) onSound('levelUp');
             else onSound('clear');
         }, 100);
      } else {
         setGrid(newGrid);
      }

      // Spawn next
      const newPiece = TETROMINOES[nextPieceType];
      const nextNext = randomTetromino();
      setNextPieceType(nextNext.type);
      
      const startPos = { x: Math.floor(BOARD_WIDTH / 2) - 2, y: 0 };

       if (checkCollision(newPiece, startPos, newGrid)) {
          setGameOver(true);
          onSound('gameOver');
          setActivePiece({
              pos: startPos,
              tetromino: newPiece,
              collided: true
          });
      } else {
          setActivePiece({
            pos: startPos,
            tetromino: newPiece,
            collided: false,
          });
      }
  }, [activePiece, grid, gameOver, paused, isPlaying, nextPieceType, onSound]);

  useInterval(() => {
    drop();
  }, speed);

  return {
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
  };
};