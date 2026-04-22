import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface Landmark {
  name: string;
  description: string;
  distance: string;
  category: "Historical" | "Famous" | "Nature" | "Architecture" | "Other";
  fact: string;
}

export async function getNearbyLandmarks(lat: number, lng: number): Promise<Landmark[]> {
  const prompt = `I am driving near coordinates (${lat}, ${lng}). 
  Identify 1-3 famous things, landmarks, or historical sites within a 5km radius of this point.
  Provide details in a structured format.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              description: { type: Type.STRING },
              distance: { type: Type.STRING, description: "Estimated distance like '1km' or '500m'" },
              category: { 
                type: Type.STRING, 
                enum: ["Historical", "Famous", "Nature", "Architecture", "Other"] 
              },
              fact: { type: Type.STRING, description: "A short interesting trivia fact for the driver" }
            },
            required: ["name", "description", "distance", "category", "fact"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text) as Landmark[];
  } catch (error) {
    console.error("Error fetching landmarks:", error);
    return [];
  }
}
