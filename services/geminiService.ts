
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { fileToBase64 } from '../utils/fileUtils';
import { AppMode, ChatMessage, MindMapNode, Flashcard, QuizQuestion, Source, UserProfile } from "../types";

const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const getSourceContext = (sources: Source[]): string => {
    if (!sources || sources.length === 0) return '';
    const sourceText = sources.map(s => `Source: ${s.name}\nContent: ${s.content}`).join('\n\n');
    return `Use the following sources as your primary knowledge base:\n\n${sourceText}\n\n---\n\n`;
};

const prepareContents = async (prompt: string, sources?: Source[], files?: File[]) => {
    const textSources = sources?.filter(s => s.type !== 'image') || [];
    const imageSources = sources?.filter(s => s.type === 'image' && s.file) || [];
    
    const sourceContext = getSourceContext(textSources);
    const finalPrompt = sourceContext + prompt;
    
    const parts: any[] = [];
    
    // Prioritize adding image parts first if they exist
    if (imageSources.length > 0) {
        const imageParts = await Promise.all(imageSources.map(async (s) => {
             const base64Data = await fileToBase64(s.file!);
             return { inlineData: { data: base64Data, mimeType: s.file!.type } };
        }));
        parts.push(...imageParts);
    }
    
    if (files && files.length > 0) {
        const fileParts = await Promise.all(files.map(async (f) => {
             const base64Data = await fileToBase64(f);
             return { inlineData: { data: base64Data, mimeType: f.type } };
        }));
        parts.push(...fileParts);
    }
    
    parts.push({ text: finalPrompt });
    
    return parts;
};

export const generateTitle = async (prompt: string): Promise<string> => {
    if (!prompt || !prompt.trim()) return "New Conversation";
    
    const ai = getAiClient();
    const systemInstruction = "You are an expert at creating concise, relevant titles. Based on the user's prompt, generate a title for the conversation that is no more than 5 words. Respond only with the title text, nothing else. Do not use quotes or any other formatting.";
    
    const response = await ai.models.generateContent({
        model: 'gemini-flash-lite-latest',
        contents: `Generate a title for a chat that starts with this prompt: "${prompt}"`,
        config: {
            systemInstruction,
        },
    });
    return response.text.trim().replace(/^"|"$/g, '');
};

const baseSystemInstruction = "You are YourAI, a helpful and friendly assistant. Provide concise and clear answers. Do not use markdown formatting like asterisks for bolding. Respond only with plain text, except when formatting lists, code blocks, or tables.";

export const generateText = async (prompt: string, sources?: Source[], files?: File[]): Promise<string> => {
  const ai = getAiClient();
  const parts = await prepareContents(prompt, sources, files);
  
  // Use a vision-capable model if there are images
  const hasImages = parts.length > 1;
  const model = hasImages ? 'gemini-2.5-flash' : 'gemini-flash-lite-latest';

  const response = await ai.models.generateContent({
    model: model,
    contents: { parts },
    config: {
        systemInstruction: baseSystemInstruction
    }
  });
  return response.text;
};

export const generateComplexText = async (prompt: string, sources?: Source[], files?: File[]): Promise<string> => {
  const ai = getAiClient();
  const parts = await prepareContents(prompt, sources, files);

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: { parts },
    config: {
      systemInstruction: baseSystemInstruction,
      thinkingConfig: { thinkingBudget: 32768 },
    },
  });
  return response.text;
};

// --- Image Generation & Editing (Using gemini-2.5-flash-image for efficiency) ---

export const generateImage = async (prompt: string): Promise<{ text: string, imageUrls: string[] }> => {
    const ai = getAiClient();
    // Using gemini-2.5-flash-image for general image generation
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: prompt }] },
        config: {
            imageConfig: { aspectRatio: "1:1" }
        }
    });
    
    let text = '';
    const imageUrls: string[] = [];
    
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.text) {
                text += part.text;
            }
            if (part.inlineData) {
                imageUrls.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
            }
        }
    }
    
    if (imageUrls.length === 0 && !text) {
        text = "I couldn't generate an image for that prompt. Please try a different description.";
    }
    
    return { text, imageUrls };
};

