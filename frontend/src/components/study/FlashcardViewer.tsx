import { useState } from 'react';
import { Flashcard } from '@/types';
import { cn } from '@/utils';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface FlashcardViewerProps {
  cards: Flashcard[];
}

export function FlashcardViewer({ cards }: FlashcardViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownCards, setKnownCards] = useState<Set<number>>(new Set());

  const card = cards[currentIndex];
  const total = cards.length;

  const goNext = () => {
    setFlipped(false);
    setTimeout(() => setCurrentIndex((i) => Math.min(i + 1, total - 1)), 150);
  };

  const goPrev = () => {
    setFlipped(false);
    setTimeout(() => setCurrentIndex((i) => Math.max(i - 1, 0)), 150);
  };

  const markKnown = () => {
    setKnownCards((prev) => new Set(prev).add(currentIndex));
    if (currentIndex < total - 1) goNext();
  };

  const reset = () => {
    setCurrentIndex(0);
    setFlipped(false);
    setKnownCards(new Set());
  };

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Progress bar */}
      <div className="w-full flex items-center gap-3">
        <span className="text-xs text-surface-400 font-mono w-12 text-right">
          {currentIndex + 1}/{total}
        </span>
        <div className="flex-1 h-1.5 bg-surface-200 dark:bg-surface-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-500 rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / total) * 100}%` }}
          />
        </div>
        <span className="text-xs text-emerald-500 font-medium w-12">
          {knownCards.size}/{total}
        </span>
      </div>

      {/* Flashcard */}
      <div
        className="w-full max-w-lg h-56 cursor-pointer perspective-1000"
        onClick={() => setFlipped((f) => !f)}
        style={{ perspective: '1000px' }}
      >
        <div
          className="relative w-full h-full transition-transform duration-500"
          style={{
            transformStyle: 'preserve-3d',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 card p-6 flex flex-col items-center justify-center text-center"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <p className="text-xs font-medium text-brand-500 uppercase tracking-wider mb-3">
              Question
            </p>
            <p className="text-base font-medium text-surface-900 dark:text-surface-100 leading-relaxed">
              {card.front}
            </p>
            <p className="text-xs text-surface-400 mt-4">Click to reveal answer</p>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 card p-6 flex flex-col items-center justify-center text-center bg-brand-50 dark:bg-brand-950/30 border-brand-200 dark:border-brand-900"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <p className="text-xs font-medium text-brand-500 uppercase tracking-wider mb-3">
              Answer
            </p>
            <p className="text-sm text-surface-800 dark:text-surface-200 leading-relaxed">
              {card.back}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          onClick={goPrev}
          disabled={currentIndex === 0}
          icon={<ChevronLeft className="w-4 h-4" />}
        >
          Prev
        </Button>

        {flipped && (
          <Button
            variant="primary"
            size="sm"
            onClick={markKnown}
            className={cn(knownCards.has(currentIndex) && 'bg-emerald-600 hover:bg-emerald-700')}
          >
            {knownCards.has(currentIndex) ? '✓ Known' : 'Got it!'}
          </Button>
        )}

        <Button
          variant="secondary"
          size="sm"
          onClick={goNext}
          disabled={currentIndex === total - 1}
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </Button>

        <Button variant="ghost" size="sm" onClick={reset} icon={<RotateCcw className="w-3.5 h-3.5" />}>
          Reset
        </Button>
      </div>

      {/* Summary */}
      {knownCards.size === total && (
        <div className="w-full p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-center animate-fade-in">
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            🎉 You've reviewed all {total} cards!
          </p>
          <Button variant="secondary" size="sm" onClick={reset} className="mt-2">
            Start over
          </Button>
        </div>
      )}
    </div>
  );
}
