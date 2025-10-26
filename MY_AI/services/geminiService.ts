import { GoogleGenAI, Type, Chat, Modality } from "@google/genai";

const getGeminiAI = () => {
    // Ensure API key is available
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
    }
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export interface ScenePrompt {
  scene: string;
  prompt: string;
}

export const parseScriptToPrompts = async (script: string): Promise<ScenePrompt[]> => {
  try {
    const ai = getGeminiAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: script,
      config: {
        systemInstruction: `You are an expert film director's assistant. Your task is to analyze a script and break it down into key visual moments or scenes. For each moment, you must generate a highly detailed and artistic prompt for an AI image generator (like Imagen). This prompt should vividly describe the setting, characters, actions, emotions, lighting, color palette, and a specific camera shot (e.g., 'extreme close-up', 'cinematic wide shot', 'dutch angle'). The goal is to create a prompt that will generate a visually stunning and story-relevant image. Output the result as a valid JSON array. Each object in the array must have two keys: "scene" containing the original script text for that moment, and "prompt" for the generated image prompt.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              scene: {
                type: Type.STRING,
                description: "The original scene description or key moment from the script."
              },
              prompt: {
                type: Type.STRING,
                description: "A detailed visual prompt for an image generation model."
              }
            },
            required: ["scene", "prompt"]
          }
        }
      }
    });
    
    const jsonString = response.text.trim();
    const sanitizedJsonString = jsonString.replace(/^```json\s*|```$/g, '');
    return JSON.parse(sanitizedJsonString) as ScenePrompt[];
  } catch (error) {
    console.error("Error parsing script to prompts:", error);
    throw new Error("Failed to parse script. The AI model might have returned an invalid format.");
  }
};

export const generateImage = async (prompt: string, aspectRatio: '1:1' | '16:9' | '9:16' | '4:3' | '3:4' = '16:9'): Promise<string> => {
  try {
    const ai = getGeminiAI();
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: prompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: aspectRatio,
      },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
      const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
      return `data:image/jpeg;base64,${base64ImageBytes}`;
    }
    throw new Error("No image was generated.");
  } catch (error) {
    console.error("Error generating image:", error);
    throw new Error("Failed to generate image. Please check your prompt and API key.");
  }
};

const base64ToParts = (base64Data: string) => {
    const match = base64Data.match(/^data:(.+);base64,(.+)$/);
    if (!match) {
        throw new Error("Invalid base64 string format");
    }
    const mimeType = match[1];
    const data = match[2];
    return { mimeType, data };
};

export const editImage = async (prompt: string, imageBase64s: string[]): Promise<string> => {
    try {
        if (imageBase64s.length === 0) {
            throw new Error("At least one image must be provided for editing.");
        }
        const ai = getGeminiAI();

        const imageParts = imageBase64s.map(base64 => {
            const { data, mimeType } = base64ToParts(base64);
            return { inlineData: { data, mimeType } };
        });
        
        const textPart = { text: prompt };
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [...imageParts, textPart] },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const base64ImageBytes: string = part.inlineData.data;
                const responseMimeType = part.inlineData.mimeType;
                return `data:${responseMimeType};base64,${base64ImageBytes}`;
            }
        }
        throw new Error("No edited image was generated.");

    } catch (error) {
        console.error("Error editing image:", error);
        throw new Error("Failed to edit image. Please check your prompt and image.");
    }
};


export const startChat = (): Chat => {
  const ai = getGeminiAI();
  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: 'You are a friendly and knowledgeable creative assistant for writers and filmmakers. Provide helpful advice, brainstorming ideas, and constructive feedback.',
    },
  });
};

export const sendMessage = async (chat: Chat, message: string): Promise<string> => {
  try {
    const response = await chat.sendMessage({ message });
    return response.text;
  } catch (error) {
    console.error("Error sending message:", error);
    throw new Error("Failed to get a response from the assistant.");
  }
};