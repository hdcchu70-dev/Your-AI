
import React from 'react';
import { Theme } from '../types';
import { CloseIcon, DocumentTextIcon } from './icons';

interface ReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    content: string;
    imageUrls?: string[];
    theme: Theme;
}

const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, title, content, imageUrls, theme }) => {
    if (!isOpen) return null;

    // Helper to strip markdown bolding (**) and headings (##)
    const cleanText = (t: string) => t.replace(/\*\*/g, '').replace(/^##\s*/g, '');

    const blocks = content.split(/(?=^## )/m);
    const midPoint = Math.ceil(blocks.length / 2);

    const renderBlock = (block: string, index: number) => {
        const trimmedBlock = block.trim();
        if (trimmedBlock.startsWith('##')) {
            const headingContent = trimmedBlock.replace(/^##\s*/, '');
            const contentParts = headingContent.split('\n');
            const heading = cleanText(contentParts[0]);
            const paragraph = cleanText(contentParts.slice(1).join('\n').trim());
            return (
                <React.Fragment key={index}>
                    <h2 className="text-xl font-bold mt-4 mb-2">{heading}</h2>
                    {paragraph && <p className="mb-2 whitespace-pre-wrap">{paragraph}</p>}
                </React.Fragment>
            );
        }
        return <p key={index} className="mb-2 whitespace-pre-wrap">{cleanText(block.trim())}</p>;
    }

    return (
        <>
             <div
                className={`fixed inset-0 z-40 transition-opacity ${theme.classes.modalBackdrop}`}
                onClick={onClose}
                aria-hidden="true"
            />
            <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
            >
                 <div className={`w-full h-full max-w-4xl max-h-[90vh] rounded-2xl p-6 shadow-2xl ${theme.classes.modal} flex flex-col`}>
                     <div className="flex items-center justify-between mb-4 flex-shrink-0">
                        <div className="flex items-center gap-2">
                            <DocumentTextIcon className="w-6 h-6 text-blue-500" />
                            <h2 className="text-xl font-bold">{title || "Generated Report"}</h2>
                        </div>
                        <button onClick={onClose} className={`p-1 rounded-full ${theme.name === 'Dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`} aria-label="Close">
                            <CloseIcon className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="flex-grow overflow-auto p-6 bg-black/5 dark:bg-white/5 rounded-lg text-lg font-medium leading-relaxed">
                         {imageUrls && imageUrls.length > 0 && (
                             <div className="mb-6">
                                 <img src={imageUrls[0]} alt="Report Cover" className="w-full h-64 object-cover rounded-xl shadow-md" />
                             </div>
                         )}

                         <div className="space-y-4">
                            {blocks.slice(0, midPoint).map(renderBlock)}

                            {imageUrls && imageUrls[1] && (
                                <img src={imageUrls[1]} alt="Illustration" className="my-6 w-full rounded-xl object-cover shadow-sm" />
                            )}

                            {blocks.slice(midPoint).map((block, index) => renderBlock(block, index + midPoint))}

                            {imageUrls && imageUrls[2] && (
                                <img src={imageUrls[2]} alt="Conclusion Illustration" className="my-6 w-full rounded-xl object-cover shadow-sm" />
                            )}
                         </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default ReportModal;
