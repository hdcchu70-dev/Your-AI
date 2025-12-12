import React, { useState, useEffect } from 'react';
import { themes } from '../types';
import { Avatars, avatarIds, YourAiFusionIcon } from './icons';

interface SignInProps {
  onSignIn: (username: string, avatarId: string, theme: 'light' | 'dark', age: string, hobbies: string) => void;
}

const SignIn: React.FC<SignInProps> = ({ onSignIn }) => {
  const [username, setUsername] = useState('');
  const [age, setAge] = useState('');
  const [hobbies, setHobbies] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(avatarIds[0]);
  const [themeKey, setThemeKey] = useState<'light' | 'dark'>('light');

  const activeTheme = themes[themeKey];

  useEffect(() => {
    document.body.className = activeTheme.classes.body;
    if (themeKey === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [themeKey, activeTheme]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      onSignIn(username.trim(), selectedAvatar, themeKey, age, hobbies);
    }
  };

  const isButtonDisabled = !username.trim();

  return (
    <div className={`flex flex-col items-center justify-center min-h-screen p-4 ${activeTheme.classes.body}`}>
      <div className={`w-full max-w-md p-8 rounded-2xl shadow-xl ${activeTheme.classes.chatWindow}`}>
        <div className="flex items-center gap-4 mb-6 text-left">
            <YourAiFusionIcon className="w-14 h-14 flex-shrink-0" />
            <div>
              <h1 className="text-2xl font-bold">Create Your Profile</h1>
              <p className={`mt-1 text-sm ${themeKey === 'dark' ? 'text-slate-400' : 'text-gray-600'}`}>Personalize your experience.</p>
            </div>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="username" className="sr-only">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your name"
              className={`w-full text-lg p-3 rounded-lg border focus:ring-2 focus:outline-none ${activeTheme.classes.ageInput} ${themeKey === 'dark' ? 'focus:ring-white' : 'focus:ring-black'}`}
              required
              autoFocus
            />
          </div>

          <div className="flex gap-4">
              <div className="flex-1">
                  <label htmlFor="user-age" className={`block text-sm font-medium mb-1 ${activeTheme.classes.explainInputLabel}`}>Age (Optional)</label>
                  <input
                      id="user-age" type="number" value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g., 8"
                      className={`text-base p-3 w-full rounded-lg ${activeTheme.classes.ageInput}`}
                  />
              </div>
              <div className="flex-1">
                  <label htmlFor="user-hobbies" className={`block text-sm font-medium mb-1 ${activeTheme.classes.explainInputLabel}`}>Hobbies (Optional)</label>
                  <input
                      id="user-hobbies" type="text" value={hobbies}
                      onChange={(e) => setHobbies(e.target.value)}
                      placeholder="e.g., space"
                      className={`text-base p-3 w-full rounded-lg ${activeTheme.classes.ageInput}`}
                  />
              </div>
          </div>
          
          <div>
            <p className={`font-medium mb-3 text-left ${themeKey === 'dark' ? 'text-slate-300' : 'text-gray-700'}`}>Choose your avatar</p>
            <div className="grid grid-cols-5 gap-3">
              {avatarIds.map(id => {
                const Avatar = Avatars[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedAvatar(id)}
                    className={`p-1 rounded-full transition-all duration-200 ${selectedAvatar === id ? 'ring-2 ring-blue-500' : 'ring-2 ring-transparent hover:ring-gray-400'}`}
                  >
                    <Avatar className="w-full h-auto rounded-full" />
                  </button>
                );
              })}
            </div>
          </div>
          
          <div>
            <p className={`font-medium mb-3 text-left ${themeKey === 'dark' ? 'text-slate-300' : 'text-gray-700'}`}>Choose your theme</p>
            <div className="grid grid-cols-2 gap-4">
              {Object.keys(themes).map((key) => {
                const themeOption = themes[key];
                return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setThemeKey(key as 'light' | 'dark')}
                  className={`p-2 rounded-lg text-left transition-all border-2 ${themeKey === key ? 'border-blue-500' : `${themeKey === 'dark' ? 'border-gray-700 bg-gray-800 hover:bg-gray-700' : 'border-gray-200 bg-white hover:bg-gray-50'}`}`}
                >
                  <span className="font-semibold text-base">{themeOption.name}</span>
                  <div className={`h-8 mt-2 rounded-md relative overflow-hidden border ${key === 'light' ? 'bg-gray-50 border-gray-200' : 'bg-slate-800 border-slate-700'}`}>
                        <div className={`absolute top-0 left-0 w-5 h-5 ${key === 'light' ? 'bg-white' : 'bg-slate-600'}`} style={{ borderBottomRightRadius: '100%' }}></div>
                  </div>
                </button>
              )})}
            </div>
          </div>
          
          <button
            type="submit"
            disabled={isButtonDisabled}
            className={`w-full py-3 rounded-full font-semibold text-lg transition-colors ${isButtonDisabled ? activeTheme.classes.buttonDisabled : activeTheme.classes.button}`}
          >
            Start Chatting
          </button>
        </form>
      </div>
    </div>
  );
};

export default SignIn;
