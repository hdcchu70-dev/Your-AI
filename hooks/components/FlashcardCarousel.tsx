
import React, { useState, useMemo } from 'react';
import { Flashcard, Theme } from '../types';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

interface FlashcardCarouselProps {
    cards: Flashcard[];
    theme: Theme;
}

const FlashcardCarousel: React.FC<FlashcardCarouselProps> = ({ cards, theme }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const [unknownCards, setUnknownCards] = useState<Flashcard[]>([]);
    const [knownCards, setKnownCards] = useState<Flashcard[]>([]);
    const [isFinished, setIsFinished] = useState(false);

    const activeCards = useMemo(() => cards.filter(c => 
        !unknownCards.some(uc => uc.front === c.front) && 
        !knownCards.some(kc => kc.front === c.front)
    ), [cards, unknownCards, knownCards]);

    const currentCard = activeCards[currentIndex];

    const handleNext = (knewIt: boolean) => {
        if (!currentCard) return;

        if (knewIt) {
            setKnownCards(prev => [...prev, currentCard]);
        } else {
            setUnknownCards(prev => [...prev, currentCard]);
        }

        setFlipped(false);
        if (currentIndex >= activeCards.length - 1) {
            setIsFinished(true);
        }
    };

    if (isFinished) {
        return (
            <div className={`mt-4 p-4 rounded-lg ${theme.classes.messageAi}`}>
                <h3 className="font-bold text-lg mb-2">Deck Finished!</h3>
                <p className="text-sm mb-4">You knew {knownCards.length} card(s) and marked {unknownCards.length} for review.</p>
                {unknownCards.length > 0 && (
                    <div>
                        <h4 className="font-semibold mb-2">Quick Revision:</h4>
                        <div className="space-y-3">
                            {unknownCards.map((card, index) => (
                                <div key={index} className="p-2 bg-black/5 dark:bg-white/5 rounded-md text-sm">
                                    <p><strong>Q:</strong> {card.front}</p>
                                    <p><strong>A:</strong> {card.back}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        );
    }
    
    if (!currentCard) {
         return (
            <div className={`mt-4 p-4 rounded-lg ${theme.classes.messageAi}`}>
                 <h3 className="font-bold text-lg">All cards reviewed!</h3>
            </div>
         )
    }

    return (
        <div className="mt-4">
            <div className="relative w-full h-48" onClick={() => setFlipped(!flipped)}>
                <div className={`relative w-full h-full rounded-lg shadow-md cursor-pointer transition-transform duration-500 transform-style-preserve-3d ${flipped ? 'rotate-y-180' : ''}`}>
                    <div className={`absolute w-full h-full p-4 backface-hidden flex items-center justify-center text-center rounded-lg ${theme.classes.messageAi}`}>
                        <p className="text-lg font-semibold">{currentCard.front}</p>
                    </div>
                    <div className={`absolute w-full h-full p-4 backface-hidden flex items-center justify-center text-center rounded-lg rotate-y-180 ${theme.classes.messageAi}`}>
                        <p>{currentCard.back}</p>
                    </div>
                </div>
            </div>
            
            <div className="flex justify-between items-center mt-3">
                <button 
                    onClick={() => handleNext(false)}
                    className="px-4 py-2 text-sm font-semibold rounded-full bg-red-500/20 text-red-700 dark:text-red-400 hover:bg-red-500/30 transition-colors"
                >
                    Not sure
                </button>
                <p className="text-sm font-mono">{knownCards.length + unknownCards.length + 1} / {cards.length}</p>
                 <button 
                    onClick={() => handleNext(true)}
                    className="px-4 py-2 text-sm font-semibold rounded-full bg-green-500/20 text-green-700 dark:text-green-400 hover:bg-green-500/30 transition-colors"
                >
                    I know it
                </button>
            </div>
        </div>
    );
};

export default FlashcardCarousel;
