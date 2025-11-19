import { GoogleGenAI, Type } from "@google/genai";
import { Theme, TetrominoType } from "../types";

const apiKey = process.env.API_KEY || '';
// Safely initialize. If no key, we handle it in the function.
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const generateTheme = async (prompt: string): Promise<Theme> => {
  if (!ai) {
    throw new Error("Gemini API Key is missing");
  }

  const model = "gemini-2.5-flash";
  
  const response = await ai.models.generateContent({
    model,
    contents: `Create a color theme for a Tetris game based on the concept: "${prompt}". 
    Return hex codes for colors. The background should be a dark CSS hex color suitable for the whole page background.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          background: { type: Type.STRING, description: "Main page background hex color" },
          boardBackground: { type: Type.STRING, description: "Game board background hex color" },
          gridLines: { type: Type.STRING, description: "Color of the grid lines" },
          textColor: { type: Type.STRING },
          accentColor: { type: Type.STRING },
          pieces: {
            type: Type.OBJECT,
            properties: {
              [TetrominoType.I]: { type: Type.STRING },
              [TetrominoType.J]: { type: Type.STRING },
              [TetrominoType.L]: { type: Type.STRING },
              [TetrominoType.O]: { type: Type.STRING },
              [TetrominoType.S]: { type: Type.STRING },
              [TetrominoType.T]: { type: Type.STRING },
              [TetrominoType.Z]: { type: Type.STRING },
            },
            required: ["I", "J", "L", "O", "S", "T", "Z"]
          }
        },
        required: ["name", "background", "boardBackground", "gridLines", "textColor", "accentColor", "pieces"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from Gemini");
  
  try {
    return JSON.parse(text) as Theme;
  } catch (e) {
    throw new Error("Failed to parse theme");
  }
};