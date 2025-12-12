




export enum AppMode {
  Chat = "Chat",
  Imagine = "Imagine",
  Edit = "Edit",
  Think = "Think",
  Live = "Live",
  Source = "Source",
  Report = "Report",
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text?: string;
  imageUrls?: string[];
  isLoading?: boolean;
  mode: AppMode;
  sources?: Array<{ title: string; uri: string; summary:string; }>;
  explanationPoints?: Array<{ title: string; explanation: string; }>;
  uploadedFilesInfo?: { name: string; type: string; url: string; }[];
  context?: string; // Added for contextual tool generation
  generatedItem?: GeneratedItem; // For embedding generated tools in chat
}

export interface Conversation {
  id:string;
  title: string;
  timestamp: number;
  messages: ChatMessage[];
}

export interface MindMapNode {
  topic: string;
  children?: MindMapNode[];
}

// New types for Flashcards and Quizzes
export interface Flashcard {
  front: string;
  back: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string; // This will be one of the strings from the options array
}

// New type for uploaded source documents
export interface Source {
  id: string;
  name: string;
  type: 'pdf' | 'text' | 'image' | 'web' | 'youtube';
  content: string; // Extracted text content
  file?: File;
  uri?: string;
  summary?: string;
}

// New type for items generated in the Studio Panel
export interface GeneratedItem {
    id: string;
    type: 'Mind Map' | 'Quiz' | 'Flashcards' | 'Audio Overview' | 'Report';
    title: string;
    timestamp: number;
    data: any;
}


// New Types for Profile and Theming
export interface UserProfile {
    username: string;
    avatarId: string;
    avatarUrl?: string;
    theme: 'light' | 'dark';
    voice: 'male' | 'female';
    age: string;
    hobbies: string;
}

export interface Theme {
  name: string;
  classes: {
    body: string;
    chatWindow: string;
    messageUser: string;
    messageUserText: string;
    messageAi: string;
    messageAiText: string;
    inputArea: string;
    inputText: string;
    button: string;
    buttonDisabled: string;
    sidebar: string;
    modal: string;
    modalBackdrop: string;
    generationModeButton: string;
    generationModeButtonActive: string;
    disclaimer: string;
    headerButton: string;
    explainInputLabel: string;
    ageInput: string;
  };
}

export const themes: { [key: string]: Theme } = {
  light: {
    name: 'Light',
    classes: {
      body: 'bg-white text-gray-900',
      chatWindow: 'bg-white',
      messageUser: 'bg-blue-600',
      messageUserText: 'text-white text-xl font-bold',
      messageAi: 'bg-gray-100',
      messageAiText: 'text-gray-900 text-xl font-bold',
      inputArea: 'bg-gray-100',
      inputText: 'text-gray-900 placeholder-gray-500 text-xl font-bold',
      button: 'bg-black text-white hover:bg-gray-800',
      buttonDisabled: 'bg-gray-300 text-gray-500 cursor-not-allowed',
      sidebar: 'bg-white text-gray-900',
      modal: 'bg-white text-gray-900',
      modalBackdrop: 'backdrop-blur-md bg-white/30',
      generationModeButton: 'bg-gray-200/80 hover:bg-gray-300/80 text-gray-800',
      generationModeButtonActive: 'bg-blue-500/20 text-blue-700 border border-blue-500/50',
      disclaimer: 'text-gray-600 font-bold',
      headerButton: 'text-gray-700 hover:bg-gray-200/80',
      explainInputLabel: 'text-gray-900 font-bold',
      ageInput: 'bg-gray-100 border-gray-300 focus:border-blue-500 focus:ring-blue-500 font-bold text-gray-900',
    }
  },
  dark: {
    name: 'Dark',
    classes: {
      body: 'bg-gray-900 text-white',
      chatWindow: 'bg-gray-900',
      messageUser: 'bg-blue-600',
      messageUserText: 'text-white text-xl font-bold',
      messageAi: 'bg-gray-800',
      messageAiText: 'text-white text-xl font-bold',
      inputArea: 'bg-gray-800',
      inputText: 'text-white placeholder-gray-400 text-xl font-bold',
      button: 'bg-white text-black hover:bg-gray-200',
      buttonDisabled: 'bg-gray-600 text-gray-400 cursor-not-allowed',
      sidebar: 'bg-gray-900 text-white',
      modal: 'bg-gray-900 text-white',
      modalBackdrop: 'backdrop-blur-md bg-black/30',
      generationModeButton: 'bg-gray-700/80 hover:bg-gray-600/80 text-white',
      generationModeButtonActive: 'bg-blue-600/30 text-blue-400 border border-blue-500/50',
      disclaimer: 'text-gray-400 font-bold',
      headerButton: 'text-gray-200 hover:bg-gray-700/80',
      explainInputLabel: 'text-gray-200 font-bold',
      ageInput: 'bg-gray-700 border-gray-600 focus:border-blue-500 focus:ring-blue-500 text-white font-bold',
    }
  }
};

export type TextGenerationMode = 'quick' | 'deep' | 'explain' | 'source' | 'report' | 'live';
