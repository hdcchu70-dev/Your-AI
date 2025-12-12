
import React, { useRef, useEffect } from 'react';
import { ChatMessage as ChatMessageType, UserProfile, Theme } from '../types';
import ChatMessage from './ChatMessage';
import WelcomeScreen from './WelcomeScreen';

interface ChatWindowProps {
  messages: ChatMessageType[];
  userProfile: UserProfile;
  theme: Theme;
  onMoveReportToExplain: (reportText: string) => void;
  onAskQuestion: (question: string) => void;
  textGenerationMode: 'quick' | 'deep' | 'explain' | 'source' | 'report' | 'live';
}

const ChatWindow: React.FC<ChatWindowProps> = ({ messages, userProfile, theme, onMoveReportToExplain, onAskQuestion, textGenerationMode }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div ref={scrollRef} className={`flex-1 overflow-y-auto ${theme.classes.chatWindow} flex flex-col`}>
       {messages.length === 0 ? (
          <WelcomeScreen 
            theme={theme}
            userProfile={userProfile}
            textGenerationMode={textGenerationMode}
          />
      ) : (
        <div className="pt-4 mt-auto">
          {messages.map((msg) => (
            <ChatMessage 
              key={msg.id} 
              message={msg} 
              userProfile={userProfile} 
              theme={theme}
              onMoveReportToExplain={onMoveReportToExplain}
              onAskQuestion={onAskQuestion}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default ChatWindow;