
import React from 'react';
import { AppMode, Theme } from '../types';
// Import icons for Source and Report modes.
import { ChatIcon, EditIcon, ImageIcon, ThinkingIcon, LiveAudioIcon, SourceIcon, DocumentTextIcon } from './icons';

interface ThinkingDisplayProps {
  mode: AppMode | null;
  theme: Theme;
}

const LoadingIndicator = () => (
    <div className="flex items-center space-x-1">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce-dot [animation-delay:-0.32s]"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce-dot [animation-delay:-0.16s]"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce-dot"></div>
    </div>
);


// Add entries for Source and Report modes to cover all AppMode variants and resolve the compile error.
const ModeDetails: { [key in AppMode]: { text: string; icon: React.FC<{className?: string}> } } = {
  [AppMode.Chat]: { text: "Chatting", icon: ChatIcon },
  [AppMode.Imagine]: { text: "Imagining", icon: ImageIcon },
  [AppMode.Edit]: { text: "Editing", icon: EditIcon },
  [AppMode.Think]: { text: "Thinking", icon: ThinkingIcon },
  [AppMode.Live]: { text: "Connecting", icon: LiveAudioIcon },
  [AppMode.Source]: { text: "Finding sources", icon: SourceIcon },
  [AppMode.Report]: { text: "Generating report", icon: DocumentTextIcon },
};

const ThinkingDisplay: React.FC<ThinkingDisplayProps> = ({ mode, theme }) => {
  if (!mode) {
    return null;
  }

  const { text, icon: Icon } = ModeDetails[mode];

  return (
    <div className={`w-full ${theme.classes.body}`}>
      <div className="max-w-3xl mx-auto px-4 pb-2">
        <div className={`inline-flex items-center gap-2 text-base px-3 py-1.5 rounded-full ${theme.classes.messageAi} border ${theme.name === 'Light' ? 'border-gray-200' : 'border-gray-700'}`}>
          <Icon className="w-4 h-4" />
          <span>{text}</span>
          <LoadingIndicator />
        </div>
      </div>
    </div>
  );
};

export default ThinkingDisplay;
