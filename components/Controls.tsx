import React from 'react';
import { Theme } from '../types';
import { BOARD_WIDTH } from '../constants';

interface ControlsProps {
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRotate: () => void;
  onDrop: () => void;
  onHardDrop: () => void;
  onSetColumn: (col: number) => void;
  currentX: number;
  controlMode: 'buttons' | 'slider';
  theme: Theme;
}

export const Controls: React.FC<ControlsProps> = React.memo(({
  onMoveLeft,
  onMoveRight,
  onRotate,
  onDrop,
  onHardDrop,
  onSetColumn,
  currentX,
  controlMode,
  theme
}) => {

  const ArcadeButton = ({ onClick, label, size = "normal", colorType = "accent", icon = null, ariaLabel }: any) => {
    const sizeClasses = size === "large" ? "w-20 h-20 text-2xl" : "w-14 h-14 text-xl";
    const baseColor = colorType === "accent" ? theme.accentColor : theme.gridLines;
    const textColor = colorType === "accent" ? theme.background : theme.textColor;
    
    return (
      <button
        onPointerDown={(e) => { 
            e.preventDefault();
            onClick(); 
        }}
        aria-label={ariaLabel || label}
        className={`
          ${sizeClasses}
          relative group
          rounded-full
          flex items-center justify-center
          font-bold
          transition-transform active:translate-y-1
          no-select
          touch-none
        `}
        style={{
            backgroundColor: baseColor,
            color: textColor,
            boxShadow: `0 4px 0 rgba(0,0,0,0.3), 0 6px 6px rgba(0,0,0,0.2)`
        }}
      >
        <span className="relative z-10 drop-shadow-md">
            {icon || label}
        </span>
        {/* Highlight reflection */}
        <div className="absolute top-0 left-0 w-full h-full rounded-full bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />
      </button>
    );
  };

  const DPadButton = ({ onClick, direction, ariaLabel }: any) => {
      let label = "";
      let styles = "";
      
      if (direction === "left") {
          label = "←";
          styles = "rounded-l-lg border-r border-black/20";
      } else if (direction === "right") {
          label = "→";
          styles = "rounded-r-lg border-l border-black/20";
      } else if (direction === "down") {
          label = "↓";
          styles = "rounded-b-lg border-t border-black/20";
      }

      return (
        <button
           onPointerDown={(e) => {
             e.preventDefault();
             onClick();
           }}
           aria-label={ariaLabel}
           className={`
             w-14 h-12
             flex items-center justify-center
             text-xl font-bold
             active:bg-white/10
             transition-colors
             bg-white/5
             backdrop-blur-sm
             touch-none
             ${styles}
           `}
           style={{ color: theme.textColor }}
        >
            {label}
        </button>
      )
  }

  return (
    <div className="w-full max-w-md mx-auto px-2 py-1">
      
      {/* Main Layout Grid */}
      <div className="flex justify-between items-end gap-2">
          
          {/* Movement Controls */}
          <div className="flex flex-col items-center gap-2 flex-1">
             {controlMode === 'buttons' ? (
                <div className="flex items-center justify-center bg-black/20 p-1 rounded-2xl border-2 w-full max-w-[200px]" style={{ borderColor: theme.gridLines }}>
                    <DPadButton onClick={onMoveLeft} direction="left" ariaLabel="Move Left" />
                    <DPadButton onClick={onDrop} direction="down" ariaLabel="Soft Drop" />
                    <DPadButton onClick={onMoveRight} direction="right" ariaLabel="Move Right" />
                </div>
             ) : (
                <div className="w-full flex flex-col items-center gap-1 p-2 bg-black/20 rounded-2xl border-2" style={{ borderColor: theme.gridLines }}>
                   <input 
                     type="range"
                     min="0"
                     max={BOARD_WIDTH - 1}
                     value={currentX}
                     onChange={(e) => onSetColumn(parseInt(e.target.value))}
                     className="w-full h-10 rounded-lg appearance-none cursor-pointer touch-none"
                     aria-label="Move piece horizontally"
                     style={{ 
                        background: 'transparent',
                     }}
                   />
                   {/* Custom CSS for slider thumb is needed, doing inline styles for simplicity where possible or classes */}
                   <style>{`
                      input[type=range]::-webkit-slider-thumb {
                        -webkit-appearance: none;
                        height: 40px;
                        width: 40px;
                        border-radius: 8px;
                        background: ${theme.accentColor};
                        cursor: pointer;
                        margin-top: -12px;
                        box-shadow: 0 4px 6px rgba(0,0,0,0.3);
                        border: 2px solid rgba(255,255,255,0.5);
                      }
                      input[type=range]::-webkit-slider-runnable-track {
                        width: 100%;
                        height: 16px;
                        cursor: pointer;
                        background: ${theme.gridLines};
                        border-radius: 10px;
                        border: 1px solid rgba(255,255,255,0.1);
                      }
                      input[type=range]:focus {
                        outline: none;
                      }
                   `}</style>
                   <div className="flex justify-between w-full px-2">
                      <span className="text-[10px] font-bold opacity-50" style={{color: theme.textColor}}>LEFT</span>
                      <span className="text-[10px] font-bold opacity-50" style={{color: theme.textColor}}>SLIDE</span>
                      <span className="text-[10px] font-bold opacity-50" style={{color: theme.textColor}}>RIGHT</span>
                   </div>
                   <div className="w-full pt-1">
                       <button 
                        onPointerDown={(e) => {e.preventDefault(); onDrop(); }}
                        className="w-full h-10 rounded-lg font-bold flex items-center justify-center border-t border-black/10 text-sm"
                        style={{ backgroundColor: theme.gridLines, color: theme.textColor }}
                       >
                           ↓ SOFT DROP
                       </button>
                   </div>
                </div>
             )}
          </div>

          {/* Action Buttons Area (Right Hand) */}
          <div className="flex gap-2 items-end transform -translate-y-1">
              <div className="flex flex-col items-center gap-1">
                 <ArcadeButton 
                    onClick={onRotate} 
                    ariaLabel="Rotate"
                    colorType="secondary"
                    icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M21.5 15H17a2 2 0 00-2 2v4.5"/><path d="M7 3.3v1.7a3 3 0 003 3h0a2 2 0 012 2v0c0 1.1.9 2 2 2a2 2 0 002-2h0c0-1.1.9-2 2-2h3.2"/><path d="M11 22v-4a2 2 0 00-2-2h0a2 2 0 01-2-2v-1a2 2 0 00-2-2H2"/></svg>}
                 />
                 <span className="text-[10px] font-bold opacity-50" style={{color: theme.textColor}}>ROT</span>
              </div>

              <div className="flex flex-col items-center gap-1">
                  <ArcadeButton 
                    onClick={onHardDrop} 
                    label="DROP" 
                    ariaLabel="Hard Drop"
                    size="large" 
                  />
                  <span className="text-[10px] font-bold opacity-50" style={{color: theme.textColor}}>SLAM</span>
              </div>
          </div>
      </div>
    </div>
  );
});
