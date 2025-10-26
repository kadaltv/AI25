import React, { useState, useCallback } from 'react';
import { StoryboardGenerator } from './components/StoryboardGenerator';
import { ChatBot } from './components/ChatBot';
import { ImageGenerator } from './components/ImageGenerator';
import { Clapperboard, MessageSquare, Image as ImageIcon } from './components/Icons';
import { TabButton } from './components/TabButton';

type ActiveTab = 'storyboard' | 'chat' | 'image';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('image');

  const renderContent = useCallback(() => {
    switch (activeTab) {
      case 'storyboard':
        return <StoryboardGenerator />;
      case 'chat':
        return <ChatBot />;
      case 'image':
        return <ImageGenerator />;
      default:
        return null;
    }
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-7xl mx-auto">
        <header className="text-center mb-6">
          <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight">
            Image Generator <span className="text-purple-400">KADAL AI</span>
          </h1>
          <p className="mt-2 text-lg text-gray-400">
            Create stunning visuals with the power of AI.
          </p>
        </header>

        <div className="w-full bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700 shadow-2xl overflow-hidden">
          <nav className="flex items-center justify-center border-b border-gray-700 p-2 bg-gray-900/30">
            <TabButton
              isActive={activeTab === 'image'}
              onClick={() => setActiveTab('image')}
              icon={<ImageIcon className="w-5 h-5" />}
              label="Image Generator"
            />
            <TabButton
              isActive={activeTab === 'storyboard'}
              onClick={() => setActiveTab('storyboard')}
              icon={<Clapperboard className="w-5 h-5" />}
              label="Storyboard"
            />
            <TabButton
              isActive={activeTab === 'chat'}
              onClick={() => setActiveTab('chat')}
              icon={<MessageSquare className="w-5 h-5" />}
              label="Chat Assistant"
            />
          </nav>
          
          <main className="p-4 sm:p-6 min-h-[calc(100vh-200px)]">
            {renderContent()}
          </main>
        </div>
      </div>
    </div>
  );
};

export default App;