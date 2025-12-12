

import React, { useState, useEffect } from 'react';
import { ChatMessage as ChatMessageType, UserProfile, Theme, AppMode, MindMapNode, Flashcard, QuizQuestion, GeneratedItem } from '../types';
import { YourAiChipIcon, ThinkingIcon, ImageIcon, EditIcon, CopyIcon, CheckIcon, AudioOverviewIcon, MindMapIcon, FlashcardsIcon, QuizIcon, SourceIcon, PdfIcon, DocumentTextIcon, PlayIcon, LinkIcon, YouTubeIcon } from './icons';
import { Avatars } from './icons';
import * as geminiService from '../services/geminiService';
import AudioPlayer from './AudioPlayer';
import MindMapModal from './MindMapModal';
import FlashcardCarousel from './FlashcardCarousel';
import VideoGalleryModal from './VideoGalleryModal';
import ReportModal from './ReportModal';

const Quiz: React.FC<{ questions: QuizQuestion[], theme: Theme }> = ({ questions, theme }) => {
    const [selectedAnswers, setSelectedAnswers] = useState<(string | null)[]>(new Array(questions.length).fill(null));
    const [submitted, setSubmitted] = useState(false);

    const handleSelect = (qIndex: number, option: string) => {
        if (submitted) return;
        setSelectedAnswers(prev => {
            const newAnswers = [...prev];
            newAnswers[qIndex] = option;
            return newAnswers;
        });
    };
    
    const checkAnswer = (qIndex: number, option: string) => {
        if (!submitted) return '';
        const isCorrect = questions[qIndex].correctAnswer === option;
        const isSelected = selectedAnswers[qIndex] === option;
        if (isCorrect) return 'bg-green-500/30 border-green-500';
        if (isSelected && !isCorrect) return 'bg-red-500/30 border-red-500';
        return '';
    };

    return (
        <div className="mt-2 space-y-4">
            {questions.map((q, qIndex) => (
                <div key={qIndex}>
                    <p className="font-bold text-lg mb-2">{qIndex + 1}. {q.question}</p>
                    <div className="space-y-2">
                        {q.options.map((option, oIndex) => (
                            <button key={oIndex} onClick={() => handleSelect(qIndex, option)} disabled={submitted}
                                className={`w-full text-left p-3 rounded-lg border transition-colors font-bold ${theme.classes.messageAiText} ${selectedAnswers[qIndex] === option ? (theme.name === 'dark' ? 'bg-blue-600/50 border-blue-500' : 'bg-blue-500/20 border-blue-500') : (theme.name === 'dark' ? 'bg-slate-700/50 hover:bg-slate-700' : 'bg-gray-200/50 hover:bg-gray-200')} ${checkAnswer(qIndex, option)}`}
                            >
                                {option}
                            </button>
                        ))}
                    </div>
                </div>
            ))}
            {!submitted && (
                <button onClick={() => setSubmitted(true)} className={`mt-4 px-6 py-3 rounded-full font-bold text-base ${theme.classes.button}`}>Submit</button>
            )}
            {submitted && (
                <p className="mt-4 font-bold text-base">Quiz complete! Check your answers above.</p>
            )}
        </div>
    );
};

const LoadingIndicator = () => (
    <div className="flex items-center space-x-1.5">
        <div className="w-2.5 h-2.5 bg-gray-400 rounded-full animate-bounce-dot [animation-delay:-0.32s]"></div>
        <div className="w-2.5 h-2.5 bg-gray-400 rounded-full animate-bounce-dot [animation-delay:-0.16s]"></div>
        <div className="w-2.5 h-2.5 bg-gray-400 rounded-full animate-bounce-dot"></div>
    </div>
);

const ModeIcon: React.FC<{ mode: AppMode, className?: string}> = ({ mode, className = "w-4 h-4" }) => {
    switch (mode) {
        case AppMode.Think: return <ThinkingIcon className={className} />;
        case AppMode.Imagine: return <ImageIcon className={className} />;
        case AppMode.Edit: return <EditIcon className={className} />;
        case AppMode.Chat:
        default:
            return <YourAiChipIcon className={className} />;
    }
};

