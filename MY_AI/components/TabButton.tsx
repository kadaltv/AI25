
import React from 'react';

interface TabButtonProps {
  isActive: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}

export const TabButton: React.FC<TabButtonProps> = ({ isActive, onClick, icon, label }) => {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-center gap-2 px-3 sm:px-6 py-3 text-sm sm:text-base font-semibold rounded-md transition-colors duration-200 ${
        isActive
          ? 'bg-purple-600 text-white'
          : 'text-gray-300 hover:bg-gray-700/50'
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
};
