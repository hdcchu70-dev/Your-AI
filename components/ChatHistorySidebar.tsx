
import React, { useRef } from 'react';
import { UserProfile, themes, Theme, Conversation } from '../types';
import { CloseIcon, PlusIcon, TrashIcon, SignOutIcon, Avatars, avatarIds } from './icons';
import { fileToDataUrl } from '../utils/fileUtils';

interface ChatHistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onProfileChange: (newProfile: UserProfile) => void;
  theme: Theme;
  conversations: Conversation[];
  currentConversationId: string | null;
  loadConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onSignOut: () => void;
}

const ChatHistorySidebar: React.FC<ChatHistorySidebarProps> = ({ 
  isOpen, 
  onClose, 
  userProfile, 
  onProfileChange, 
  theme,
  conversations,
  currentConversationId,
  loadConversation,
  onNewChat,
  onDeleteConversation,
  onSignOut
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleThemeSelect = (themeKey: 'light' | 'dark') => {
    onProfileChange({ ...userProfile, theme: themeKey });
  };
  
  const handleVoiceSelect = (voiceKey: 'male' | 'female') => {
    onProfileChange({ ...userProfile, voice: voiceKey });
  };

  const handleNewChatClick = () => {
    onNewChat();
    onClose();
  }
  
  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  }
  
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Basic validation for image type and size (e.g., 5MB limit)
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should not exceed 5MB.');
        return;
      }
      const dataUrl = await fileToDataUrl(file);
      onProfileChange({ ...userProfile, avatarUrl: dataUrl });
    }
  }
  
  const handlePredefinedAvatarSelect = (avatarId: string) => {
    onProfileChange({ ...userProfile, avatarId, avatarUrl: undefined });
  }

  const currentThemeKey = userProfile.theme;
  const AvatarComponent = userProfile.avatarUrl ? 
    () => <img src={userProfile.avatarUrl} alt="User Avatar" className="w-full h-full object-cover rounded-full" /> : 
    (Avatars[userProfile.avatarId] || Avatars.avatar1);

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/60 z-20 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      <div
        className={`fixed top-0 left-0 h-full w-80 z-30 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} ${theme.classes.sidebar} p-6 flex flex-col`}
      >
        <div className="flex justify-between items-center mb-4 -mt-2">
            <div className="flex items-center gap-3">
                 <button onClick={handleAvatarClick} className="w-12 h-12 rounded-full group relative flex-shrink-0">
                    <AvatarComponent className="w-full h-auto rounded-full" />
                    <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                    </div>
                </button>
                <input type="file" ref={fileInputRef} onChange={handleAvatarChange} className="hidden" accept="image/png, image/jpeg, image/webp" />
                 <div>
                    <h2 className="text-lg font-bold">{userProfile.username}</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Profile & Settings</p>
                 </div>
            </div>
          <button onClick={onClose} className={`p-1 rounded-full ${currentThemeKey === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}>
            <CloseIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="flex items-center gap-2 my-4">
             <h3 className="text-xl font-semibold">History</h3>
            <div className="flex-grow border-t border-black/10 dark:border-white/10"></div>
             <button 
                onClick={handleNewChatClick}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold text-xs transition-colors ${theme.classes.button}`}
            >
                <PlusIcon className="w-4 h-4"/> New Chat
            </button>
        </div>

        <div className="flex-grow overflow-y-auto -mx-3 space-y-1">
          {conversations.length > 0 ? (
            conversations.sort((a,b) => b.timestamp - a.timestamp).map(convo => {
              const isActive = convo.id === currentConversationId;
              const activeClasses = isActive ? (currentThemeKey === 'dark' ? 'bg-slate-700' : 'bg-gray-200') : (currentThemeKey === 'dark' ? 'hover:bg-slate-800' : 'hover:bg-gray-100');

              return (
                <div
                  key={convo.id}
                  onClick={() => {loadConversation(convo.id); onClose();}}
                  className={`group flex items-center justify-between w-full text-left px-3 py-2 rounded-lg truncate text-sm font-medium transition-colors cursor-pointer ${activeClasses}`}
                  role="button"
                  tabIndex={0}
                >
                  <span className="flex-grow truncate">{convo.title}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Are you sure you want to delete "${convo.title}"?`)) {
                        onDeleteConversation(convo.id);
                      }
                    }}
                    className={`ml-2 p-1 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors`}
                    aria-label={`Delete chat: ${convo.title}`}
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              )
            })
          ) : (
            <div className="flex items-center justify-center text-center h-full">
              <p className="text-gray-500">Your chat history will appear here.</p>
            </div>
          )}
        </div>
        
        <div className="mt-auto space-y-6 pt-6 border-t border-black/10 dark:border-white/10 overflow-y-auto max-h-[55vh]">
             <div>
                <p className={`font-medium text-left ${currentThemeKey === 'dark' ? 'text-slate-300' : 'text-gray-700'}`}>Personalize Explanations</p>
                <div className="flex gap-2 mt-2">
                    <div className="flex-1">
                        <label htmlFor="user-age" className={`block text-xs font-medium mb-1 ${theme.classes.explainInputLabel}`}>Age</label>
                        <input
                            id="user-age" type="number" value={userProfile.age}
                            onChange={(e) => onProfileChange({ ...userProfile, age: e.target.value })}
                            placeholder="e.g., 8"
                            className={`text-sm p-2 w-full rounded-lg ${theme.classes.ageInput}`}
                        />
                    </div>
                    <div className="flex-1">
                        <label htmlFor="user-hobbies" className={`block text-xs font-medium mb-1 ${theme.classes.explainInputLabel}`}>Hobbies</label>
                        <input
                            id="user-hobbies" type="text" value={userProfile.hobbies}
                            onChange={(e) => onProfileChange({ ...userProfile, hobbies: e.target.value })}
                            placeholder="e.g., space"
                            className={`text-sm p-2 w-full rounded-lg ${theme.classes.ageInput}`}
                        />
                    </div>
                </div>
             </div>
            <div>
              <p className={`font-medium mb-3 text-left ${currentThemeKey === 'dark' ? 'text-slate-300' : 'text-gray-700'}`}>Choose your avatar</p>
              <div className="grid grid-cols-5 gap-3">
                {avatarIds.map(id => {
                  const Avatar = Avatars[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handlePredefinedAvatarSelect(id)}
                      className={`p-1 rounded-full transition-all duration-200 ${userProfile.avatarId === id && !userProfile.avatarUrl ? 'ring-2 ring-blue-500' : 'ring-2 ring-transparent hover:ring-gray-400'}`}
                    >
                      <Avatar className="w-full h-auto rounded-full" />
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
                <label className={`block text-lg font-medium ${currentThemeKey === 'dark' ? 'text-gray-400' : 'text-gray-600'} mb-2`}>Theme</label>
                <div className="flex gap-4">
                    {/* FIX: Changed Object.entries to Object.keys to fix type inference issue */}
                    {Object.keys(themes).map((key) => {
                        const themeOption = themes[key];
                        return (
                        <button
                            key={key}
                            onClick={() => handleThemeSelect(key as 'light' | 'dark')}
                            className={`flex-1 p-3 rounded-lg text-left transition-all border-2 ${userProfile.theme === key ? 'border-blue-500' : `${currentThemeKey === 'dark' ? 'border-gray-700 bg-gray-800 hover:bg-gray-700' : 'border-gray-200 bg-white hover:bg-gray-50'}`}`}
                        >
                            <span className="font-semibold text-lg">{themeOption.name}</span>
                            <div className={`h-10 mt-2 rounded-md relative overflow-hidden border ${key === 'light' ? 'bg-gray-50 border-gray-200' : 'bg-slate-800 border-slate-700'}`}>
                                <div className={`absolute top-0 left-0 w-5 h-5 ${key === 'light' ? 'bg-white' : 'bg-slate-600'}`} style={{ borderBottomRightRadius: '100%' }}></div>
                            </div>
                        </button>
                    )})}
                </div>
            </div>
            <div>
                <label className={`block text-lg font-medium ${currentThemeKey === 'dark' ? 'text-gray-400' : 'text-gray-600'} mb-2`}>Voice</label>
                 <div className="flex gap-4">
                    <button
                        onClick={() => handleVoiceSelect('female')}
                        className={`flex-1 p-3 rounded-lg text-left transition-all border-2 ${userProfile.voice === 'female' ? 'border-blue-500' : `${currentThemeKey === 'dark' ? 'border-gray-700 bg-gray-800 hover:bg-gray-700' : 'border-gray-200 bg-white hover:bg-gray-50'}`}`}
                    >
                        <span className="font-semibold text-lg">Female</span>
                        <p className={`text-sm ${currentThemeKey === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Soothing & Clear</p>
                    </button>
                    <button
                        onClick={() => handleVoiceSelect('male')}
                        className={`flex-1 p-3 rounded-lg text-left transition-all border-2 ${userProfile.voice === 'male' ? 'border-blue-500' : `${currentThemeKey === 'dark' ? 'border-gray-700 bg-gray-800 hover:bg-gray-700' : 'border-gray-200 bg-white hover:bg-gray-50'}`}`}
                    >
                        <span className="font-semibold text-lg">Male</span>
                        <p className={`text-sm ${currentThemeKey === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Calm & Deep</p>
                    </button>
                </div>
            </div>
            <button
              onClick={onSignOut}
              className={`flex items-center w-full gap-3 px-3 py-2 rounded-lg font-semibold text-sm transition-colors ${currentThemeKey === 'dark' ? 'hover:bg-slate-700' : 'hover:bg-gray-200'}`}
            >
              <SignOutIcon className="w-5 h-5"/>
              Log Out
            </button>
        </div>
      </div>
    </>
  );
};

export default ChatHistorySidebar;
