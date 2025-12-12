

import React, { useState, useRef, useEffect } from 'react';
import { Theme } from '../types';
import { CloseIcon, UploadIcon, LinkIcon, YouTubeIcon, ClipboardIcon, YourAiFusionIcon, ChevronLeftIcon } from './icons';

interface AddSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: Theme;
  onFileUpload: (files: FileList) => void;
  onAddUrl: (type: 'web' | 'youtube', urls: string) => void;
  onAddText: (text: string) => void;
}

const AddSourceModal: React.FC<AddSourceModalProps> = ({ isOpen, onClose, theme, onFileUpload, onAddUrl, onAddText }) => {
  const [view, setView] = useState<'main' | 'website' | 'youtube' | 'text'>('main');
  const [inputValue, setInputValue] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      // Delay reset to allow closing animation
      setTimeout(() => {
        setView('main');
        setInputValue('');
      }, 300);
    }
  }, [isOpen]);

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      onFileUpload(files);
    }
  };
  
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onFileUpload(files);
    }
  };

  const handleSubmitUrl = (type: 'web' | 'youtube') => {
    if (inputValue.trim()) {
        onAddUrl(type, inputValue);
        setInputValue('');
    }
  };

  const handleSubmitText = () => {
    if (inputValue.trim()) {
        onAddText(inputValue);
        setInputValue('');
    }
  };

  if (!isOpen) return null;
  
  const isDark = theme.name === 'Dark';

  const renderMainView = () => (
    <>
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <YourAiFusionIcon className={`w-8 h-8 ${isDark ? 'text-gray-300' : 'text-gray-700'}`} />
            <h2 className="text-xl font-bold">Upload sources</h2>
          </div>
          <button onClick={onClose} className={`p-1 rounded-full ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`} aria-label="Close">
            <CloseIcon className="w-6 h-6" />
          </button>
        </div>
        
        <div
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${isDragging ? (isDark ? 'border-blue-500 bg-blue-500/10' : 'border-blue-500 bg-blue-500/5') : (isDark ? 'border-gray-600' : 'border-gray-300')}`}
        >
          <UploadIcon className={`w-12 h-12 mx-auto ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
          <p className="mt-3 text-lg">
            Drag & drop or{' '}
            <button onClick={() => fileInputRef.current?.click()} className="font-semibold text-blue-500 dark:text-blue-400 hover:underline">
              choose file
            </button>{' '}
            to upload
          </p>
          <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" accept="image/*,application/pdf" multiple />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            Supported file types: PDF, JPG, PNG, WEBP.
          </p>
        </div>
        
        <div className="relative flex py-5 items-center">
          <div className={`flex-grow border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}></div>
          <span className={`flex-shrink mx-4 text-xs font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>OR</span>
          <div className={`flex-grow border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}></div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`p-4 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
            <div className={`flex items-center gap-2 font-semibold mb-3 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
              <LinkIcon className="w-5 h-5" /> Link
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => setView('website')} className={`p-2 rounded-md text-sm text-left font-medium w-full flex items-center gap-2 ${isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white hover:bg-gray-50'}`}>Website</button>
              <button onClick={() => setView('youtube')} className={`p-2 rounded-md text-sm text-left font-medium w-full flex items-center gap-2 ${isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white hover:bg-gray-50'}`}>YouTube</button>
            </div>
          </div>
          <div className={`p-4 rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
            <div className={`flex items-center gap-2 font-semibold mb-3 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
              <ClipboardIcon className="w-5 h-5" /> Paste text
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => setView('text')} className={`p-2 rounded-md text-sm text-left font-medium w-full flex items-center gap-2 ${isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white hover:bg-gray-50'}`}>Copied text</button>
            </div>
          </div>
        </div>
    </>
  );

  const renderSubView = (
    title: string,
    description: string,
    placeholder: string,
    notes: React.ReactNode,
    icon: React.ReactNode,
    isUrl: boolean,
    urlType?: 'web' | 'youtube'
  ) => (
    <div className="flex flex-col h-[550px] max-h-[80vh]">
        <div className="flex items-center justify-between mb-4 flex-shrink-0">
            <div className="flex items-center gap-2">
                <button onClick={() => setView('main')} className={`p-1 rounded-full ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`} aria-label="Back">
                    <ChevronLeftIcon className="w-6 h-6" />
                </button>
                <YourAiFusionIcon className={`w-8 h-8 ${isDark ? 'text-gray-300' : 'text-gray-700'}`} />
                <h2 className="text-xl font-bold">{title}</h2>
            </div>
            <button onClick={onClose} className={`p-1 rounded-full ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`} aria-label="Close">
                <CloseIcon className="w-6 h-6" />
            </button>
        </div>
        <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{description}</p>

        <div className="relative flex-grow flex flex-col">
            <div className="relative flex-grow">
              <textarea
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  placeholder={placeholder}
                  className={`w-full h-full p-4 pl-12 rounded-lg resize-none ${theme.classes.ageInput}`}
              />
              <div className="absolute top-4 left-4 text-gray-400">{icon}</div>
            </div>
        </div>

        <div className="mt-4 flex-shrink-0">
            <h3 className="text-sm font-semibold">Notes</h3>
            <ul className={`text-sm list-disc list-inside mt-2 space-y-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {notes}
            </ul>
        </div>
        
        <div className="mt-6 flex justify-end flex-shrink-0">
            <button
                onClick={() => isUrl ? handleSubmitUrl(urlType!) : handleSubmitText()}
                disabled={!inputValue.trim()}
                className={`px-6 py-2 rounded-full font-semibold ${!inputValue.trim() ? theme.classes.buttonDisabled : theme.classes.button}`}
            >
                Insert
            </button>
        </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className={`absolute inset-0 ${theme.classes.modalBackdrop}`} onClick={onClose} />
      <div className={`relative w-full max-w-2xl rounded-2xl p-6 sm:p-8 shadow-2xl ${theme.classes.modal}`}>
        {view === 'main' && renderMainView()}
        {view === 'website' && renderSubView(
            "Website URLs",
            "Paste in Web URLs below to upload as sources in YourAI.",
            "Paste URLs*",
            <>
                <li>To add multiple URLs, separate with a space or new line.</li>
                <li>Only the visible text on the website will be imported.</li>
                <li>Paid articles are not supported.</li>
            </>,
            <ClipboardIcon className="w-5 h-5" />,
            true, 'web'
        )}
        {view === 'youtube' && renderSubView(
            "YouTube URL",
            "Paste in a YouTube URL below to upload as a source in YourAI.",
            "Paste YouTube URL*",
            <>
                <li>Only the text transcript will be imported at this moment.</li>
                <li>Only public YouTube videos are supported.</li>
                <li>Recently uploaded videos may not be available to import.</li>
                <li>If upload fails, check if the URL is correct and public.</li>
            </>,
            <YouTubeIcon className="w-5 h-5" />,
            true, 'youtube'
        )}
        {view === 'text' && renderSubView(
            "Paste copied text",
            "Paste your copied text below to upload as a source in YourAI.",
            "Paste text here*",
            <>
                <li>The text will be added as a new source document.</li>
            </>,
            <ClipboardIcon className="w-5 h-5" />,
            false
        )}
      </div>
    </div>
  );
};

export default AddSourceModal;