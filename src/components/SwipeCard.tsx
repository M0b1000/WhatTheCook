import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from './Artwork';

type ReplayPhase = 'intro' | 'exit' | 'return' | null;

export function SwipeCard({ children, onNext, onPrevious, canPrevious, index, single = false, cards, loop = false, belowCard }: {
  children?: ReactNode;
  onNext: () => void;
  onPrevious: () => void;
  canPrevious: boolean;
  index: number;
  single?: boolean;
  loop?: boolean;
  cards: { key: string; content: ReactNode }[];
  belowCard?: ReactNode;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState(0);
  const cardKey = cards[index].key;
  const remainingCards = cards.length - index;
  const [replay, setReplay] = useState<ReplayPhase>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? null : 'intro');
  const replayRef = useRef<ReplayPhase>(replay);
  const entryCardKey = useRef(cardKey);
  const flyingCards = replay === 'intro' ? cards.slice(index, index + 5) : replay === 'return' ? cards : [];
  const backCount = Math.min(5, Math.max(1, remainingCards)) - 1;

  function finishReplay() {
    replayRef.current = null;
    setReplay(null);
  }

  // An assisted rejection can advance the front card while its entrance is playing.
  useLayoutEffect(() => {
    if (replayRef.current === 'intro' && cardKey !== entryCardKey.current) finishReplay();
  }, [cardKey]);

  function next() {
    if (replayRef.current) return;
    if (loop && remainingCards === 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      start.current = null;
      setDrag(0);
      replayRef.current = 'exit';
      setReplay('exit');
    } else {
      onNext();
    }
  }

  function previous() {
    if (!replayRef.current && canPrevious) onPrevious();
  }

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finishWithoutMotion = () => {
      if (!media.matches || !replayRef.current) return;
      const needsAdvance = replayRef.current === 'exit';
      finishReplay();
      if (needsAdvance) onNext();
    };
    media.addEventListener('change', finishWithoutMotion);
    finishWithoutMotion();
    return () => media.removeEventListener('change', finishWithoutMotion);
  }, [onNext]);

  return <>
    <div className="card-stack" data-replay={replay ?? undefined} aria-busy={replay ? true : undefined}
      style={{ '--stack-depth': backCount } as CSSProperties}>
      {Array.from({ length: backCount }, (_, index) => {
        const depth = backCount - index;
        return <div className="card-back" aria-hidden="true" key={depth} style={{ '--depth': depth } as CSSProperties} />;
      })}
      <article className={`playing-card ${drag ? 'is-dragging' : ''}`} tabIndex={single ? undefined : 0}
        aria-label={single ? undefined : 'Browse cards. Use left and right arrow keys, or swipe.'}
        aria-disabled={replay ? true : undefined}
        style={drag ? { transform: `translateX(${drag * .45}px) rotate(${drag * .025}deg)` } : undefined}
        onAnimationEnd={(event) => {
          if (event.target !== event.currentTarget || event.animationName !== 'deck-exit' || replayRef.current !== 'exit') return;
          replayRef.current = 'return';
          setReplay('return');
          onNext();
        }}
        onKeyDown={(event) => {
          if (single || event.target !== event.currentTarget) return;
          if (event.key === 'ArrowRight') { event.preventDefault(); next(); }
          if (event.key === 'ArrowLeft') { event.preventDefault(); previous(); }
        }}
        onPointerDown={(event) => {
          if (single || replayRef.current || (event.target as Element).closest('button,input,a,label,fieldset') || (event.pointerType === 'mouse' && event.button !== 0)) return;
          start.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!start.current) return;
          const x = event.clientX - start.current.x;
          const y = event.clientY - start.current.y;
          if (Math.abs(y) > Math.abs(x) && Math.abs(y) > 15) { start.current = null; setDrag(0); return; }
          if (Math.abs(x) > 8) setDrag(Math.max(-160, Math.min(160, x)));
        }}
        onPointerUp={(event) => {
          if (start.current) {
            const x = event.clientX - start.current.x;
            const y = event.clientY - start.current.y;
            if (Math.abs(x) > 65 && Math.abs(x) > Math.abs(y) * 1.4) {
              if (x < 0) next(); else previous();
            }
          }
          start.current = null; setDrag(0);
        }}
        onPointerCancel={() => { start.current = null; setDrag(0); }}>
        <div className="card-content" key={cardKey} inert={replay !== null}>{children ?? cards[index].content}</div>
      </article>
      {[...flyingCards].reverse().map((card, order) => {
        const depth = Math.min(flyingCards.length - 1 - order, 4);
        return <div className="deck-return-card" aria-hidden="true" inert key={card.key} data-card-key={card.key}
          style={{ '--depth': depth, '--return-order': order } as CSSProperties}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && event.animationName === 'deck-return' && order === flyingCards.length - 1 && replayRef.current === replay) finishReplay();
          }}>
          {card.content}
        </div>;
      })}
    </div>
    {belowCard}
    {!single && <div className="browse-hint">
      <button className="icon-button" aria-label="Previous card" onClick={previous} disabled={!canPrevious || replay !== null}><Icon name="arrow-left" size={20} /></button>
      <span>Swipe to {loop ? 'explore' : 'browse'}</span>
      <button className="icon-button" aria-label="Next card" onClick={next} aria-disabled={replay ? true : undefined}><Icon name="arrow-right" size={20} /></button>
    </div>}
  </>;
}
