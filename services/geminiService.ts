
import { GoogleGenAI } from "@google/genai";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async analyzeDataset(csvData: string): Promise<string> {
    const prompt = `
      Perform a deep analytical dive into this student performance dataset. 
      
      Tasks:
      1. Explain the dataset in simple terms for a non-technical user.
      2. Briefly define what each column (age, study_hours, avg_grade, passed) represents.
      3. Identify which features (age, study_hours, or avg_grade) are the most important predictors for the 'passed' status. 
      4. Explain the 'Why' behind these predictors by citing specific patterns in the data (e.g., comparing students with high study hours vs high grades).
      5. Provide a "Key Takeaway" for a student looking to improve their chances of passing.

      --- START OF DATA ---
      ${csvData.slice(0, 8000)}
      --- END OF DATA ---
      
      Format the output with clear headings and bullet points. Use a professional yet encouraging tone.
    `;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      return response.text || "Could not generate analysis.";
    } catch (error) {
      console.error("Gemini analysis failed:", error);
      throw new Error("Failed to analyze data with Gemini AI.");
    }
  }
}

export const geminiService = new GeminiService();
