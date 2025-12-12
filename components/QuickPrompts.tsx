
import React from 'react';
import { Theme, UserProfile } from '../types';
import { YourAiChipIcon } from './icons';

interface QuickPromptsProps {
  onClick: (prompt: string) => void;
  theme: Theme;
  userProfile: UserProfile;
}

const QuickPrompts: React.FC<QuickPromptsProps> = ({ onClick, theme, userProfile }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8 lg:pt-20">
      <YourAiChipIcon className={`w-16 h-16 lg:w-20 lg:h-20 mb-5 ${userProfile.theme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`} />
      <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-semibold mb-8 lg:mb-10 ${userProfile.theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>
        How can I help you today?
      </h1>
    </div>
  );
};

export default QuickPrompts;
