
import React, { useState } from 'react';
import { Theme } from '../types';
import { SparkleIcon, BookIcon } from './icons';

interface PersonalizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (age: string, hobbies: string) => void;
  theme: Theme;
}

const PersonalizationModal: React.FC<PersonalizationModalProps> = ({ isOpen, onClose, onSave, theme }) => {
  const [age, setAge] = useState('');
  const [hobbies, setHobbies] = useState('');

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      if (age.trim() && hobbies.trim()) {
          onSave(age, hobbies);
      }
  };

  const isDark = theme.name === 'Dark';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className={`absolute inset-0 ${theme.classes.modalBackdrop}`} onClick={onClose} />
      <div className={`relative w-full max-w-md rounded-3xl p-8 shadow-2xl ${theme.classes.modal} border border-white/10`}>
        <div className="flex flex-col items-center mb-6">
            <div className={`p-4 rounded-full mb-4 ${isDark ? 'bg-gradient-to-br from-blue-500/30 to-purple-500/30 text-blue-400' : 'bg-gradient-to-br from-blue-100 to-purple-100 text-blue-600'}`}>
                <BookIcon className="w-10 h-10" />
            </div>
            <h2 className="text-3xl font-black text-center tracking-tight">Explain Me</h2>
            <p className={`text-center mt-2 font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Let's customize your learning experience.
            </p>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
            <div>
                <label htmlFor="modal-age" className={`block text-base font-bold mb-2 ${theme.classes.explainInputLabel}`}>
                    Age <span className="text-red-500">*</span>
                </label>
                <input
                    id="modal-age"
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g., 10"
                    className={`text-lg p-4 w-full rounded-xl ${theme.classes.ageInput}`}
                    required
                    autoFocus
                />
            </div>
            
            <div>
                <label htmlFor="modal-hobbies" className={`block text-base font-bold mb-2 ${theme.classes.explainInputLabel}`}>
                    Hobbies <span className="text-red-500">*</span>
                </label>
                <input
                    id="modal-hobbies"
                    type="text"
                    value={hobbies}
                    onChange={(e) => setHobbies(e.target.value)}
                    placeholder="e.g., Minecraft, Dinosaurs, Soccer"
                    className={`text-lg p-4 w-full rounded-xl ${theme.classes.ageInput}`}
                    required
                />
            </div>

            <button
                type="submit"
                disabled={!age.trim() || !hobbies.trim()}
                className={`w-full py-4 mt-4 rounded-full font-black text-xl uppercase tracking-wide transition-all transform active:scale-95 ${!age.trim() || !hobbies.trim() ? theme.classes.buttonDisabled : theme.classes.button}`}
            >
                Go
            </button>
        </form>
      </div>
    </div>
  );
};

export default PersonalizationModal;
