
import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Chat } from '@google/genai';
import { ChatState, ChatMessage } from '../types';
import { startChat, sendMessage } from '../services/geminiService';
import { SendHorizonal, Bot } from './Icons';
import { Spinner } from './Spinner';

const ChatBubble: React.FC<{ message: ChatMessage }> = ({ message }) => {
    const isModel = message.role === 'model';
    return (
        <div className={`flex items-start gap-3 ${isModel ? '' : 'justify-end'}`}>
            {isModel && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center">
                    <Bot className="w-5 h-5 text-white" />
                </div>
            )}
            <div className={`max-w-xs md:max-w-md lg:max-w-2xl px-4 py-3 rounded-2xl ${isModel ? 'bg-gray-700 rounded-tl-none' : 'bg-purple-600 text-white rounded-br-none'}`}>
                <p className="text-sm leading-relaxed">{message.text}</p>
            </div>
        </div>
    );
};

export const ChatBot: React.FC = () => {
    const [state, setState] = useState<ChatState>({
        chatSession: null,
        messages: [],
        userInput: '',
        isLoading: false,
        error: null,
    });
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        try {
            const chat = startChat();
            setState(prev => ({ 
                ...prev, 
                chatSession: chat,
                messages: [{ role: 'model', text: "Hello! I'm your creative assistant. How can I help you with your project today?" }]
            }));
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : "Could not initialize chat session.";
            setState(prev => ({ ...prev, error: errorMessage }));
        }
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [state.messages]);

    const handleSendMessage = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        const { userInput, chatSession, isLoading, messages } = state;
        if (!userInput.trim() || !chatSession || isLoading) return;

        const newMessages: ChatMessage[] = [...messages, { role: 'user', text: userInput }];
        setState(prev => ({ ...prev, messages: newMessages, userInput: '', isLoading: true, error: null }));

        try {
            const responseText = await sendMessage(chatSession, userInput);
            setState(prev => ({
                ...prev,
                messages: [...newMessages, { role: 'model', text: responseText }],
                isLoading: false,
            }));
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
            setState(prev => ({ ...prev, isLoading: false, error: errorMessage }));
        }
    }, [state]);

    return (
        <div className="flex flex-col h-full max-w-4xl mx-auto">
            <div className="flex-grow p-4 space-y-6 overflow-y-auto">
                {state.messages.map((msg, index) => (
                    <ChatBubble key={index} message={msg} />
                ))}
                {state.isLoading && (
                    <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center">
                           <Bot className="w-5 h-5 text-white" />
                        </div>
                        <div className="max-w-xs px-4 py-3 rounded-2xl bg-gray-700 rounded-tl-none">
                            <Spinner />
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            {state.error && <div className="bg-red-900/50 text-red-300 p-3 mx-4 rounded-lg text-sm">{state.error}</div>}
            <div className="p-4 border-t border-gray-700">
                <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                    <input
                        type="text"
                        value={state.userInput}
                        onChange={(e) => setState(prev => ({...prev, userInput: e.target.value}))}
                        placeholder="Ask for feedback, ideas, or help..."
                        className="flex-grow p-3 bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                        disabled={state.isLoading}
                    />
                    <button
                        type="submit"
                        disabled={state.isLoading || !state.userInput.trim()}
                        className="p-3 bg-purple-600 text-white rounded-lg disabled:bg-purple-800 disabled:cursor-not-allowed hover:bg-purple-500 transition-colors"
                    >
                        <SendHorizonal className="w-6 h-6" />
                    </button>
                </form>
            </div>
        </div>
    );
};
