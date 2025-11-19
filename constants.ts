

import { Tetromino, TetrominoType, Theme, Difficulty } from './types';

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

export const TETROMINOES: Record<TetrominoType, Tetromino> = {
  [TetrominoType.I]: {
    type: TetrominoType.I,
    shape: [
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
    ],
  },
  [TetrominoType.J]: {
    type: TetrominoType.J,
    shape: [
      [0, 1, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  },
  [TetrominoType.L]: {
    type: TetrominoType.L,
    shape: [
      [0, 1, 0],
      [0, 1, 0],
      [0, 1, 1],
    ],
  },
  [TetrominoType.O]: {
    type: TetrominoType.O,
    shape: [
      [1, 1],
      [1, 1],
    ],
  },
  [TetrominoType.S]: {
    type: TetrominoType.S,
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
  },
  [TetrominoType.T]: {
    type: TetrominoType.T,
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  [TetrominoType.Z]: {
    type: TetrominoType.Z,
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
  },
};

export const DIFFICULTIES: Record<Difficulty, { baseSpeed: number, speedDecrease: number }> = {
  'Easy': { baseSpeed: 1000, speedDecrease: 20 },
  'Medium': { baseSpeed: 800, speedDecrease: 50 },
  'Hard': { baseSpeed: 600, speedDecrease: 80 },
};

export const THEMES: Theme[] = [
  {
    name: 'Cyberpunk',
    background: '#0f172a', 
    boardBackground: '#020617',
    gridLines: '#1e293b',
    textColor: '#e2e8f0',
    accentColor: '#06b6d4',
    pieces: {
      [TetrominoType.I]: '#06b6d4', // Cyan
      [TetrominoType.J]: '#3b82f6', // Blue
      [TetrominoType.L]: '#f97316', // Orange
      [TetrominoType.O]: '#eab308', // Yellow
      [TetrominoType.S]: '#22c55e', // Green
      [TetrominoType.T]: '#d946ef', // Fuchsia
      [TetrominoType.Z]: '#ef4444', // Red
    },
  },
  {
    name: 'Retro Handheld',
    background: '#e4e4d9', // Classic light grey shell
    boardBackground: '#9bbc0f',
    gridLines: '#4a5325', // Dark olive for grid lines
    textColor: '#0f380f',
    accentColor: '#2b5c2b', // Darker green for UI elements
    pieces: {
      [TetrominoType.I]: '#0f380f',
      [TetrominoType.J]: '#0f380f',
      [TetrominoType.L]: '#0f380f',
      [TetrominoType.O]: '#0f380f',
      [TetrominoType.S]: '#0f380f',
      [TetrominoType.T]: '#0f380f',
      [TetrominoType.Z]: '#0f380f',
    },
  },
  {
    name: 'Vaporwave',
    background: '#2e1065',
    boardBackground: '#4c1d95',
    gridLines: '#6d28d9',
    textColor: '#f5d0fe',
    accentColor: '#f472b6',
    pieces: {
      [TetrominoType.I]: '#67e8f9', 
      [TetrominoType.J]: '#c084fc', 
      [TetrominoType.L]: '#fca5a5', 
      [TetrominoType.O]: '#fde047', 
      [TetrominoType.S]: '#86efac', 
      [TetrominoType.T]: '#f0abfc', 
      [TetrominoType.Z]: '#fda4af', 
    },
  },
  {
    name: 'Dark Mode',
    background: '#000000',
    boardBackground: '#111111',
    gridLines: '#333333',
    textColor: '#ffffff',
    accentColor: '#ffffff',
    pieces: {
      [TetrominoType.I]: '#333333',
      [TetrominoType.J]: '#555555',
      [TetrominoType.L]: '#777777',
      [TetrominoType.O]: '#999999',
      [TetrominoType.S]: '#bbbbbb',
      [TetrominoType.T]: '#dddddd',
      [TetrominoType.Z]: '#ffffff',
    },
  }
];