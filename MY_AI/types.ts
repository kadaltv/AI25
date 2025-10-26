
import type { Chat } from "@google/genai";

export interface StoryboardPanel {
  scene: string;
  prompt: string;
  imageUrl: string;
  isLoading: boolean;
  error?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface ChatState {
    chatSession: Chat | null;
    messages: ChatMessage[];
    userInput: string;
    isLoading: boolean;
    error: string | null;
}
