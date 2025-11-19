import React from 'react';
import { Grid, Tetromino, Theme } from '../types';
import { BOARD_HEIGHT, BOARD_WIDTH } from '../constants';

interface BoardProps {
  grid: Grid;
  activePiece: {
    pos: { x: number; y: number };
    tetromino: Tetromino;
  };
  theme: Theme;
}

export const Board: React.FC<BoardProps> = React.memo(({ grid, activePiece, theme }) => {
  // Construct the display grid
  const displayGrid = grid.map(row => row.map(cell => cell));

  // Overlay active piece
  activePiece.tetromino.shape.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        const boardY = y + activePiece.pos.y;
        const boardX = x + activePiece.pos.x;
        if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
          displayGrid[boardY][boardX] = {
            type: activePiece.tetromino.type,
            locked: false,
          };
        }
      }
    });
  });

  return (
    <div
      className="grid shadow-2xl mx-auto"
      style={{
        gridTemplateColumns: `repeat(${BOARD_WIDTH}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${BOARD_HEIGHT}, minmax(0, 1fr))`,
        backgroundColor: theme.boardBackground,
        width: '100%',
        height: '100%',
        aspectRatio: `${BOARD_WIDTH}/${BOARD_HEIGHT}`,
      }}
    >
      {displayGrid.map((row, y) =>
        row.map((cell, x) => (
          <div
            key={`${y}-${x}`}
            className="w-full h-full relative"
            style={{
              border: `1px solid ${theme.gridLines}`,
              backgroundColor: cell ? theme.pieces[cell.type] : 'transparent',
            }}
          >
            {cell && (
               <div className="absolute inset-0" style={{
                   boxShadow: 'inset 2px 2px 4px rgba(255,255,255,0.3), inset -2px -2px 4px rgba(0,0,0,0.2)'
               }} />
            )}
            {/* Inner square design for retro feel if it's the gameboy theme */}
            {cell && theme.name === 'Retro Handheld' && (
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-1/2 h-1/2 bg-black/10" />
            )}
          </div>
        ))
      )}
    </div>
  );
});
