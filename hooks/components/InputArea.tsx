

import React, { useState, useRef, useEffect } from 'react';
import { Theme } from '../types';
import { PlusIcon, SendIcon } from './icons';

interface InputAreaProps {
  onSubmit: (prompt: string) => void;
  isLoading: boolean;
  theme: Theme;
  onAddSourceClick: () => void;
  placeholder: string;
}

const InputArea: React.FC<InputAreaProps> = ({ onSubmit, isLoading, theme, onAddSourceClick, placeholder }) => {
    const [prompt, setPrompt] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isLoading || !prompt.trim()) return;
        onSubmit(prompt);
        setPrompt('');
    };

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto';
            const scrollHeight = textarea.scrollHeight;
            textarea.style.height = `${scrollHeight}px`;
        }
    }, [prompt]);

    const isInputDisabled = isLoading;
    const hasContent = prompt.trim().length > 0;
    
    const actionButtonClasses = theme.name === 'Dark' ? 'bg-white text-black' : 'bg-black text-white';

    return (
        <div className={`p-3 sm:p-4 w-full ${theme.classes.body} border-t border-black/10 dark:border-white/10`}>
            <div className="max-w-3xl mx-auto flex flex-col items-center">
                <form onSubmit={handleSubmit} className={`relative flex w-full items-center p-1.5 pr-2 rounded-full ${theme.classes.inputArea}`}>
                    <button 
                        type="button" 
                        onClick={onAddSourceClick} 
                        disabled={isInputDisabled} 
                        className={`flex items-center justify-center h-10 w-10 shrink-0 rounded-full transition-colors disabled:opacity-50 text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5`}
                    >
                        <PlusIcon className="w-6 h-6"/>
                    </button>
                    <textarea
                        ref={textareaRef}
                        value={prompt}
                        onChange={e => setPrompt(e.target.value)}
                        placeholder={placeholder}
                        className={`w-full bg-transparent focus:outline-none resize-none max-h-48 py-2 px-2 text-base sm:text-lg ${theme.classes.inputText}`}
                        rows={1}
                        disabled={isInputDisabled}
                        onKeyDown={e => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                handleSubmit(e);
                            }
                        }}
                    />
                     <button 
                        type="submit"
                        disabled={isLoading || !hasContent}
                        className={`flex items-center justify-center h-10 w-10 shrink-0 rounded-full transition-colors ${actionButtonClasses} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        <SendIcon className="w-5 h-5"/>
                    </button>
                </form>
            </div>
        </div>
    );
};

export default InputArea;