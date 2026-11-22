import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from './Artwork';

type DeckCard = { key: string; render: (insertCards: () => void) => ReactNode };
type Replay =
  | { phase: 'intro' | 'exit' | 'return' }
  | { phase: 'insert-exit' | 'insert'; outgoing: DeckCard; originalCount: number };

export function SwipeCard({ children, onNext, onPrevious, onInsert, canPrevious, index, single = false, cards, loop = false, belowCard, actions }: {
  children?: ReactNode;
  onNext: () => void;
  onPrevious: () => void;
  /** Insert cards after the current one and set the index to the first addition. */
  onInsert?: () => void;
  canPrevious: boolean;
  index: number;
  single?: boolean;
  loop?: boolean;
  cards: DeckCard[];
  belowCard?: ReactNode;
  actions?: (inserting: boolean) => ReactNode;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const front = useRef<HTMLElement>(null);
  const [drag, setDrag] = useState(0);
  const cardKey = cards[index].key;
  const remainingCards = cards.length - index;
  const [sequence, setSequence] = useState<Replay | null>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? null : { phase: 'intro' });
  const replayRef = useRef(sequence);
  const replay = sequence?.phase;
  const insertion = sequence && 'outgoing' in sequence ? sequence : null;
  const insertedCount = insertion ? cards.length - insertion.originalCount : 0;
  const entryCardKey = useRef(cardKey);
  let flyingCards: DeckCard[] = [];
  if (replay === 'intro') flyingCards = cards.slice(index, index + 5);
  if (replay === 'return') flyingCards = cards;
  if (replay === 'insert') flyingCards = cards.slice(index, index + Math.min(5, insertedCount));
  const visibleFront = insertion?.phase === 'insert-exit' ? insertion.outgoing : cards[index];
  const backCount = Math.min(5, Math.max(1, remainingCards)) - 1;

  function play(nextSequence: Replay | null) {
    replayRef.current = nextSequence;
    setSequence(nextSequence);
  }

  function insertCards() {
    if (!onInsert || replayRef.current) return;
    front.current?.focus({ preventScroll: true });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      start.current = null;
      setDrag(0);
      play({ phase: 'insert-exit', outgoing: cards[index], originalCount: cards.length });
    }
    onInsert();
  }

  // An assisted rejection can advance the front card while its entrance is playing.
  useLayoutEffect(() => {
    if (replayRef.current?.phase === 'intro' && cardKey !== entryCardKey.current) play(null);
  }, [cardKey]);

  function next() {
    if (replayRef.current) return;
    if (loop && remainingCards === 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      start.current = null;
      setDrag(0);
      play({ phase: 'exit' });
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
      const needsAdvance = replayRef.current.phase === 'exit';
      play(null);
      if (needsAdvance) onNext();
    };
    media.addEventListener('change', finishWithoutMotion);
    finishWithoutMotion();
    return () => media.removeEventListener('change', finishWithoutMotion);
  }, [onNext]);

  return <>
    <div className="card-stack" data-replay={replay} aria-busy={replay ? true : undefined}
      style={{ '--stack-depth': backCount } as CSSProperties}>
      {Array.from({ length: backCount }, (_, offset) => {
        const depth = backCount - offset;
        if (insertion && depth < insertedCount) return null;
        const originalTop = insertion && depth === insertedCount ? cards[index + depth] : null;
        return <div className={originalTop ? 'card-back card-back-dish' : 'card-back'} aria-hidden="true" inert key={depth}
          style={{ '--depth': depth } as CSSProperties}>{originalTop?.render(insertCards)}</div>;
      })}
      <article ref={front} className={`playing-card ${drag ? 'is-dragging' : ''}`} tabIndex={single ? undefined : 0}
        aria-label={single ? undefined : 'Browse cards. Use left and right arrow keys, or swipe.'}
        aria-disabled={replay ? true : undefined}
        style={drag ? { transform: `translateX(${drag * .45}px) rotate(${drag * .025}deg)` } : undefined}
        onAnimationEnd={(event) => {
          if (event.target !== event.currentTarget || event.animationName !== 'deck-exit') return;
          const current = replayRef.current;
          if (current?.phase === 'insert-exit') {
            play({ ...current, phase: 'insert' });
          } else if (current?.phase === 'exit') {
            play({ phase: 'return' });
            onNext();
          }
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
        <div className="card-content" key={visibleFront.key} inert={!!sequence}>{children ?? visibleFront.render(insertCards)}</div>
      </article>
      {[...flyingCards].reverse().map((card, order) => {
        const depth = Math.min(flyingCards.length - 1 - order, 4);
        return <div className="deck-return-card" aria-hidden="true" inert key={card.key} data-card-key={card.key}
          style={{ '--depth': depth, '--return-order': order } as CSSProperties}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && event.animationName === 'deck-return' && order === flyingCards.length - 1 && replayRef.current === sequence) play(null);
          }}>
          {card.render(insertCards)}
        </div>;
      })}
    </div>
    {belowCard}
    {!single && <div className="browse-hint">
      <button className="icon-button" aria-label="Previous card" onClick={previous} disabled={!canPrevious || !!sequence}><Icon name="arrow-left" size={20} /></button>
      <span>Swipe to {loop ? 'explore' : 'browse'}</span>
      <button className="icon-button" aria-label="Next card" onClick={next} aria-disabled={replay ? true : undefined}><Icon name="arrow-right" size={20} /></button>
    </div>}
    {actions?.(!!insertion)}
  </>;
}
