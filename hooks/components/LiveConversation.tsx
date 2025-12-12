

import React, { useEffect, useRef, useState } from 'react';
import { Theme, UserProfile } from '../types';
import { useLiveApi } from '../hooks/useLiveApi';
import { StopIcon, LiveAudioIcon, CloseIcon, YourAiChipIcon, ChatIcon } from './icons';
import { Avatars } from './icons';

interface LiveConversationProps {
    theme: Theme;
    onClose: () => void;
    userProfile: UserProfile;
}

const LiveConversation: React.FC<LiveConversationProps> = ({ theme, onClose, userProfile }) => {
    const { isSessionActive, isConnecting, transcript, error, startSession, stopSession } = useLiveApi();
    const scrollRef = useRef<HTMLDivElement>(null);
    const [selectedVoice, setSelectedVoice] = useState<'male' | 'female'>(userProfile.voice);
    
    // Logic to resolve Avatar logic same as Header
    const AvatarComponent = userProfile.avatarUrl ? 
      () => <img src={userProfile.avatarUrl} alt="User Avatar" className="w-full h-full object-cover rounded-full" /> : 
      (Avatars[userProfile.avatarId] || Avatars.avatar1);
      
    const UserAvatar = Avatars[userProfile.avatarId] || Avatars.avatar1;

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [transcript]);

    const AiAvatar = () => {
        const containerClass = theme.name === 'Dark' ? 'bg-gray-700' : 'bg-black';
        const iconClass = 'text-white';
        return (
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${containerClass}`}>
                <YourAiChipIcon className={`w-5 h-5 ${iconClass}`} />
            </div>
        );
    };
    
    const handleStartSession = () => {
        const voiceName = selectedVoice === 'male' ? 'Puck' : 'Kore';
        startSession(voiceName);
    };

    const getStatusText = () => {
        if (error) return "Error";
        if (isConnecting) return "Connecting...";
        if (isSessionActive) return "Live";
        return "Ready";
    }

    if (error) {
        return (
            <div className="flex-1 flex flex-col h-full w-full bg-black relative text-white items-center justify-center p-4 text-center">
                <button 
                    onClick={onClose} 
                    className={`absolute top-4 right-4 p-2 rounded-full text-white/70 hover:bg-white/10 hover:text-white`}
                    aria-label="Back to chat"
                >
                    <ChatIcon className="w-6 h-6" />
                </button>

                <div className="flex flex-col items-center justify-center flex-1">
                    <p className="text-red-500 text-lg mb-4 max-w-sm">{error}</p>
                    <div className="flex items-center gap-2 text-gray-400 mb-8">
                        <span className="h-2 w-2 rounded-full bg-gray-500"></span>
                        <span>Error</span>
                    </div>

                    <button
                        onClick={handleStartSession}
                        className="w-24 h-24 rounded-full bg-white hover:bg-gray-200 transition-colors flex items-center justify-center text-black font-semibold text-lg"
                        aria-label="Try again"
                    >
                        Retry
                    </button>
                </div>
                
                <p className={`text-xs text-gray-500 mb-4`}>
                    Live conversation is an experimental feature.
                </p>
            </div>
        );
    }

    return (
        <div className={`flex-1 flex flex-col h-full w-full relative ${theme.classes.chatWindow}`}>
             {/* Custom Header for Live Mode */}
            <header className="absolute top-0 left-0 right-0 p-2 sm:p-3 z-10 grid grid-cols-3 items-center">
                <div className="flex justify-start">
                    <div className="w-9 h-9 rounded-full overflow-hidden">
                         <AvatarComponent className="w-full h-full object-cover" />
                    </div>
                </div>
                <div className="flex justify-center items-center gap-2 font-semibold text-lg sm:text-xl">
                    <YourAiChipIcon className="w-6 h-6" />
                    <span className="hidden sm:inline">YourAI</span>
                </div>
                <div className="flex justify-end">
                    <button 
                        onClick={onClose} 
                        className={`p-2 rounded-full transition-colors ${theme.classes.headerButton}`}
                        aria-label="Back to Chat"
                    >
                        <ChatIcon className="w-6 h-6" />
                    </button>
                </div>
            </header>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 pt-16 space-y-4">
                {transcript.map((item, index) => (
                    <div key={index} className={`w-full py-2 flex items-end gap-3 ${item.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                       {item.sender === 'ai' && (
                            <div className="flex-shrink-0"><AiAvatar /></div>
                        )}
                        <div className={`rounded-2xl p-3 max-w-xl text-base ${item.sender === 'user' ? theme.classes.messageUser + ' ' + theme.classes.messageUserText : theme.classes.messageAi + ' ' + theme.classes.messageAiText}`}>
                           <p className="font-bold">{item.sender === 'user' ? "You" : 'YourAI'}</p>
                           <p className="mt-1">{item.text}</p>
                        </div>
                        {item.sender === 'user' && (
                             <div className="flex-shrink-0"><UserAvatar className="w-8 h-8 rounded-full" /></div>
                        )}
                    </div>
                ))}
            </div>
            <div className="p-4 bg-transparent">
                 <div className="max-w-3xl mx-auto flex flex-col items-center gap-6">
                    {/* Voice Selection */}
                    {!isSessionActive && !isConnecting && (
                        <div className="flex items-center gap-1 bg-black/5 dark:bg-white/10 p-1 rounded-full">
                            <button 
                                onClick={() => setSelectedVoice('female')}
                                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${selectedVoice === 'female' ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                            >
                                Female
                            </button>
                            <button 
                                onClick={() => setSelectedVoice('male')}
                                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${selectedVoice === 'male' ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                            >
                                Male
                            </button>
                        </div>
                    )}

                    <div className="flex items-center gap-3 text-sm">
                       <span className={`relative flex h-3 w-3`}>
                            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isSessionActive ? 'bg-red-400' : ''} opacity-75`}></span>
                            <span className={`relative inline-flex rounded-full h-3 w-3 ${isSessionActive ? 'bg-red-500' : 'bg-gray-400'}`}></span>
                        </span>
                        <span>{getStatusText()}</span>
                    </div>

                    <button
                        onClick={isSessionActive ? stopSession : handleStartSession}
                        disabled={isConnecting}
                        className={`w-20 h-20 rounded-full flex items-center justify-center transition-colors ${isSessionActive ? 'bg-red-600 hover:bg-red-500 text-white' : theme.classes.button} disabled:opacity-50`}
                    >
                        {isSessionActive ? <StopIcon className="w-8 h-8" /> : <LiveAudioIcon className="w-8 h-8" />}
                    </button>
                    <p className={`text-xs text-center ${theme.classes.disclaimer}`}>
                        Live conversation is an experimental feature.
                    </p>
                 </div>
            </div>
        </div>
    );
};

export default LiveConversation;