
import React, { useState, useEffect, useCallback } from 'react';
import { MindMapNode as MindMapNodeData, Theme } from '../types';
import { CloseIcon, ExpandPlusIcon } from './icons';
import * as geminiService from '../services/geminiService';

interface MindMapNodeProps {
  node: MindMapNodeData;
  theme: Theme;
  onExpand: (node: MindMapNodeData) => void;
  onAsk: (topic: string) => void;
  isExpanding: boolean;
  isRoot?: boolean;
}

const MindMapNode: React.FC<MindMapNodeProps> = ({ node, theme, onExpand, onAsk, isExpanding, isRoot = false }) => {
  const nodeBgColor = isRoot 
    ? (theme.name === 'Dark' ? 'bg-blue-600/30' : 'bg-blue-500/20') 
    : (theme.name === 'Dark' ? 'bg-gray-700' : 'bg-gray-100');
  const nodeTextColor = theme.name === 'Dark' ? 'text-gray-200' : 'text-gray-800';
  const borderColor = isRoot 
    ? (theme.name === 'Dark' ? 'border-blue-500/50' : 'border-blue-500/30')
    : (theme.name === 'Dark' ? 'border-gray-600' : 'border-gray-200');

  return (
    <li className="mind-map-node">
      <div className="flex items-center gap-2">
        <div
            onClick={() => onAsk(node.topic)}
            className={`mind-map-node-content relative inline-flex items-center p-2 px-3 rounded-lg border ${borderColor} ${nodeBgColor} ${nodeTextColor} cursor-pointer transition-colors hover:shadow-lg`}
            role="button"
            tabIndex={0}
        >
            <span>{node.topic}</span>
        </div>
        <button 
          onClick={() => onExpand(node)} 
          disabled={isExpanding}
          className="flex-shrink-0 w-6 h-6 rounded-md border border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center transition-colors disabled:opacity-50"
          aria-label={`Expand ${node.topic}`}
        >
          {isExpanding ? <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div> : <ExpandPlusIcon className="w-4 h-4" />}
        </button>
      </div>
      {node.children && node.children.length > 0 && (
        <ul className="mind-map-children">
          {node.children.map((child, index) => (
            <MindMapNode 
                key={index} 
                node={child} 
                theme={theme}
                onExpand={onExpand}
                onAsk={onAsk}
                isExpanding={isExpanding}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

interface MindMapModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialData: MindMapNodeData;
    theme: Theme;
    context: string;
    onAskQuestion: (question: string) => void;
}

const MindMapModal: React.FC<MindMapModalProps> = ({ isOpen, onClose, initialData, theme, context, onAskQuestion }) => {
    const [data, setData] = useState(initialData);
    const [isExpanding, setIsExpanding] = useState(false);
    
    useEffect(() => {
        setData(initialData);
    }, [initialData]);

    const findAndReplaceNode = (root: MindMapNodeData, targetTopic: string, newChildren: MindMapNodeData[]): MindMapNodeData => {
        if (root.topic === targetTopic) {
            return { ...root, children: newChildren };
        }
        if (root.children) {
            return {
                ...root,
                children: root.children.map(child => findAndReplaceNode(child, targetTopic, newChildren)),
            };
        }
        return root;
    };

    const handleExpandNode = useCallback(async (nodeToExpand: MindMapNodeData) => {
        setIsExpanding(true);
        try {
            const children = await geminiService.generateMindMapNodeChildren(nodeToExpand.topic, context);
            setData(currentData => findAndReplaceNode(currentData, nodeToExpand.topic, children));
        } catch (error) {
            console.error("Failed to expand mind map node:", error);
            alert("Sorry, I couldn't expand on that topic.");
        } finally {
            setIsExpanding(false);
        }
    }, [context]);
    
    const handleAskFromNode = (topic: string) => {
        onAskQuestion(`Please explain "${topic}" in more detail.`);
        onClose();
    }

    if (!isOpen) return null;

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
                aria-labelledby="mindmap-modal-title"
            >
                <div className={`w-full h-full max-w-4xl max-h-[90vh] rounded-2xl p-6 shadow-2xl ${theme.classes.modal} flex flex-col`}>
                    <div className="flex items-center justify-between mb-4 flex-shrink-0">
                        <h2 id="mindmap-modal-title" className="text-xl font-bold">Interactive Mind Map</h2>
                        <button onClick={onClose} className={`p-1 rounded-full ${theme.name === 'Dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`} aria-label="Close">
                            <CloseIcon className="w-5 h-5" />
                        </button>
                    </div>
                    <div className="flex-grow overflow-auto p-4 bg-black/5 dark:bg-white/5 rounded-lg">
                        <ul className="mind-map-tree">
                            <MindMapNode 
                                node={data} 
                                theme={theme} 
                                isRoot={true} 
                                onExpand={handleExpandNode}
                                onAsk={handleAskFromNode}
                                isExpanding={isExpanding}
                            />
                        </ul>
                    </div>
                     <p className={`text-xs mt-3 text-center ${theme.classes.disclaimer}`}>
                        Click on a topic to ask a question, or click '+' to expand it.
                    </p>
                </div>
            </div>
        </>
    );
};

export default MindMapModal;
