
import React, { useState, useEffect, useRef } from 'react';
import { AppMode, ChatMessage, UserProfile, themes, Conversation, Source, GeneratedItem, MindMapNode, Flashcard, QuizQuestion, Theme, TextGenerationMode } from './types';
import * as geminiService from './services/geminiService';
import ChatWindow from './components/ChatWindow';
import InputArea from './components/InputArea';
import ChatHistorySidebar from './components/ChatHistorySidebar';
import Header from './components/Header';
import LiveConversation from './components/LiveConversation';
import SignIn from './components/SignIn';
import PersonalizationModal from './components/PersonalizationModal';
import AddSourceModal from './components/AddSourceModal';

// Helper to extract text from PDF. This is a simplified placeholder.
async function extractTextFromPdf(file: File): Promise<string> {
    return new Promise((resolve) => {
        setTimeout(() => resolve(`[Text content from ${file.name}]`), 500);
    });
}

const useMediaQuery = (query: string) => {
    const [matches, setMatches] = useState(window.matchMedia(query).matches);

    useEffect(() => {
        const mediaQueryList = window.matchMedia(query);
        const listener = (event: MediaQueryListEvent) => setMatches(event.matches);
        
        mediaQueryList.addEventListener('change', listener);
        
        if (mediaQueryList.matches !== matches) {
            setMatches(mediaQueryList.matches);
        }

        return () => mediaQueryList.removeEventListener('change', listener);
    }, [query, matches]);

    return matches;
};

