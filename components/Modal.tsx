import React from 'react';
import { Theme } from '../types';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  theme: Theme;
  children: React.ReactNode;
  titleIcon?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, theme, children, titleIcon }) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" 
      onClick={onClose}
    >
      <div 
        className="border-2 p-6 rounded-xl w-full max-w-md relative max-h-[90vh] overflow-y-auto shadow-2xl" 
        style={{ backgroundColor: theme.background, borderColor: theme.accentColor }}
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-2 right-2 text-2xl leading-none hover:text-red-500 transition-colors"
          style={{ color: theme.textColor }}
          aria-label="Close modal"
        >
          &times;
        </button>
        <h2 className="text-2xl font-bold mb-6 text-center italic flex items-center justify-center gap-2" style={{ color: theme.textColor }}>
            {titleIcon} {title}
        </h2>
        {children}
      </div>
    </div>
  );
};