export const editImage = async (prompt: string, imageFile: File): Promise<{ text: string, imageUrls: string[] }> => {
    const ai = getAiClient();
    const base64Data = await fileToBase64(imageFile);
    
    // Using gemini-2.5-flash-image for editing
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: { mimeType: imageFile.type, data: base64Data } },
                { text: prompt }
            ]
        },
        config: {
             imageConfig: { aspectRatio: "1:1" }
        }
    });

    let text = '';
    const imageUrls: string[] = [];
    
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.text) {
                text += part.text;
            }
            if (part.inlineData) {
                imageUrls.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
            }
        }
    }
    
    if (imageUrls.length === 0 && !text) {
        text = "I couldn't edit the image. Please try a different prompt or image.";
    }

    return { text, imageUrls };
};


export const generateExplainResponse = async (prompt: string, userProfile: UserProfile): Promise<{ text: string; sources: Source[]; imageUrls: string[] }> => {
    const ai = getAiClient();
    
    const personalization = `User Profile: Age ${userProfile.age || 'General Audience'}, Hobbies: ${userProfile.hobbies || 'General'}.
    Adapt the explanation to be suitable for this age group. Use analogies related to their hobbies if possible.
    
    STRUCTURE INSTRUCTIONS:
    1. Break the explanation down into 4-5 distinct sections.
    2. MUST start EVERY section with a heading using "## Heading Name".
    3. Keep paragraphs short, simple, and easy to understand. Avoid long walls of text.
    4. Start with a brief introduction (also with a ## heading like '## Introduction').
    
    IMPORTANT: Provide a comprehensive list of exactly 6 sources. Prioritize YouTube videos and Wikipedia articles.
    STRICT FORMATTING RULE: Do NOT use markdown formatting like **bold** or *italics*. Do not use asterisks in the text body. Write in clean, plain text only.
    
    CRITICAL: Do not list the sources or references in the text response itself. They will be displayed separately in the UI.`;
    
    // 1. Generate Text with Search Grounding
    const textResponse = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: `${personalization}\n\nExplain the following topic clearly and comprehensively: "${prompt}"`,
        config: {
            tools: [{ googleSearch: {} }],
        }
    });
    
    const text = textResponse.text;
    
    // 2. Extract Sources - Target exactly 6
    const sourcesRaw = (textResponse.candidates?.[0]?.groundingMetadata?.groundingChunks || [])
        .filter((chunk: any) => chunk.web && chunk.web.uri && chunk.web.title)
        .map((chunk: any) => ({ title: chunk.web.title, uri: chunk.web.uri }));
        
    let sources: Source[] = [];
    if (sourcesRaw.length > 0) {
        // Take up to 6 unique sources
        const uniqueSources = Array.from(new Map(sourcesRaw.map((item:any) => [item.uri, item])).values()).slice(0, 6) as any[];
        sources = uniqueSources.map((s, i) => {
            let type: 'web' | 'youtube' = 'web';
            if (s.uri.includes('youtube.com') || s.uri.includes('youtu.be')) type = 'youtube';
            
            return {
                id: `src-${Date.now()}-${i}`,
                name: s.title,
                type: type,
                content: "Source from Google Search",
                uri: s.uri,
                summary: "Source used for grounding."
            };
        });
    }

    // 3. Generate Image (Switched to gemini-2.5-flash-image for cost efficiency)
    let imageUrls: string[] = [];
    try {
        const imagePrompt = `Generate 3 distinct, high-quality, educational illustrations explaining different aspects of: "${prompt}". The images should be suitable for a ${userProfile.age || 'general'} audience. Style: Clear, informative, photorealistic or diagrammatic as appropriate.`;
        const imageResponse = await ai.models.generateContent({
             model: 'gemini-2.5-flash-image',
             contents: { parts: [{ text: imagePrompt }] },
             config: {
                 imageConfig: { aspectRatio: "16:9" }
             }
        });

        if (imageResponse.candidates?.[0]?.content?.parts) {
            for (const part of imageResponse.candidates[0].content.parts) {
                if (part.inlineData) {
                    imageUrls.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
                }
            }
        }
    } catch (e) {
        console.error("Image generation failed", e);
    }

    return { text, sources, imageUrls };
};

