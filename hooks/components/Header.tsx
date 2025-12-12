
import React, { useState } from 'react';
import { Theme, UserProfile } from '../types';
import { YourAiChipIcon, PlusIcon, Avatars } from './icons';

interface HeaderProps {
  onMenuClick: () => void;
  onNewChatClick: () => void;
  theme: Theme;
  userProfile: UserProfile;
  isExplainMode?: boolean;
}

const Header: React.FC<HeaderProps> = ({ 
    onMenuClick, 
    onNewChatClick, 
    theme, 
    userProfile,
}) => {
  const AvatarComponent = userProfile.avatarUrl ? 
    () => <img src={userProfile.avatarUrl} alt="User Avatar" className="w-full h-full object-cover rounded-full" /> : 
    (Avatars[userProfile.avatarId] || Avatars.avatar1);

  return (
    <header className={`absolute top-0 left-0 right-0 p-2 sm:p-3 z-10`}>
       <div className="w-full grid grid-cols-3 items-center">
        <div className="flex justify-start items-center gap-1 sm:gap-2">
            <button onClick={onMenuClick} className={`p-0.5 w-9 h-9 rounded-full transition-colors ${theme.classes.headerButton}`}>
              <AvatarComponent className="w-full h-auto rounded-full" />
            </button>
        </div>

        <div className="flex justify-center">
           <div className={`flex items-center gap-2 font-semibold text-lg sm:text-xl`}>
            <YourAiChipIcon className="w-6 h-6" />
            <span className="hidden sm:inline">YourAI</span>
          </div>
        </div>

        <div className="flex justify-end items-center gap-1 sm:gap-2">
            <button onClick={onNewChatClick} className={`p-2 rounded-full transition-colors ${theme.classes.headerButton}`}>
            <PlusIcon className="w-6 h-6" />
            </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
