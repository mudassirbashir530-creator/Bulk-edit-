
import { GoogleGenAI, Type } from "@google/genai";
import { LogoPosition } from "../types";

export interface SmartPlacement {
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  padding: number;
}

export const getSmartLogoPosition = async (imageBase64: string): Promise<SmartPlacement> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const base64Data = imageBase64.split(',')[1] || imageBase64;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data,
            },
          },
          {
            text: "Role: You are an E-commerce Image Analyst. Task: Analyze the provided product image and find the best 'Negative Space' (empty area) for a brand logo. Logic: Locate the main product in the image. Identify the four corners: Top-Left, Top-Right, Bottom-Left, Bottom-Right. Choose the corner that is furthest from the product and has a clean/solid background. Constraint: Never place the logo on top of the product. If all corners are busy, default to 'bottom-right'. Return ONLY a JSON object like this: {\"position\": \"top-right\", \"padding\": 50}.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            position: {
              type: Type.STRING,
              description: "The ideal corner for the logo",
              enum: ["top-left", "top-right", "bottom-left", "bottom-right", "center"]
            },
            padding: {
              type: Type.NUMBER,
              description: "Suggested padding in pixels (scaled to 1000px width base)"
            }
          },
          required: ["position", "padding"]
        }
      }
    });

    try {
      const data = JSON.parse(response.text || "{}");
      return {
        position: data.position?.toLowerCase() || 'bottom-right',
        padding: data.padding || 50
      };
    } catch (e) {
      return { position: 'bottom-right', padding: 50 };
    }
  } catch (error) {
    console.error("Gemini AI Analysis failed, using fallback:", error);
    return { position: 'bottom-right', padding: 50 };
  }
};