export const summarizeUrl = async (url: string, type: 'web' | 'youtube'): Promise<Source> => {
    const ai = getAiClient();
    const systemInstruction = `You are a highly accurate summarization engine. Your task is to provide the exact title and a detailed summary for the provided web source.
- For YouTube links, the title MUST be the exact video title.
- Your response MUST be based ONLY on the content from the provided URL. Do not guess or use other knowledge.
- Respond with the title on the first line, followed by "---" on a new line, followed by the summary.
- If you cannot access the URL, respond with "Error: Could not access URL".`;

    const prompt = `Provide the title and summary for this URL: ${url}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingBudget: 8192 },
      }
    });

    const text = response.text.trim();

    if (text.startsWith("Error:")) {
        throw new Error(text);
    }
    
    const parts = text.split('\n---\n');
    const title = parts[0]?.trim() || "Untitled Source";
    const summary = parts.slice(1).join('\n---\n').trim() || "No summary available.";

    if (title === "Untitled Source" && summary.length < 20) {
        throw new Error("Failed to extract meaningful content from the URL.");
    }

    return {
      id: `source-${type}-${Date.now()}`,
      name: title,
      type: type,
      content: summary,
      uri: url,
    };
};


const sourcePreviewSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            title: { type: Type.STRING },
            uri: { type: Type.STRING },
            summary: { type: Type.STRING },
        },
        required: ['title', 'uri', 'summary'],
    },
};

const processRawSources = async (rawSources: { title: string; uri: string; }[]): Promise<{ title: string; uri: string; summary: string; }[]> => {
    const ai = getAiClient();
    // Process up to 6 sources
    const uniqueSources = Array.from(new Map(rawSources.map(item => [item.uri, item])).values()).slice(0, 6);
    
    if (uniqueSources.length === 0) return [];
    
    const systemInstruction = "You are a content summarizer. For the following list of web sources, provide a one-sentence summary for each. Return the result as a JSON array matching the schema.";
    const prompt = `Process these sources:\n${JSON.stringify(uniqueSources.map(({title, uri}) => ({title, uri})))}`;
    
    const summaryResponse = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: sourcePreviewSchema,
        },
    });

    return JSON.parse(summaryResponse.text) as { title: string; uri: string; summary: string }[];
};


export const findSources = async (prompt: string): Promise<{ title: string; uri: string; summary: string; }[]> => {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Find exactly 6 high-quality web sources about: "${prompt}". Prioritize Wikipedia and YouTube.`,
        config: {
            systemInstruction: `Find relevant web sources for the topic: "${prompt}".`,
            tools: [{ googleSearch: {} }],
        },
    });

    let sourcesRaw: { title: string; uri: string; }[] = (response.candidates?.[0]?.groundingMetadata?.groundingChunks || [])
        .filter((chunk: any) => chunk.web && chunk.web.uri && chunk.web.title)
        .map((chunk: any) => ({ uri: chunk.web.uri, title: chunk.web.title }));
        
    const hasWikipediaSource = sourcesRaw.some(source => source.uri.includes('wikipedia.org'));

    if (!hasWikipediaSource) {
        const wikipediaResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Find the specific Wikipedia article for: "${prompt}"`,
            config: {
                systemInstruction: `Return only the most relevant Wikipedia article for the user's query.`,
                tools: [{ googleSearch: {} }],
            },
        });
        
        const wikipediaSources: { title: string; uri: string; }[] = (wikipediaResponse.candidates?.[0]?.groundingMetadata?.groundingChunks || [])
            .filter((chunk: any) => chunk.web && chunk.web.uri && chunk.web.title && chunk.web.uri.includes('wikipedia.org'))
            .map((chunk: any) => ({ uri: chunk.web.uri, title: chunk.web.title }));

        if (wikipediaSources.length > 0) {
            sourcesRaw.unshift(wikipediaSources[0]);
        }
    }
        
    if (sourcesRaw.length === 0) {
        throw new Error("Could not find any relevant sources. Please try a different topic.");
    }
    
    return await processRawSources(sourcesRaw);
};

