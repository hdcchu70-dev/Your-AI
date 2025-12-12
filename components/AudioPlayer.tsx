
import React, { useState, useEffect, useRef } from 'react';
import { decodeAudioData } from '../utils/audioUtils';
import { decode } from '../utils/audioUtils';
import { Theme } from '../types';
import { PlayIcon } from './icons';

interface AudioPlayerProps {
    base64Audio: string;
    theme: Theme;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ base64Audio, theme }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [isReady, setIsReady] = useState(false);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);

    const audioContextRef = useRef<AudioContext | null>(null);
    const audioBufferRef = useRef<AudioBuffer | null>(null);
    const sourceRef = useRef<AudioBufferSourceNode | null>(null);
    // FIX: Initialize useRef with null and update type to allow null to fix invalid hook call.
    const animationFrameId = useRef<number | null>(null);

    // Refs for seeking and resuming
    const startOffsetRef = useRef(0);
    const contextStartTimeRef = useRef(0);
    const progressBarRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const setupAudio = async () => {
            if (!base64Audio) return;
            try {
                // Ensure audio context is created only once
                if (!audioContextRef.current) {
                    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
                }
                const audioBytes = decode(base64Audio);
                const buffer = await decodeAudioData(audioBytes, audioContextRef.current, 24000, 1);
                audioBufferRef.current = buffer;
                setDuration(buffer.duration);
                setIsReady(true);
            } catch (error) {
                console.error("Failed to decode audio data:", error);
            }
        };
        setupAudio();
        
        return () => {
            if (sourceRef.current) {
                // Fix: Added argument to stop() for cross-browser compatibility.
                sourceRef.current.stop(0);
            }
            if(animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
        }
    }, [base64Audio]);
    
    const formatTime = (timeInSeconds: number) => {
        const time = Math.round(timeInSeconds);
        const minutes = Math.floor(time / 60);
        const seconds = time % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const updateUi = () => {
        if (!isPlaying || !audioContextRef.current || !audioBufferRef.current) return;

        const elapsedTimeInSegment = audioContextRef.current.currentTime - contextStartTimeRef.current;
        const newCurrentTime = startOffsetRef.current + elapsedTimeInSegment;
        
        setCurrentTime(Math.min(newCurrentTime, duration));
        setProgress(Math.min(newCurrentTime, duration) / duration);
        
        animationFrameId.current = requestAnimationFrame(updateUi);
    };

    const play = (offset: number) => {
        if (!isReady || !audioContextRef.current || !audioBufferRef.current) return;
        
        if (sourceRef.current) {
            sourceRef.current.onended = null;
            // Fix: Added argument to stop() for cross-browser compatibility.
            sourceRef.current.stop(0);
        }

        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume();
        }
        
        const newSource = audioContextRef.current.createBufferSource();
        newSource.buffer = audioBufferRef.current;
        newSource.connect(audioContextRef.current.destination);
        
        startOffsetRef.current = offset;
        contextStartTimeRef.current = audioContextRef.current.currentTime;
        
        newSource.start(0, offset);
        sourceRef.current = newSource;
        setIsPlaying(true);
        
        if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = requestAnimationFrame(updateUi);

        newSource.onended = () => {
            if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
            // A small tolerance is needed for floating point inaccuracies
            if (currentTime >= duration - 0.1) {
                setIsPlaying(false);
                setProgress(1);
                setCurrentTime(duration);
                startOffsetRef.current = 0;
            }
        };
    };

    const pause = () => {
        if (!audioContextRef.current || !sourceRef.current) return;
        
        const elapsedTimeInSegment = audioContextRef.current.currentTime - contextStartTimeRef.current;
        startOffsetRef.current += elapsedTimeInSegment;
        
        sourceRef.current.onended = null;
        // Fix: Added argument to stop() for cross-browser compatibility.
        sourceRef.current.stop(0);
        sourceRef.current = null;
        
        setIsPlaying(false);
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
        }
    };

    const togglePlayPause = () => {
        if (isPlaying) {
            pause();
        } else {
            // If playback finished, start from the beginning
            const offset = (currentTime >= duration - 0.1) ? 0 : startOffsetRef.current;
            if (offset === 0) { // Reset UI if starting over
                setCurrentTime(0);
                setProgress(0);
            }
            play(offset);
        }
    };
    
    const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!isReady || !audioBufferRef.current || !progressBarRef.current) return;
        const progressBar = progressBarRef.current;
        const rect = progressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const width = progressBar.clientWidth;
        const newProgress = Math.max(0, Math.min(1, clickX / width));
        const newTime = newProgress * duration;
        
        setCurrentTime(newTime);
        setProgress(newProgress);
        
        if (isPlaying) {
            play(newTime);
        } else {
            startOffsetRef.current = newTime;
        }
    };
    
    return (
        <div className={`mt-4 p-3 rounded-lg flex items-center gap-3 ${theme.classes.messageAi} border ${theme.name === 'Light' ? 'border-gray-200' : 'border-gray-700/80'}`}>
            <button
                onClick={togglePlayPause}
                disabled={!isReady}
                className={`flex items-center justify-center w-8 h-8 rounded-full transition-colors ${theme.classes.button} disabled:opacity-50`}
                aria-label={isPlaying ? "Pause podcast" : "Play podcast"}
            >
                {isPlaying ? (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>
                ) : (
                    <PlayIcon />
                )}
            </button>
            <div className="flex flex-col w-full gap-1">
                <span className="text-sm font-medium">Explanation Podcast</span>
                <div 
                    ref={progressBarRef}
                    onClick={handleSeek}
                    className="relative w-full h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full cursor-pointer group"
                >
                    <div className="absolute h-full bg-blue-500 rounded-full" style={{ width: `${progress * 100}%` }}>
                       <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-blue-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    </div>
                </div>
                <div className="flex justify-between text-xs font-mono -mt-0.5">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration)}</span>
                </div>
            </div>
        </div>
    );
};

export default AudioPlayer;
