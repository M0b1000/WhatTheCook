import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from './Artwork';

type DeckCard = { key: string; render: (insertCards: () => void) => ReactNode };
type Replay =
  | { phase: 'intro' | 'exit' | 'return' }
  | { phase: 'insert-exit' | 'insert'; outgoing: DeckCard; originalCount: number };

export function DeckEndContent({ loop, continueLabel, onRestart, onContinue }: {
  loop: boolean;
  continueLabel: string;
  onRestart?: () => void;
  onContinue?: () => void;
}) {
  return <>
    <h2>{loop ? 'You have reached the end of the deck' : 'Nothing catches your eye?'}</h2>
    <button type="button" className="button button-primary" onClick={loop ? onRestart : onContinue}>{loop ? 'back to the top of the deck?' : continueLabel}</button>
    <p>{loop ? 'or swipe right to go back.' : 'Swipe right to review these options.'}</p>
    {loop && <button type="button" className="button button-primary" onClick={onContinue}>{continueLabel}</button>}
  </>;
}

export function SwipeCard({ children, onNext, onPrevious, onRestart, onContinue, continueLabel = 'Continue', onInsert, canPrevious, index, single = false, cards, sizingReference, loop = false, belowCard, actions }: {
  children?: ReactNode;
  onNext: () => void;
  onPrevious: () => void;
  onRestart?: () => void;
  onContinue?: () => void;
  continueLabel?: string;
  /** Insert cards after the current one and set the index to the first addition. */
  onInsert?: () => void;
  canPrevious: boolean;
  index: number;
  single?: boolean;
  loop?: boolean;
  cards: DeckCard[];
  sizingReference: ReactNode;
  belowCard?: ReactNode;
  actions?: (inserting: boolean) => ReactNode;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const front = useRef<HTMLElement>(null);
  const [drag, setDrag] = useState(0);
  const atEnd = !single && index === cards.length;
  const frontIndex = atEnd ? cards.length - 1 : index;
  const cardKey = cards[frontIndex].key;
  const remainingCards = cards.length - index;
  const [sequence, setSequence] = useState<Replay | null>(() =>
    atEnd || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? null : { phase: 'intro' });
  const replayRef = useRef(sequence);
  const replay = sequence?.phase;
  const insertion = sequence && 'outgoing' in sequence ? sequence : null;
  const insertedCount = insertion ? cards.length - insertion.originalCount : 0;
  const entryCardKey = useRef(cardKey);
  let flyingCards: DeckCard[] = [];
  if (replay === 'intro') flyingCards = cards.slice(index, index + 5);
  if (replay === 'return') flyingCards = cards;
  if (replay === 'insert') flyingCards = cards.slice(index, index + Math.min(5, insertedCount));
  const visibleFront = insertion?.phase === 'insert-exit' ? insertion.outgoing : cards[frontIndex];
  const backCount = Math.min(5, Math.max(1, remainingCards)) - 1;
  // Reserve the maximum stack footprint so browsing and insertion do not move the controls below it.
  const reservedBackCount = single ? 0 : 4;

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
    if (replayRef.current || atEnd) return;
    if (remainingCards === 1) front.current?.focus({ preventScroll: true });
    onNext();
  }

  function restart() {
    if (!atEnd || replayRef.current || !onRestart) return;
    start.current = null;
    setDrag(0);
    front.current?.focus({ preventScroll: true });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onRestart();
    else play({ phase: 'exit' });
  }

  function previous() {
    if (!replayRef.current && canPrevious) onPrevious();
  }

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finishWithoutMotion = () => {
      if (!media.matches || !replayRef.current) return;
      const needsRestart = replayRef.current.phase === 'exit';
      play(null);
      if (needsRestart) onRestart?.();
    };
    media.addEventListener('change', finishWithoutMotion);
    finishWithoutMotion();
    return () => media.removeEventListener('change', finishWithoutMotion);
  }, [onRestart]);

  return <>
    <div className="card-stack" data-replay={replay} aria-busy={replay ? true : undefined}
      style={{ '--stack-depth': reservedBackCount } as CSSProperties}>
      {Array.from({ length: backCount }, (_, offset) => {
        const depth = backCount - offset;
        if (insertion && depth < insertedCount) return null;
        const originalTop = insertion && depth === insertedCount ? cards[index + depth] : null;
        return <div className={originalTop ? 'card-back card-back-dish' : 'card-back'} aria-hidden="true" inert key={depth}
          style={{ '--depth': depth } as CSSProperties}>{originalTop?.render(insertCards)}</div>;
      })}
      <article ref={front} className={`playing-card ${drag ? 'is-dragging' : ''}`} tabIndex={single ? undefined : 0}
        data-at-end={atEnd || undefined}
        aria-label={single ? undefined : atEnd
          ? loop ? 'End of deck. Restart, go back to the last card, or continue to the next stage.' : 'End of deck. Continue or go back to the last card.'
          : 'Browse cards. Use left and right arrow keys, or swipe.'}
        aria-disabled={replay ? true : undefined}
        style={drag ? { transform: `translateX(${drag * .45}px) rotate(${drag * .025}deg)` } : undefined}
        onAnimationEnd={(event) => {
          if (event.target !== event.currentTarget || event.animationName !== 'deck-exit') return;
          const current = replayRef.current;
          if (current?.phase === 'insert-exit') {
            play({ ...current, phase: 'insert' });
          } else if (current?.phase === 'exit') {
            play({ phase: 'return' });
            onRestart?.();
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
        <div className="card-content" key={visibleFront.key} inert={!!sequence || atEnd} aria-hidden={atEnd || undefined}>{children ?? visibleFront.render(insertCards)}</div>
        {atEnd && <div className="deck-end" inert={!!sequence}>
          <DeckEndContent loop={loop} continueLabel={continueLabel} onRestart={restart} onContinue={onContinue} />
        </div>}
      </article>
      <div className="deck-size-reference" aria-hidden="true" inert>{sizingReference}</div>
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
      <button className="icon-button" aria-label="Next card" onClick={next} disabled={atEnd} aria-disabled={replay ? true : undefined}><Icon name="arrow-right" size={20} /></button>
    </div>}
    {actions && <div className="deck-action-slot" aria-hidden={atEnd || undefined} inert={atEnd}>{actions(!!insertion)}</div>}
  </>;
}