const explanationPointsSchema = {
    type: Type.OBJECT,
    properties: {
        points: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                },
                required: ['title', 'explanation'],
            },
        },
    },
    required: ['points'],
};

export const generateReport = async (context: string, sources?: Source[]): Promise<{ reportText: string; imageUrls: string[]; sources: { title: string; uri: string; summary: string; }[] }> => {
    const ai = getAiClient();
    
    const parts = await prepareContents(context, sources);

    // If context is empty but we have sources, create a title from sources
    const topicForImages = context ? await generateTitle(context) : (sources && sources.length > 0 ? sources[0].name : "General Report");

    const reportSystemInstruction = `You are a research assistant. Generate a comprehensive and well-structured report on the topic. 
    The report should include:
    1.  A clear title.
    2.  A brief introduction.
    3.  Several sections with clear headings (using '##' for headings).
    4.  Bulleted or numbered lists for key points (using '-' or '1.').
    5.  A concluding summary.
    Use the provided sources as your primary knowledge base. Also use Google Search to gather up-to-date information. Write in a clear, professional, and engaging tone. Do not use markdown bolding (asterisks).`;

    const reportPromise = ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: { parts },
        config: {
            systemInstruction: reportSystemInstruction,
            tools: [{ googleSearch: {} }],
        },
    });

    // Switched to gemini-2.5-flash-image for report images as well
    const imagePromise = ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: `Generate 3 distinct, professional, and abstract cover images for a report about: ${topicForImages}. Use different visual styles for each: one symbolic, one minimalist, and one data-visualization inspired.` }] },
        config: {
            imageConfig: { aspectRatio: "16:9" }
        }
    }).then(response => {
        const imgs: string[] = [];
        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    imgs.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
                }
            }
        }
        return imgs;
    });

    const [reportResponse, imageUrls] = await Promise.all([reportPromise, imagePromise]);

    const reportText = reportResponse.text;
    if (!reportText) {
        throw new Error("Failed to generate the report text.");
    }

    const sourcesRaw: { title: string; uri: string; }[] = (reportResponse.candidates?.[0]?.groundingMetadata?.groundingChunks || [])
        .filter((chunk: any) => chunk.web && chunk.web.uri && chunk.web.title)
        .map((chunk: any) => ({ uri: chunk.web.uri, title: chunk.web.title }));
    
    const foundSources = await processRawSources(sourcesRaw);

    return { reportText, imageUrls, sources: foundSources };
};


// --- New functions for "Explain Me" tools ---

const mindMapSchema = {
    type: Type.OBJECT,
    properties: {
        topic: { type: Type.STRING },
        children: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    topic: { type: Type.STRING },
                    children: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                topic: { type: Type.STRING },
                            },
                        },
                    },
                },
            },
        },
    },
    required: ['topic'],
};

export const generateMindMap = async (context: string, sources?: Source[]): Promise<MindMapNode> => {
    const ai = getAiClient();
    const finalContext = `Based on the following context/sources, generate a hierarchical mind map. The main topic should be the root.
    IMPORTANT: Generate at least 8-10 items (children/sub-children combined) to make the map comprehensive.
    Keep topic names concise.\n\nContext: "${context}"`;
    const parts = await prepareContents(finalContext, sources);
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
            systemInstruction: "You are a mind map generator. Create a comprehensive JSON structure for the given context, following the provided schema. If sources are provided, the mind map MUST be based on their content.",
            responseMimeType: "application/json",
            responseSchema: mindMapSchema,
        },
    });
    return JSON.parse(response.text);
};


const mindMapChildrenSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            topic: { type: Type.STRING },
        },
        required: ["topic"],
    },
};