const App: React.FC = () => {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [theme, setTheme] = useState<Theme>(themes.light);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // App Modes and UI State
  const [textGenerationMode, setTextGenerationMode] = useState<TextGenerationMode>('quick');
  const [isAddSourceModalOpen, setIsAddSourceModalOpen] = useState(false);
  const [activeSources, setActiveSources] = useState<Source[]>([]);
  const [showPersonalizationModal, setShowPersonalizationModal] = useState(false);
  
  const currentMessages = conversations.find(c => c.id === currentConversationId)?.messages || [];

  // Initialize theme based on user profile
  useEffect(() => {
    if (userProfile) {
      setTheme(themes[userProfile.theme] || themes.light);
      if (userProfile.theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [userProfile]);

  const handleSignIn = (username: string, avatarId: string, themeKey: 'light' | 'dark', age: string, hobbies: string) => {
    const newProfile: UserProfile = { username, avatarId, theme: themeKey, voice: 'female', age, hobbies };
    setUserProfile(newProfile);
    createNewConversation();
  };

  const handleProfileChange = (newProfile: UserProfile) => {
    setUserProfile(newProfile);
  };
  
  const createNewConversation = () => {
    const newId = Date.now().toString();
    const newConversation: Conversation = {
      id: newId,
      title: 'New Chat',
      timestamp: Date.now(),
      messages: []
    };
    setConversations(prev => [...prev, newConversation]);
    setCurrentConversationId(newId);
    setActiveSources([]);
    setIsSidebarOpen(false);
    
    // Reset mode on new chat
    setTextGenerationMode('quick');
  };

  const updateCurrentConversation = (updater: (convo: Conversation) => Conversation) => {
    setConversations(prev => prev.map(c => c.id === currentConversationId ? updater(c) : c));
  };

  const addMessageToCurrent = (message: ChatMessage) => {
    updateCurrentConversation(convo => ({
      ...convo,
      messages: [...convo.messages, message]
    }));
  };

  const handleSendMessage = async (prompt: string) => {
    if (!currentConversationId || !userProfile) return;

    // Generate title for new conversations
    const currentConvo = conversations.find(c => c.id === currentConversationId);
    if (currentConvo && currentConvo.messages.length === 0) {
        geminiService.generateTitle(prompt).then(title => {
            updateCurrentConversation(c => ({ ...c, title }));
        });
    }

    const newMessageId = Date.now().toString();
    const userMessage: ChatMessage = {
      id: newMessageId,
      sender: 'user',
      text: prompt,
      mode: textGenerationMode === 'explain' ? AppMode.Source : AppMode.Chat,
    };
    
    // Check if we need personalization first for Explain Mode
    if (textGenerationMode === 'explain' && (!userProfile.age || !userProfile.hobbies)) {
        setShowPersonalizationModal(true);
        return; 
    }

    addMessageToCurrent(userMessage);
    setIsLoading(true);

    const aiMessageId = (Date.now() + 1).toString();
    const aiMessagePlaceholder: ChatMessage = {
      id: aiMessageId,
      sender: 'ai',
      isLoading: true,
      mode: textGenerationMode === 'explain' ? AppMode.Source : AppMode.Chat, // Default mode for placeholder
    };
    addMessageToCurrent(aiMessagePlaceholder);

    try {
        let responseText = '';
        let sources: Source[] = [];
        let imageUrls: string[] = [];
        let explanationPoints: any[] | undefined;
        let generatedItem: GeneratedItem | undefined;
        let mode: AppMode = AppMode.Chat;

        const activeSourceContext = activeSources.length > 0 ? activeSources : undefined;

        if (textGenerationMode === 'explain') {
            mode = AppMode.Source;
            const result = await geminiService.generateExplainResponse(prompt, userProfile);
            responseText = result.text;
            sources = result.sources;
            imageUrls = result.imageUrls;
        } else if (textGenerationMode === 'deep') {
             mode = AppMode.Think;
             responseText = await geminiService.generateComplexText(prompt, activeSourceContext);
        } else if (textGenerationMode === 'report') {
             mode = AppMode.Report;
             const result = await geminiService.generateReport(prompt, activeSourceContext);
             responseText = result.reportText;
             imageUrls = result.imageUrls;
             sources = result.sources.map((s, i) => ({
                 id: `src-${i}`,
                 name: s.title,
                 type: 'web',
                 content: s.summary,
                 uri: s.uri,
                 summary: s.summary
             }));
        } else {
             // Quick / Default / Image Mode
             
             // Detect Image Editing Intent: User has active image source AND prompts to change it
             const hasImageSource = activeSources.some(s => s.type === 'image');
             const isImageEditingPrompt = hasImageSource && /^(edit|change|modify|make|turn|transform|update|add|remove|convert|style)/i.test(prompt);
             
             // Detect Image Generation Intent: User explicitly asks to generate/draw/create an image
             const isImageGenerationPrompt = /^(generate|create|draw|make|show me|render|sketch|paint) (an? )?(image|picture|photo|drawing|illustration|sketch|painting|art)/i.test(prompt);

             if (isImageEditingPrompt) {
                 mode = AppMode.Edit;
                 const imageSource = activeSources.find(s => s.type === 'image');
                 if (imageSource && imageSource.file) {
                     const result = await geminiService.editImage(prompt, imageSource.file);
                     responseText = result.text;
                     imageUrls = result.imageUrls;
                 }
             } else if (isImageGenerationPrompt) {
                 mode = AppMode.Imagine;
                 const result = await geminiService.generateImage(prompt);
                 responseText = result.text;
                 imageUrls = result.imageUrls;
             } else {
                 // Standard text generation
                 responseText = await geminiService.generateText(prompt, activeSourceContext);
             }
        }

        updateCurrentConversation(convo => ({
            ...convo,
            messages: convo.messages.map(msg => {
                if (msg.id === aiMessageId) {
                    return {
                        ...msg,
                        isLoading: false,
                        text: responseText,
                        sources: sources.length > 0 ? sources.map(s => ({ title: s.name, uri: s.uri || '', summary: s.summary || '' })) : undefined,
                        imageUrls,
                        explanationPoints,
                        mode: mode, 
                        generatedItem
                    };
                }
                return msg;
            })
        }));

    } catch (error) {
      console.error("Error generating response:", error);
      updateCurrentConversation(convo => ({
        ...convo,
        messages: convo.messages.map(msg => 
          msg.id === aiMessageId ? { ...msg, isLoading: false, text: "I'm sorry, something went wrong. Please try again." } : msg
        )
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteConversation = (id: string) => {
      setConversations(prev => prev.filter(c => c.id !== id));
      if (currentConversationId === id) {
          createNewConversation();
      }
  };
  
  const handleSignOut = () => {
      setUserProfile(null);
      setConversations([]);
      setCurrentConversationId(null);
  };
  
  // Source Management
  const handleFileUpload = async (files: FileList) => {
      const newSources: Source[] = [];
      for (let i = 0; i < files.length; i++) {
          const file = files[i];
          let content = '';
          let type: Source['type'] = 'text';
          
          if (file.type === 'application/pdf') {
              type = 'pdf';
              content = await extractTextFromPdf(file);
          } else if (file.type.startsWith('image/')) {
              type = 'image';
              content = '[Image Content]'; // Placeholder for multimodal
          } else {
              // Assume text
              content = await file.text();
          }
          
          newSources.push({
              id: `file-${Date.now()}-${i}`,
              name: file.name,
              type,
              content,
              file
          });
      }
      setActiveSources(prev => [...prev, ...newSources]);
      setIsAddSourceModalOpen(false);
  };

  const handleAddUrl = async (type: 'web' | 'youtube', url: string) => {
      try {
          // In a real app, we'd fetch content here. For now, use Gemini to summarize/extract.
          const source = await geminiService.summarizeUrl(url, type);
          setActiveSources(prev => [...prev, source]);
          setIsAddSourceModalOpen(false);
      } catch (e) {
          alert("Failed to add URL source. Please try again.");
      }
  };

  const handleAddText = (text: string) => {
      const newSource: Source = {
          id: `text-${Date.now()}`,
          name: 'Copied Text',
          type: 'text',
          content: text
      };
      setActiveSources(prev => [...prev, newSource]);
      setIsAddSourceModalOpen(false);
  };

  const handleMoveReportToExplain = (reportText: string) => {
      setTextGenerationMode('explain');
      // Automatically trigger a follow-up in Explain mode
      handleSendMessage(`Can you explain the key points from this report: ${reportText.substring(0, 100)}...`);
  };

  // Personalization Modal Handler
  const handlePersonalizationSave = (age: string, hobbies: string) => {
      if (userProfile) {
          const updatedProfile = { ...userProfile, age, hobbies };
          setUserProfile(updatedProfile);
          setShowPersonalizationModal(false);
      }
  };
  
  const handleExplainModeEntry = () => {
      setTextGenerationMode('explain');
      // Always show modal when switching to Explain Me mode
      setShowPersonalizationModal(true);
  };

  if (!userProfile) {
    return <SignIn onSignIn={handleSignIn} />;
  }

  const isLiveMode = (textGenerationMode as string) === 'live';

  return (
    <div className={`flex h-screen overflow-hidden ${theme.classes.body} font-sans`}>
      <ChatHistorySidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        userProfile={userProfile}
        onProfileChange={handleProfileChange}
        theme={theme}
        conversations={conversations}
        currentConversationId={currentConversationId}
        loadConversation={setCurrentConversationId}
        onNewChat={createNewConversation}
        onDeleteConversation={handleDeleteConversation}
        onSignOut={handleSignOut}
      />

      <div className="flex-1 flex flex-col h-full relative transition-all duration-300">
        {!isLiveMode && <Header 
            onMenuClick={() => setIsSidebarOpen(true)} 
            onNewChatClick={createNewConversation}
            theme={theme}
            userProfile={userProfile}
        />}

        {/* Personalization Modal */}
        <PersonalizationModal 
            isOpen={showPersonalizationModal}
            onClose={() => setShowPersonalizationModal(false)}
            onSave={handlePersonalizationSave}
            theme={theme}
        />

        {isLiveMode ? (
            <LiveConversation theme={theme} onClose={() => setTextGenerationMode('quick')} userProfile={userProfile} />
        ) : (
            <>
                {/* Explain Me Tab Bar (Replaces Studio Toggle) */}
                {textGenerationMode === 'explain' && (
                     <div className="pt-16 px-4 pb-2 flex justify-center">
                        <div className={`inline-flex rounded-full p-1 ${theme.name === 'Dark' ? 'bg-gray-800' : 'bg-gray-200'}`}>
                             <span className="px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-blue-500 text-white shadow-sm">
                                Learning Mode
                             </span>
                        </div>
                     </div>
                )}
                
                {textGenerationMode !== 'explain' && <div className="h-16" />} {/* Spacer for header */}

                <ChatWindow 
                    messages={currentMessages} 
                    userProfile={userProfile} 
                    theme={theme}
                    onMoveReportToExplain={handleMoveReportToExplain}
                    onAskQuestion={handleSendMessage}
                    textGenerationMode={textGenerationMode}
                />
                
                <InputArea 
                    onSubmit={handleSendMessage} 
                    isLoading={isLoading} 
                    theme={theme}
                    onAddSourceClick={() => setIsAddSourceModalOpen(true)}
                    placeholder={textGenerationMode === 'explain' ? "What do you want to learn about?" : "Type a message..."}
                />

                {/* Mode Switcher Footer */}
                <div className={`p-2 border-t flex justify-around items-center ${theme.name === 'Dark' ? 'border-gray-800 bg-gray-900' : 'border-gray-200 bg-white'}`}>
                    <button 
                        onClick={() => setTextGenerationMode('quick')}
                        className={`p-2 rounded-lg text-xs font-semibold flex flex-col items-center gap-1 ${textGenerationMode === 'quick' ? 'text-blue-500' : 'text-gray-500'}`}
                    >
                        <span>Chat</span>
                    </button>
                    <button 
                        onClick={handleExplainModeEntry}
                        className={`p-2 rounded-lg text-xs font-semibold flex flex-col items-center gap-1 ${textGenerationMode === 'explain' ? 'text-blue-500' : 'text-gray-500'}`}
                    >
                        <span>Explain Me</span>
                    </button>
                    <button 
                        onClick={() => setTextGenerationMode('live')}
                        className={`p-2 rounded-lg text-xs font-semibold flex flex-col items-center gap-1 ${textGenerationMode === 'live' ? 'text-red-500' : 'text-gray-500'}`}
                    >
                        <span>Live</span>
                    </button>
                </div>
            </>
        )}
      </div>

      <AddSourceModal 
          isOpen={isAddSourceModalOpen} 
          onClose={() => setIsAddSourceModalOpen(false)} 
          theme={theme}
          onFileUpload={handleFileUpload}
          onAddUrl={handleAddUrl}
          onAddText={handleAddText}
      />
    </div>
  );
};

export default App;
