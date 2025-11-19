import React, { useState } from 'react';
import { Theme } from '../types';
import { generateTheme } from '../services/geminiService';

interface ThemeGeneratorProps {
  onThemeGenerated: (theme: Theme) => void;
  currentTheme: Theme;
}

export const ThemeGenerator: React.FC<ThemeGeneratorProps> = ({ onThemeGenerated, currentTheme }) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setLoading(true);
    setError('');
    
    try {
      const newTheme = await generateTheme(prompt);
      onThemeGenerated(newTheme);
      setIsOpen(false);
      setPrompt('');
    } catch (err: any) {
      setError('Failed to generate theme. Ensure API Key is valid.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto mb-4">
      {!isOpen ? (
         <button 
           onClick={() => setIsOpen(true)}
           className="w-full py-2 px-4 rounded text-sm font-semibold shadow transition-colors flex items-center justify-center gap-2"
           style={{ backgroundColor: currentTheme.accentColor, color: currentTheme.background }}
         >
           <span>✨ AI Theme Generator</span>
         </button>
      ) : (
        <div className="p-4 rounded-lg border shadow-xl bg-opacity-90 backdrop-blur-sm" 
             style={{ backgroundColor: currentTheme.background, borderColor: currentTheme.accentColor }}>
            <div className="flex justify-between items-center mb-2">
                <h3 className="font-bold" style={{ color: currentTheme.textColor }}>Describe a Theme</h3>
                <button onClick={() => setIsOpen(false)} style={{ color: currentTheme.textColor }}>✕</button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex flex-col gap-2">
                <input 
                    type="text" 
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="e.g., 'Cyberpunk City', 'Candy Land', 'Ocean'"
                    className="p-2 rounded border bg-transparent outline-none focus:ring-2"
                    style={{ 
                        borderColor: currentTheme.accentColor, 
                        color: currentTheme.textColor,
                        caretColor: currentTheme.accentColor
                    }}
                />
                {error && <p className="text-red-500 text-xs">{error}</p>}
                <button 
                    type="submit" 
                    disabled={loading}
                    className="py-2 rounded font-bold transition-opacity disabled:opacity-50"
                    style={{ backgroundColor: currentTheme.accentColor, color: currentTheme.background }}
                >
                    {loading ? 'Generating...' : 'Generate Theme'}
                </button>
            </form>
        </div>
      )}
    </div>
  );
};