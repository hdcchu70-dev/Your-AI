

import React from 'react';
import { Theme, UserProfile, TextGenerationMode } from '../types';
import { YourAiChipIcon } from './icons';

interface WelcomeScreenProps {
  // FIX: Added 'source' to the type to match the props passed from ChatWindow.
  textGenerationMode: TextGenerationMode;
  theme: Theme;
  userProfile: UserProfile;
}

// FIX: Destructured textGenerationMode from props to make it accessible inside the component.
const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ userProfile, theme, textGenerationMode }) => {
    const greeting = userProfile.username === 'Explorer' ? "How can I help you today?" : `How can I help you today, ${userProfile.username}?`;
    
    if (textGenerationMode === 'explain') {
        const isDark = theme.name === 'Dark';
        return (
             <div className={`flex flex-col items-center justify-center h-full text-center px-4 py-8 ${isDark ? 'bg-[#111827] text-white' : 'bg-gray-50 text-gray-800'}`}>
                <YourAiChipIcon className={`w-24 h-24 mb-6 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
                <h1 className={`text-3xl sm:text-4xl font-bold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                    Learning Workspace
                </h1>
                <p className={`mt-3 text-lg max-w-md ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Add a source from the left panel to get started. Select documents and ask me anything!
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8">
            <YourAiChipIcon className={`w-24 h-24 mb-6 ${theme.name === 'dark' ? 'text-gray-700' : 'text-gray-300'}`} />
            <h1 className={`text-3xl sm:text-4xl font-bold ${theme.name === 'dark' ? 'text-white' : 'text-gray-800'}`}>
                {greeting}
            </h1>
            <p className={`mt-3 text-lg max-w-md ${theme.name === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                You can ask me anything, start a deep thinking session, or switch to the 'Explain Me' mode for in-depth learning.
            </p>
        </div>
    );
};

export default WelcomeScreen;