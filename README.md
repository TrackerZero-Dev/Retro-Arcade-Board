# Retro Arcade & Board Platform 🕹️

A high-performance, responsive multi-game arcade platform built with React 19, TypeScript, Tailwind CSS, and HTML5 Canvas. Features a collection of classic retro games, local 2-player modes, AI opponents, theme switching, Web Audio sound synthesis, and persistent score tracking.

---

## 🎮 Included Games

1. **Tetris** 🧩
   - Classic block-stacking arcade action with ghost piece previews, hold piece, line clear combos, and touch/keyboard visual controls.

2. **Neon Snake** 🐍
   - Control a glowing neon snake, collect food pixels, build high streaks, and avoid walls or your own tail.

3. **Retro Pong** 🏓
   - Classic vertical arcade paddle battle against an AI opponent with spin physics and power shots.

4. **Tic Tac Toe** ❌⭕
   - Clean strategy game featuring 1P vs Smart AI and 2P Local Mode with customizable themes.

5. **Flappy Fly** 🐤
   - Tap to flap and navigate through narrow obstacle pipes.

6. **2048** 🔢
   - Tile-sliding puzzle game. Merge matching numbers to reach the legendary 2048 tile.

7. **Bubbles** 🫧
   - Match-3 bubble shooter game with aiming sightlines, color popping cascades, and score meters.

8. **Rock Paper Scissors (R.P.S.)** ✂️🪨📄
   - Fast-paced hand game with vector icon graphics, streak tracking, and adaptive pattern-matching AI.

---

## ✨ Features

- **Synthesized Audio Engine**: Built-in Web Audio API sound generator providing dynamic retro music profiles and sound effects without external audio assets.
- **Theme Customization Engine**: Toggle between visual themes including Cyberpunk, Retro Handheld, Vaporwave, and Dark Mode.
- **100% Client-Side & Standalone**: Fast loading times with no external API or cloud server dependencies.
- **Responsive Controls**: Fully optimized for mobile touchscreens, tablets, and desktop keyboard/mouse controls.
- **Local Storage Persistence**: Automatically saves your best scores, win streaks, and preferences across sessions.

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- `npm` or `bun`

### Installation

1. Install project dependencies:
   ```bash
   npm install
   ```

2. Start the Vite development server:
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

### Building for Production

To create an optimized production build:

```bash
npm run build
```

To preview the built application locally:

```bash
npm run preview
```

---

## 🛠️ Tech Stack

- **Framework**: [React 19](https://react.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite 6](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Audio Engine**: Web Audio API Oscillator & Synthesis
- **Rendering**: HTML5 Canvas 2D API & React Component Architecture

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