const SimpleMarkdownRenderer: React.FC<{ text: string, middleImage?: string, lastImage?: string, theme: Theme }> = ({ text, middleImage, lastImage, theme }) => {
    // Helper to strip markdown bolding (**)
    const cleanText = (t: string) => t.replace(/\*\*/g, '');

    const blocks = text.split(/(?=^## )/m);
    const midPoint = Math.ceil(blocks.length / 2);
    
    // Explicitly enforce high contrast colors and larger fonts
    const headingClass = theme.name === 'Dark' ? 'text-white' : 'text-black';
    const textClass = theme.name === 'Dark' ? 'text-white' : 'text-gray-900';

    const renderBlock = (block: string, index: number) => {
        const trimmed = block.trim();
        if (trimmed.startsWith('## ')) {
            const headingText = trimmed.substring(3).trim();
            const contentParts = headingText.split('\n');
            const heading = cleanText(contentParts[0]);
            const paragraph = cleanText(contentParts.slice(1).join('\n').trim());
            return (
                <React.Fragment key={index}>
                    <h2 className={`text-3xl font-extrabold mt-8 mb-4 ${headingClass}`}>{heading}</h2>
                    {paragraph && <p className={`mb-6 leading-relaxed text-xl font-bold ${textClass}`}>{paragraph}</p>}
                </React.Fragment>
            );
        }
        return <p key={index} className={`mb-6 leading-relaxed text-xl font-bold ${textClass}`}>{cleanText(trimmed)}</p>;
    }

    return (
        <div className="mt-2 whitespace-pre-wrap">
            {blocks.slice(0, midPoint).map(renderBlock)}
            
            {middleImage && <img src={middleImage} alt="Report illustration" className="my-8 rounded-xl w-full object-cover shadow-md" />}

            {blocks.slice(midPoint).map((block, index) => renderBlock(block, index + midPoint))}

            {lastImage && <img src={lastImage} alt="Report conclusion illustration" className="my-8 rounded-xl w-full object-cover shadow-md" />}
        </div>
    );
};

const getYouTubeVideoId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
};

const SourcePreviewList: React.FC<{ sources: ChatMessageType['sources'], theme: Theme }> = ({ sources, theme }) => {
    const [isGalleryOpen, setIsGalleryOpen] = useState(false);
    const [selectedVideoIndex, setSelectedVideoIndex] = useState(0);

    if (!sources || sources.length === 0) return null;

    const videoSources = sources.filter(s => s.uri.includes('youtube.com') || s.uri.includes('youtu.be') || (s as any).type === 'youtube').map(s => ({
        ...s,
        videoId: getYouTubeVideoId(s.uri)
    })).filter(s => s.videoId); // Filter out any that didn't match regex

    const textSources = sources.filter(s => !videoSources.find(v => v.uri === s.uri));

    const getDomain = (uri: string) => {
        try {
            return new URL(uri).hostname.replace('www.', '');
        } catch {
            return '';
        }
    };

    const handleVideoClick = (index: number) => {
        setSelectedVideoIndex(index);
        setIsGalleryOpen(true);
    };
    
    return (
        <div className="mt-8 pt-6 border-t-2 border-black/10 dark:border-white/10 space-y-8">
            
            {/* 1. Watch & Learn Section - Video Grid */}
            {videoSources.length > 0 && (
                <div>
                    <h3 className="text-base font-black uppercase tracking-wider mb-4 opacity-90 flex items-center gap-2">
                        <PlayIcon className="w-5 h-5" /> Watch & Learn
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                        {videoSources.map((source, index) => (
                             <button
                                key={index}
                                onClick={() => handleVideoClick(index)}
                                className="group text-left"
                            >
                                <div className="relative aspect-video bg-black rounded-xl overflow-hidden mb-3 ring-2 ring-black/10 dark:ring-white/10">
                                    <img 
                                        src={`https://img.youtube.com/vi/${source.videoId}/mqdefault.jpg`} 
                                        alt={source.title} 
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                                    />
                                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors flex items-center justify-center">
                                         <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                                            <PlayIcon className="w-6 h-6 fill-current" />
                                         </div>
                                    </div>
                                    <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/80 text-white text-xs font-bold rounded">
                                        YouTube
                                    </div>
                                </div>
                                <p className="font-bold text-base leading-tight line-clamp-2 group-hover:text-blue-500 transition-colors">{source.title}</p>
                                <p className="text-sm font-semibold opacity-70 mt-1 line-clamp-1">YouTube</p>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* 2. Read More Section - Article Grid */}
            {textSources.length > 0 && (
                 <div>
                    <h3 className="text-base font-black uppercase tracking-wider mb-4 opacity-90 flex items-center gap-2">
                        <LinkIcon className="w-5 h-5" /> Read More
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                        {textSources.map((source, index) => (
                            <a
                                key={index}
                                href={source.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-start gap-4 p-4 bg-black/5 dark:bg-white/5 rounded-xl group hover:bg-black/10 dark:hover:bg-white/10 transition-colors border border-transparent hover:border-black/10 dark:hover:border-white/10"
                            >
                                <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center bg-gray-200 dark:bg-gray-700 rounded-lg mt-0.5">
                                    <SourceIcon className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-bold text-base leading-tight group-hover:underline truncate">{source.title}</p>
                                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mt-1 truncate">{getDomain(source.uri)}</p>
                                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2 line-clamp-2 opacity-90">{source.summary}</p>
                                </div>
                            </a>
                        ))}
                    </div>
                </div>
            )}

            {/* Gallery Modal */}
            <VideoGalleryModal 
                isOpen={isGalleryOpen} 
                onClose={() => setIsGalleryOpen(false)} 
                videos={videoSources as any} 
                initialIndex={selectedVideoIndex} 
                theme={theme} 
            />
        </div>
    );
};


interface ChatMessageProps {
    message: ChatMessageType;
    userProfile: UserProfile;
    theme: Theme;
    onMoveReportToExplain: (reportText: string) => void;
    onAskQuestion: (question: string) => void;
}

type ToolType = 'audio' | 'mindmap' | 'flashcards' | 'quiz' | 'report';

const StudioTools: React.FC<{
    theme: Theme;
    userProfile: UserProfile;
    context: string;
    onAskQuestion: (question: string) => void;
    title?: string;
}> = ({ theme, userProfile, context, onAskQuestion, title }) => {
    const [activeTool, setActiveTool] = useState<ToolType | null>(null);
    const [generatedContent, setGeneratedContent] = useState<Partial<Record<ToolType, any>>>({});
    const [loadingStates, setLoadingStates] = useState<Partial<Record<ToolType, boolean>>>({});
    const [isMindMapModalOpen, setIsMindMapModalOpen] = useState(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);

    const handleToolClick = async (type: ToolType) => {
        if (loadingStates[type]) return;

        if (activeTool === type) {
             if (type === 'mindmap') setIsMindMapModalOpen(true);
             if (type === 'report') setIsReportModalOpen(true);
             else setActiveTool(null);
             return;
        }

        if (generatedContent[type]) {
             if (type === 'mindmap') setIsMindMapModalOpen(true);
             else if (type === 'report') setIsReportModalOpen(true);
             else setActiveTool(type);
             return;
        }

        setLoadingStates(prev => ({ ...prev, [type]: true }));
        if (type !== 'mindmap' && type !== 'report') setActiveTool(type);

        try {
            let data;
            // Use the provided title or a default if missing
            const toolTitle = title || "Explanation"; 
            switch(type) {
                case 'audio':
                    data = await geminiService.generatePodcast(toolTitle, userProfile.age, userProfile.hobbies, context);
                    break;
                case 'mindmap':
                    data = await geminiService.generateMindMap(context);
                    setIsMindMapModalOpen(true);
                    break;
                case 'flashcards':
                    data = await geminiService.generateFlashcards(context);
                    break;
                case 'quiz':
                    data = await geminiService.generateQuiz(context);
                    break;
                case 'report':
                    data = await geminiService.generateReport(context);
                    setIsReportModalOpen(true);
                    break;
            }
            setGeneratedContent(prev => ({...prev, [type]: data}));
        } catch (e) {
            console.error(`Failed to generate ${type}`, e);
            setActiveTool(null);
        } finally {
            setLoadingStates(prev => ({ ...prev, [type]: false }));
        }
    };

    const ToolButton = ({ type, icon: Icon, label }: { type: ToolType, icon: React.FC<{className?: string}>, label: string}) => (
        <button 
            onClick={() => handleToolClick(type)}
            className={`flex-1 flex flex-col items-center justify-center p-3 rounded-xl text-sm font-bold transition-colors ${activeTool === type && type !== 'mindmap' && type !== 'report' ? (theme.name === 'dark' ? 'bg-blue-600/50' : 'bg-blue-500/20') : 'bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'}`}
        >
            {loadingStates[type] ? <div className="h-6"><LoadingIndicator/></div> : <Icon className="w-6 h-6 mb-1"/>}
            <span>{label}</span>
        </button>
    );

    return (
        <div className="mt-6 pt-4 border-t border-black/10 dark:border-white/10">
            <h4 className="text-sm font-black uppercase tracking-wider mb-3 opacity-90">Studio Tools</h4>
            <div className="flex items-stretch gap-3">
                <ToolButton type="audio" icon={AudioOverviewIcon} label="Audio" />
                <ToolButton type="mindmap" icon={MindMapIcon} label="Mind Map" />
                <ToolButton type="flashcards" icon={FlashcardsIcon} label="Flashcards" />
                <ToolButton type="quiz" icon={QuizIcon} label="Quiz" />
                <ToolButton type="report" icon={DocumentTextIcon} label="Report" />
            </div>

            <div className="mt-4">
                {activeTool && loadingStates[activeTool] && (
                    <div className="flex justify-center p-6">
                        <LoadingIndicator />
                    </div>
                )}
                {activeTool && !loadingStates[activeTool] && generatedContent[activeTool] && (
                    <div className="p-1">
                         {activeTool === 'audio' && <AudioPlayer base64Audio={generatedContent.audio} theme={theme} />}
                        {activeTool === 'flashcards' && <FlashcardCarousel cards={generatedContent.flashcards} theme={theme} />}
                        {activeTool === 'quiz' && <Quiz questions={generatedContent.quiz} theme={theme} />}
                    </div>
                )}
            </div>
             {isMindMapModalOpen && generatedContent.mindmap && (
                 <MindMapModal
                    isOpen={isMindMapModalOpen}
                    onClose={() => setIsMindMapModalOpen(false)}
                    initialData={generatedContent.mindmap}
                    theme={theme}
                    context={context}
                    onAskQuestion={onAskQuestion}
                />
            )}
            {isReportModalOpen && generatedContent.report && (
                <ReportModal 
                    isOpen={isReportModalOpen}
                    onClose={() => setIsReportModalOpen(false)}
                    title={title || "Explanation Report"}
                    content={generatedContent.report.reportText}
                    imageUrls={generatedContent.report.imageUrls}
                    theme={theme}
                />
            )}
        </div>
    );
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, userProfile, theme, onMoveReportToExplain, onAskQuestion }) => {
    const isUser = message.sender === 'user';
    const bubbleClasses = isUser ? theme.classes.messageUser : theme.classes.messageAi;
    const textClasses = isUser ? theme.classes.messageUserText : theme.classes.messageAiText;
    const UserAvatar = Avatars[userProfile.avatarId] || Avatars.avatar1;
    const [isCopied, setIsCopied] = useState(false);
    const [isMindMapModalOpen, setIsMindMapModalOpen] = useState(false);
        
    useEffect(() => {
        // Clean up object URLs created for user file previews
        return () => {
            message.uploadedFilesInfo?.forEach(fileInfo => {
                URL.revokeObjectURL(fileInfo.url);
            });
        };
    }, [message.uploadedFilesInfo]);

    const handleCopy = () => {
        let textToCopy = '';

        if (message.text) {
            textToCopy += message.text;
        }

        if (message.explanationPoints && message.explanationPoints.length > 0) {
            if (textToCopy) textToCopy += '\n\n';
            textToCopy += message.explanationPoints.map(p => `### ${p.title}\n${p.explanation}`).join('\n\n');
        }

        if (message.sources && message.sources.length > 0) {
            if (textToCopy) textToCopy += '\n\n---\n\n';
            textToCopy += 'Sources:\n' + message.sources.map(s => `- ${s.title}: ${s.uri}`).join('\n');
        }
        
        if (textToCopy.trim()) {
            navigator.clipboard.writeText(textToCopy.trim());
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }
    };

    const AiAvatar = () => {
        const isDarkTheme = theme.name === 'Dark';
        const containerClass = isDarkTheme ? 'bg-blue-600' : 'bg-black';
        const iconClass = 'text-white';
        return (
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${containerClass}`}>
                <YourAiChipIcon className={`w-6 h-6 ${iconClass}`} />
            </div>
        );
    };

    const renderGeneratedItem = (item: GeneratedItem) => {
        switch (item.type) {
            case 'Audio Overview':
                return <AudioPlayer base64Audio={item.data} theme={theme} />;
            case 'Mind Map':
                return (
                    <>
                        <button onClick={() => setIsMindMapModalOpen(true)} className={`mt-3 w-full text-center p-3 rounded-xl font-bold text-base transition-colors ${theme.classes.button}`}>
                            Open Interactive Mind Map
                        </button>
                        <MindMapModal
                            isOpen={isMindMapModalOpen}
                            onClose={() => setIsMindMapModalOpen(false)}
                            initialData={item.data}
                            theme={theme}
                            context={message.context || ''}
                            onAskQuestion={onAskQuestion}
                        />
                    </>
                );
            case 'Flashcards':
                return <FlashcardCarousel cards={item.data} theme={theme} />;
            case 'Quiz':
                return <Quiz questions={item.data} theme={theme} />;
            default:
                return null;
        }
    };

    const cleanText = (t: string) => t.replace(/\*\*/g, '');

    const renderMessageContent = () => {
        const { mode, text, imageUrls, uploadedFilesInfo, generatedItem } = message;

        // User messages
        if (isUser) {
            return (
                <>
                    {uploadedFilesInfo && uploadedFilesInfo.length > 0 && (
                        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {uploadedFilesInfo.map((file, index) => (
                                <div key={index} className="relative group">
                                    {file.type.startsWith('image/') ? (
                                        <img src={file.url} alt={file.name} className="w-full h-28 object-cover rounded-xl shadow-sm" />
                                    ) : (
                                        <div className="w-full h-28 rounded-xl bg-gray-200 dark:bg-gray-700 flex flex-col items-center justify-center p-3">
                                            <PdfIcon className="w-10 h-10 text-red-500" />
                                            <span className="text-sm font-bold text-center mt-2 truncate w-full">{file.name}</span>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                    {text && <p className="mt-2 leading-relaxed">{text}</p>}
                </>
            );
        }

        // AI messages
        if (generatedItem) {
            return (
                <>
                    {text && <p className="mt-2 leading-relaxed">{cleanText(text)}</p>}
                    <div className="mt-3 border-t border-black/10 dark:border-white/10 pt-3">
                        {renderGeneratedItem(generatedItem)}
                    </div>
                </>
            );
        }
        
        // Mode-specific rendering
        if (mode === AppMode.Report) {
             return (
                <>
                    {imageUrls?.[0] && <img src={imageUrls[0]} alt="Report Cover" className="mt-3 rounded-xl w-full object-cover shadow-md" />}
                    {text && <SimpleMarkdownRenderer text={text} middleImage={imageUrls?.[1]} lastImage={imageUrls?.[2]} theme={theme} />}
                    <div className="mt-6 pt-4 border-t border-black/10 dark:border-white/10">
                        <button onClick={() => onMoveReportToExplain(text || '')} className={`w-full text-center p-3 rounded-xl font-bold text-base transition-colors ${theme.classes.button}`}>
                            <div className="flex items-center justify-center gap-2">
                                <DocumentTextIcon className="w-5 h-5" />
                                <span>Discuss in Explain Me</span>
                            </div>
                        </button>
                    </div>
                </>
            );
        }

        // Default / Explain / Chat modes
        return (
            <>
                {/* For Explain/Source Mode, use the Markdown Renderer */}
                {mode === AppMode.Source && text ? (
                    <SimpleMarkdownRenderer text={text} middleImage={imageUrls?.[1]} lastImage={imageUrls?.[2]} theme={theme} />
                ) : (
                    <>
                         {/* Default Chat Render */}
                         {text && <p className="mt-2 leading-relaxed">{cleanText(text)}</p>}
                         
                         {/* Handle Imagine/Edit Modes where we have prominent images */}
                         {imageUrls && imageUrls.length > 0 && (
                            <div className="mt-4 grid grid-cols-1 gap-4">
                                {imageUrls.map((url, i) => (
                                    <div key={i} className="relative rounded-xl overflow-hidden shadow-lg border-4 border-white/10">
                                        <img src={url} alt={`Generated content ${i+1}`} className="w-full h-auto object-cover" />
                                    </div>
                                ))}
                            </div>
                         )}
                    </>
                )}
                
                {mode === AppMode.Source && imageUrls?.[0] && <img src={imageUrls[0]} alt="Overview" className="mt-6 rounded-xl w-full object-cover shadow-md" />}

                {/* Embedded Studio for Explain Mode */}
                {mode === AppMode.Source && text && !message.isLoading && (
                    <StudioTools 
                        theme={theme} 
                        userProfile={userProfile} 
                        context={text + (message.sources ? JSON.stringify(message.sources) : "")} 
                        onAskQuestion={onAskQuestion}
                    />
                )}
            </>
        );
    };
    
    return (
        <div className={`w-full py-4 animate-fade-in-up`}>
            <div className={`max-w-4xl mx-auto flex items-end gap-4 px-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {!isUser && (
                    <div className="flex-shrink-0">
                        <AiAvatar />
                    </div>
                )}

                <div className={`relative group rounded-3xl p-6 max-w-2xl ${bubbleClasses} w-full shadow-sm`}>
                    <div className={`font-black text-lg flex items-center gap-2 mb-2 ${textClasses}`}>
                        {isUser ? "You" : "YourAI"}
                        {!isUser && <ModeIcon mode={message.mode} />}
                    </div>
                    <div className={`whitespace-pre-wrap text-xl font-bold`}>
                        {message.isLoading ? (
                            <div className="pt-2"><LoadingIndicator /></div>
                        ) : (
                            <>
                                {renderMessageContent()}
                                {message.sources && <SourcePreviewList sources={message.sources} theme={theme} />}
                            </>
                        )}
                    </div>
                     {!message.isLoading && (
                        <button 
                            onClick={handleCopy}
                            className={`absolute bottom-3 right-3 p-2 rounded-full transition-all duration-200 opacity-0 group-hover:opacity-100 focus:opacity-100 ${isCopied ? 'bg-green-500/20 text-green-600 dark:text-green-400' : 'bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20'}`}
                            aria-label="Copy message"
                        >
                            {isCopied ? <CheckIcon className="w-5 h-5" /> : <CopyIcon className="w-5 h-5" />}
                        </button>
                    )}
                </div>

                {isUser && (
                    <div className="flex-shrink-0">
                        <UserAvatar className="w-10 h-10 rounded-full" />
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatMessage;