export const generateMindMapNodeChildren = async (parentTopic: string, context: string): Promise<MindMapNode[]> => {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `The parent topic is "${parentTopic}". Based on the context below, generate 3-5 related sub-topics (children) for it. Keep the topic names concise and directly related to the parent.\n\nContext: "${context}"`,
        config: {
            systemInstruction: "You expand mind maps. Generate a JSON array of child node objects for the given parent topic.",
            responseMimeType: "application/json",
            responseSchema: mindMapChildrenSchema,
        },
    });
    const children = JSON.parse(response.text) as { topic: string }[];
    return children.map(child => ({ topic: child.topic, children: [] }));
};


const flashcardsSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            front: { type: Type.STRING, description: "A question or term." },
            back: { type: Type.STRING, description: "The answer or definition." },
        },
        required: ['front', 'back'],
    },
};

export const generateFlashcards = async (context: string, sources?: Source[]): Promise<Flashcard[]> => {
    const ai = getAiClient();
    const finalContext = `From the context provided, generate 5-8 flashcards. Each should have a 'front' (question/term) and a 'back' (answer/definition).\n\nContext: "${context}"`;
    const parts = await prepareContents(finalContext, sources);

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
            systemInstruction: "You are a flashcard generator. Create a JSON array of flashcard objects from the context. If sources are provided, the flashcards MUST be based on their content.",
            responseMimeType: "application/json",
            responseSchema: flashcardsSchema,
        },
    });
    return JSON.parse(response.text);
};

const quizSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.STRING },
        },
        required: ['question', 'options', 'correctAnswer'],
    },
};

export const generateQuiz = async (context: string, sources?: Source[]): Promise<QuizQuestion[]> => {
    const ai = getAiClient();
    const finalContext = `From the context provided, generate a 3-5 question multiple-choice quiz. Each question needs 4 options, and one must be correct. The correctAnswer field must exactly match one of the options.\n\nContext: "${context}"`;
    const parts = await prepareContents(finalContext, sources);

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
            systemInstruction: "You are a quiz generator. Create a JSON array of quiz question objects from the context. If sources are provided, the quiz questions MUST be based on their content.",
            responseMimeType: "application/json",
            responseSchema: quizSchema,
        },
    });
    return JSON.parse(response.text);
};

const questionsSchema = {
    type: Type.ARRAY,
    items: { type: Type.STRING },
};

export const generateQuestionsForVideo = async (videoTitle: string): Promise<string[]> => {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Generate 3 short, engaging questions related to the video title: "${videoTitle}".`,
        config: {
            responseMimeType: "application/json",
            responseSchema: questionsSchema,
        },
    });
    return JSON.parse(response.text);
};

export const generatePodcast = async (topic: string, age: string, hobbies: string, context: string, sources?: Source[]): Promise<string> => {
    const ai = getAiClient();
    let personalization = `The script should be tailored for a ${age}-year-old.`;
    if (hobbies) {
        personalization += ` This person is interested in ${hobbies}. Use analogies related to these hobbies to explain complex ideas.`;
    }
    
    let sourceInstruction = "";
    if (sources && sources.length > 0) {
        sourceInstruction = "IMPORTANT: Use the provided sources as the PRIMARY material for the podcast content.";
    }
    
    const scriptPrompt = `You are a podcast script writer. Create a short, engaging, and friendly podcast script (around 150-200 words) summarizing the main points about "${topic}". ${personalization} ${sourceInstruction}
    
    Use the following conversation context as additional background if available:
    ${context}
    
    Start with a friendly greeting and end with a thoughtful sign-off. The tone should be conversational and easy to understand. Do not include any sound effect cues like "[upbeat music]". Just provide the spoken text.`;
    
    const parts = await prepareContents(scriptPrompt, sources);

    const scriptResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
    });
    const script = scriptResponse.text;

    const ttsResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: script }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' }, // A friendly, clear voice
                },
            },
        },
    });
    
    const base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
        throw new Error("Failed to generate audio for the podcast.");
    }
    return base64Audio;
};
