
import React, { useState, useEffect, useCallback } from 'react';
import { Theme } from '../types';
import { CloseIcon, ChevronLeftIcon, ChevronRightIcon, YouTubeIcon, PlayIcon } from './icons';
import * as geminiService from '../services/geminiService';

interface VideoSource {
    title: string;
    uri: string;
    videoId: string;
}

interface VideoGalleryModalProps {
    isOpen: boolean;
    onClose: () => void;
    videos: VideoSource[];
    initialIndex: number;
    theme: Theme;
}

const VideoGalleryModal: React.FC<VideoGalleryModalProps> = ({ isOpen, onClose, videos, initialIndex, theme }) => {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [questions, setQuestions] = useState<string[]>([]);
    const [loadingQuestions, setLoadingQuestions] = useState(false);

    useEffect(() => {
        setCurrentIndex(initialIndex);
    }, [initialIndex]);

    useEffect(() => {
        if (isOpen && videos[currentIndex]) {
            setLoadingQuestions(true);
            geminiService.generateQuestionsForVideo(videos[currentIndex].title)
                .then(setQuestions)
                .catch(() => setQuestions([]))
                .finally(() => setLoadingQuestions(false));
        }
    }, [isOpen, currentIndex, videos]);

    // Handle keyboard navigation
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') handlePrev();
            if (e.key === 'ArrowRight') handleNext();
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, currentIndex]);

    const handlePrev = () => {
        setCurrentIndex((prev) => (prev > 0 ? prev - 1 : videos.length - 1));
    };

    const handleNext = () => {
        setCurrentIndex((prev) => (prev < videos.length - 1 ? prev + 1 : 0));
    };

    const handleAskQuestion = (question: string) => {
        onClose();
        // In a real app, this would pre-fill the input or send the message
        // For now, we can perhaps assume there is a global handler or just copy it
        // Since we don't have direct access to 'sendMessage' here easily without prop drilling
        // We will just alert for now, or you could pass an onAsk prop
        // props.onAsk(question)
        const event = new CustomEvent('askQuestion', { detail: question });
        window.dispatchEvent(event);
    };

    if (!isOpen || videos.length === 0) return null;

    const currentVideo = videos[currentIndex];

    return (
        <div className="fixed inset-0 z-[60] flex flex-col items-center bg-black/95 backdrop-blur-sm animate-fade-in-up overflow-y-auto">
            {/* Header Info */}
            <div className="w-full px-6 py-4 flex justify-between items-start text-white bg-gradient-to-b from-black/80 to-transparent z-10 flex-shrink-0">
                <div className="max-w-2xl">
                    <h2 className="text-lg font-bold line-clamp-1">{currentVideo.title}</h2>
                    <div className="flex items-center gap-2 mt-1 text-sm text-gray-400">
                        <YouTubeIcon className="w-4 h-4 text-red-500" />
                        <span>www.youtube.com</span>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                     <div className="text-sm font-medium text-gray-400">
                        {currentIndex + 1} of {videos.length}
                    </div>
                     <button 
                        onClick={onClose}
                        className="group flex items-center justify-center w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all backdrop-blur-md border border-white/5"
                        aria-label="Close gallery"
                    >
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="w-full flex-grow flex flex-col items-center justify-start px-2 sm:px-8 pb-8 gap-6 max-w-6xl mx-auto">
                
                {/* Video Player */}
                <div className="w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10 relative z-0 flex-shrink-0">
                    <iframe
                        src={`https://www.youtube.com/embed/${currentVideo.videoId}?autoplay=1&rel=0`}
                        title={currentVideo.title}
                        className="absolute inset-0 w-full h-full"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                </div>

                {/* Navigation and AI Questions Layout */}
                <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    {/* Up Next / Navigation */}
                     <div className="col-span-1 lg:col-span-2 space-y-4">
                         <div className="flex justify-between items-center">
                            <h3 className="text-white font-semibold">Up Next</h3>
                            <div className="flex gap-2">
                                <button onClick={handlePrev} className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white"><ChevronLeftIcon className="w-5 h-5"/></button>
                                <button onClick={handleNext} className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white"><ChevronRightIcon className="w-5 h-5"/></button>
                            </div>
                         </div>
                         <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                            {videos.map((vid, idx) => (
                                <button 
                                    key={idx}
                                    onClick={() => setCurrentIndex(idx)}
                                    className={`relative flex-shrink-0 w-40 aspect-video rounded-lg overflow-hidden group border-2 transition-all ${idx === currentIndex ? 'border-blue-500 opacity-100' : 'border-transparent opacity-60 hover:opacity-100'}`}
                                >
                                     <img 
                                        src={`https://img.youtube.com/vi/${vid.videoId}/mqdefault.jpg`} 
                                        alt={vid.title} 
                                        className="w-full h-full object-cover" 
                                    />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                                     {idx === currentIndex && (
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white">
                                                <PlayIcon className="w-4 h-4 fill-current"/>
                                            </div>
                                        </div>
                                     )}
                                </button>
                            ))}
                         </div>
                     </div>

                    {/* AI Questions Panel */}
                    <div className="col-span-1 bg-white/5 rounded-xl p-4 border border-white/10 h-fit">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                            AI Generated Questions
                        </h3>
                        {loadingQuestions ? (
                            <div className="space-y-2 animate-pulse">
                                <div className="h-10 bg-white/10 rounded-lg w-full"></div>
                                <div className="h-10 bg-white/10 rounded-lg w-full"></div>
                                <div className="h-10 bg-white/10 rounded-lg w-full"></div>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {questions.length > 0 ? questions.map((q, i) => (
                                    <button 
                                        key={i}
                                        onClick={() => handleAskQuestion(q)}
                                        className="w-full text-left p-3 rounded-lg bg-white/5 hover:bg-blue-500/20 hover:border-blue-500/50 border border-transparent transition-all text-sm text-gray-200 hover:text-white"
                                    >
                                        {q}
                                    </button>
                                )) : (
                                    <p className="text-sm text-gray-500">No questions generated for this video.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default VideoGalleryModal;
