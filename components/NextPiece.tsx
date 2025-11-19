import React from 'react';
import { TETROMINOES } from '../constants';
import { TetrominoType, Theme } from '../types';

interface NextPieceProps {
  type: TetrominoType;
  theme: Theme;
}

export const NextPiece: React.FC<NextPieceProps> = React.memo(({ type, theme }) => {
  const piece = TETROMINOES[type];
  
  return (
    <div 
      className="flex flex-col items-center justify-center w-20 h-20"
    >
      <div 
        className="grid gap-[1px]" 
        style={{ 
           gridTemplateColumns: `repeat(${piece.shape[0].length}, 1fr)`,
        }}
      >
        {piece.shape.map((row, y) => 
          row.map((val, x) => (
             <div 
                key={`${y}-${x}`}
                className="w-4 h-4 border border-black/10"
                style={{
                    backgroundColor: val ? theme.pieces[type] : 'transparent',
                    boxShadow: val ? 'inset 1px 1px 2px rgba(255,255,255,0.4), inset -1px -1px 2px rgba(0,0,0,0.2)' : 'none',
                    borderRadius: '2px'
                }}
             />
          ))
        )}
      </div>
    </div>
  );
});
