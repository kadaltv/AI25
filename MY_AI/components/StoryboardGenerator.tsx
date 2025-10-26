
import React, { useState, useCallback } from 'react';
import { StoryboardPanel } from '../types';
import { parseScriptToPrompts, generateImage } from '../services/geminiService';
import { Spinner } from './Spinner';
import { UploadCloud, Wand2 } from './Icons';

export const StoryboardGenerator: React.FC = () => {
  const [scriptContent, setScriptContent] = useState<string>('');
  const [panels, setPanels] = useState<StoryboardPanel[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setScriptContent(e.target?.result as string);
        setError(null);
        setPanels([]);
      };
      reader.readAsText(file);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!scriptContent.trim()) {
      setError("Script content cannot be empty.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setPanels([]);

    try {
      const scenePrompts = await parseScriptToPrompts(scriptContent);
      if (scenePrompts.length === 0) {
        setError("Could not extract any scenes from the script.");
        setIsLoading(false);
        return;
      }
      
      const initialPanels = scenePrompts.map(p => ({ ...p, imageUrl: '', isLoading: true }));
      setPanels(initialPanels);

      await Promise.all(initialPanels.map(async (panel, index) => {
        try {
          const imageUrl = await generateImage(panel.prompt);
          setPanels(prev => prev.map((p, i) => i === index ? { ...p, imageUrl, isLoading: false } : p));
        } catch (imgError) {
          const errorMessage = imgError instanceof Error ? imgError.message : "Image generation failed.";
          setPanels(prev => prev.map((p, i) => i === index ? { ...p, isLoading: false, error: errorMessage } : p));
        }
      }));

    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [scriptContent]);

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full">
      {/* Left Panel: Script Input */}
      <div className="lg:w-1/3 flex flex-col gap-4">
        <h2 className="text-2xl font-bold text-white">1. Your Script</h2>
        <div className="relative flex-grow">
          <textarea
            value={scriptContent}
            onChange={(e) => setScriptContent(e.target.value)}
            placeholder="Paste your script here or upload a file..."
            className="w-full h-full min-h-[200px] lg:min-h-0 p-4 bg-gray-900 border border-gray-700 rounded-lg resize-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
            <label htmlFor="file-upload" className="w-full sm:w-1/2 flex items-center justify-center gap-2 px-4 py-3 bg-gray-700 text-white font-semibold rounded-lg cursor-pointer hover:bg-gray-600 transition-colors">
                <UploadCloud className="w-5 h-5" />
                Upload File
            </label>
            <input id="file-upload" type="file" className="hidden" accept=".txt,.md" onChange={handleFileChange} />
            <button
                onClick={handleGenerate}
                disabled={isLoading || !scriptContent}
                className="w-full sm:w-1/2 flex items-center justify-center gap-2 px-4 py-3 bg-purple-600 text-white font-semibold rounded-lg disabled:bg-purple-800 disabled:cursor-not-allowed hover:bg-purple-500 transition-colors"
            >
                {isLoading ? <Spinner /> : <Wand2 className="w-5 h-5" />}
                Generate Storyboard
            </button>
        </div>
      </div>

      {/* Right Panel: Storyboard Output */}
      <div className="lg:w-2/3 flex flex-col">
        <h2 className="text-2xl font-bold text-white mb-4">2. Generated Storyboard</h2>
        {error && <div className="bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg mb-4">{error}</div>}
        <div className="flex-grow bg-gray-900 border border-gray-700 rounded-lg p-4 overflow-y-auto">
          {panels.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {panels.map((panel, index) => (
                <div key={index} className="bg-gray-800 rounded-lg overflow-hidden border border-gray-700 flex flex-col">
                  <div className="aspect-video bg-gray-700 flex items-center justify-center relative">
                    {panel.isLoading && <Spinner size="lg" />}
                    {panel.error && <div className="text-red-400 text-sm p-4 text-center">{panel.error}</div>}
                    {panel.imageUrl && <img src={panel.imageUrl} alt={`Storyboard panel for scene ${index + 1}`} className="w-full h-full object-cover" />}
                  </div>
                  <div className="p-4 flex-grow">
                    <p className="text-gray-300 text-sm">{panel.scene}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              {isLoading ? 'Generating scenes and images...' : 'Your storyboard will appear here.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
