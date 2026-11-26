import { useId, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import './guide-overlay.css';

export interface GuideOverlayProps {
  target: HTMLElement;
  title: string;
  description: string;
  step: number;
  total: number;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

interface Box { left: number; top: number; width: number; height: number }
interface Layout {
  viewport: Box;
  spotlight: Box;
  radius: number;
  panel: { left: number; top: number; width: number; maxHeight: number };
  arrow: string | null;
}

const MARGIN = 12;
const GAP = 28;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)));

function viewportBounds(): Box {
  const viewport = window.visualViewport;
  return {
    left: viewport?.offsetLeft ?? 0,
    top: viewport?.offsetTop ?? 0,
    width: viewport?.width ?? document.documentElement.clientWidth,
    height: viewport?.height ?? window.innerHeight,
  };
}

function makeRoomForCallout(target: HTMLElement, panel: HTMLElement, copy: HTMLElement) {
  const viewport = viewportBounds();
  const bounds = target.getBoundingClientRect();
  const width = Math.min(340, viewport.width - MARGIN * 2);
  const height = panel.offsetHeight - copy.clientHeight + copy.scrollHeight;
  const above = bounds.top - viewport.top - 6 - GAP - MARGIN;
  const below = viewport.top + viewport.height - bounds.bottom - 6 - GAP - MARGIN;
  const left = bounds.left - viewport.left - 6 - GAP - MARGIN;
  const right = viewport.left + viewport.width - bounds.right - 6 - GAP - MARGIN;
  if (Math.max(above, below) >= height || Math.max(left, right) >= width) return;
  // Scrolling cannot create enough space when the target and guide together exceed the viewport.
  if (bounds.height + 12 + GAP + height > viewport.height - MARGIN * 2) return;

  const scrollRoot = document.scrollingElement;
  if (!scrollRoot) return;
  const neededDown = Math.ceil(height - below + 1);
  const neededUp = Math.ceil(height - above + 1);
  const possibleDown = Math.max(0, Math.min(
    scrollRoot.scrollHeight - scrollRoot.clientHeight - scrollRoot.scrollTop,
    bounds.top - viewport.top - 6 - MARGIN,
    neededDown,
  ));
  const possibleUp = Math.max(0, Math.min(
    scrollRoot.scrollTop,
    viewport.top + viewport.height - bounds.bottom - 6 - MARGIN,
    neededUp,
  ));
  let amount = 0;
  if (possibleDown >= neededDown) amount = neededDown;
  else if (possibleUp >= neededUp) amount = -neededUp;
  else if (below + possibleDown > Math.max(above, below, above + possibleUp)) amount = possibleDown;
  else if (above + possibleUp > Math.max(above, below)) amount = -possibleUp;
  if (amount) window.scrollBy({ top: amount, behavior: 'instant' });
}

function measureLayout(target: HTMLElement, panel: HTMLElement, copy: HTMLElement): Layout {
  const viewport = viewportBounds();
  const bounds = target.getBoundingClientRect();
  const left = clamp(bounds.left - viewport.left - 6, 3, viewport.width - 3);
  const top = clamp(bounds.top - viewport.top - 6, 3, viewport.height - 3);
  const right = clamp(bounds.right - viewport.left + 6, left + 1, viewport.width - 3);
  const bottom = clamp(bounds.bottom - viewport.top + 6, top + 1, viewport.height - 3);
  const spotlight = { left, top, width: right - left, height: bottom - top };
  const radius = Math.min(
    Math.max(12, (parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0) + 6),
    spotlight.width / 2,
    spotlight.height / 2,
  );
  const width = Math.min(340, viewport.width - MARGIN * 2);
  const fullHeight = panel.offsetHeight - copy.clientHeight + copy.scrollHeight;
  const availableHeight = viewport.height - MARGIN * 2;
  const naturalHeight = Math.min(fullHeight, availableHeight);
  const above = top - GAP - MARGIN;
  const below = viewport.height - bottom - GAP - MARGIN;
  let placement: 'above' | 'below' | 'left' | 'right' | 'overlap';
  let maxHeight = availableHeight;

  if (below >= naturalHeight) placement = 'below';
  else if (above >= naturalHeight) placement = 'above';
  else if (viewport.width - right - GAP - MARGIN >= width) placement = 'right';
  else if (left - GAP - MARGIN >= width) placement = 'left';
  // Large groups need the complete explanation even when the cloud must overlap some controls.
  else if (spotlight.height <= availableHeight / 2 && Math.max(above, below) >= Math.min(naturalHeight, 180)) {
    placement = below >= above ? 'below' : 'above';
    maxHeight = Math.max(above, below);
  } else placement = 'overlap';

  const height = Math.min(fullHeight, maxHeight);
  const centerX = (left + right) / 2;
  const centerY = (top + bottom) / 2;
  let panelLeft = clamp(centerX - width / 2, MARGIN, viewport.width - width - MARGIN);
  let panelTop: number;
  if (placement === 'below') panelTop = bottom + GAP;
  else if (placement === 'above') panelTop = top - GAP - height;
  else if (placement === 'left' || placement === 'right') {
    panelLeft = placement === 'left' ? left - GAP - width : right + GAP;
    panelTop = clamp(centerY - height / 2, MARGIN, viewport.height - height - MARGIN);
  } else {
    // Very large targets can occupy the whole viewport. Keep every guide control reachable.
    panelTop = centerY < viewport.height / 2 ? viewport.height - height - MARGIN : MARGIN;
  }

  let arrow: string | null = null;
  if (placement === 'above' || placement === 'below') {
    const startX = clamp(centerX, panelLeft + 26, panelLeft + width - 26);
    const startY = placement === 'above' ? panelTop + height + 3 : panelTop - 3;
    const endY = placement === 'above' ? top - 5 : bottom + 5;
    arrow = `M ${startX} ${startY} Q ${startX + 10} ${(startY + endY) / 2} ${centerX} ${endY}`;
  } else if (placement === 'left' || placement === 'right') {
    const startX = placement === 'left' ? panelLeft + width + 3 : panelLeft - 3;
    const startY = clamp(centerY, panelTop + 24, panelTop + height - 24);
    const endX = placement === 'left' ? left - 5 : right + 5;
    arrow = `M ${startX} ${startY} Q ${(startX + endX) / 2} ${startY - 10} ${endX} ${centerY}`;
  } else {
    const pointsDown = panelTop < centerY;
    const startX = clamp(centerX, panelLeft + 26, panelLeft + width - 26);
    const startY = pointsDown ? panelTop + height + 3 : panelTop - 10;
    const endY = pointsDown ? Math.min(bottom - 6, startY + 23) : Math.max(top + 6, startY - 23);
    if ((pointsDown ? endY - startY : startY - endY) >= 10) {
      arrow = `M ${startX} ${startY} Q ${startX + 10} ${(startY + endY) / 2} ${centerX} ${endY}`;
    }
  }

  return { viewport, spotlight, radius, panel: { left: panelLeft, top: panelTop, width, maxHeight }, arrow };
}

export function GuideOverlay({ target, title, description, step, total, onNext, onBack, onSkip }: GuideOverlayProps) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const latestTarget = useRef(target);
  const lastScrolledTarget = useRef<HTMLElement | null>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  latestTarget.current = target;

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    nextRef.current?.focus({ preventScroll: true });

    // A modal dialog blocks controls, but browsers may still chain wheel or touch scrolling to the page.
    const canScrollCopy = (eventTarget: EventTarget | null, delta: number) => {
      const copy = copyRef.current;
      if (!copy || !(eventTarget instanceof Node) || !copy.contains(eventTarget)) return false;
      return delta < 0 ? copy.scrollTop > 0 : copy.scrollTop + copy.clientHeight < copy.scrollHeight - 1;
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !canScrollCopy(event.target, event.deltaY)) event.preventDefault();
    };
    let touchY = 0;
    const onTouchStart = (event: TouchEvent) => { touchY = event.touches[0]?.clientY ?? 0; };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const nextY = event.touches[0].clientY;
      if (!canScrollCopy(event.target, touchY - nextY)) event.preventDefault();
      touchY = nextY;
    };
    dialog.addEventListener('wheel', onWheel, { passive: false });
    dialog.addEventListener('touchstart', onTouchStart, { passive: true });
    dialog.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      dialog.removeEventListener('wheel', onWheel);
      dialog.removeEventListener('touchstart', onTouchStart);
      dialog.removeEventListener('touchmove', onTouchMove);
      dialog.close();
      const focusTarget = latestTarget.current;
      if (focusTarget.isConnected) focusTarget.focus({ preventScroll: true });
      if (document.activeElement !== focusTarget && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    const panel = panelRef.current!;
    const copy = copyRef.current!;
    if (lastScrolledTarget.current !== target) {
      lastScrolledTarget.current = target;
      const viewport = viewportBounds();
      const bounds = target.getBoundingClientRect();
      if (bounds.top < viewport.top + MARGIN || bounds.bottom > viewport.top + viewport.height - MARGIN
        || bounds.left < viewport.left + MARGIN || bounds.right > viewport.left + viewport.width - MARGIN) {
        target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      }
    }
    copy.scrollTop = 0;
    let frame = 0;
    const measure = () => {
      makeRoomForCallout(target, panel, copy);
      const next = measureLayout(target, panel, copy);
      setLayout(current => JSON.stringify(current) === JSON.stringify(next) ? current : next);
    };
    const scheduleMeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    const observer = new ResizeObserver(scheduleMeasure);
    for (let element: HTMLElement | null = target; element; element = element.parentElement) observer.observe(element);
    observer.observe(panel);
    observer.observe(copy);
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, true);
    window.visualViewport?.addEventListener('resize', scheduleMeasure);
    window.visualViewport?.addEventListener('scroll', scheduleMeasure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure, true);
      window.visualViewport?.removeEventListener('resize', scheduleMeasure);
      window.visualViewport?.removeEventListener('scroll', scheduleMeasure);
    };
  }, [target, title, description, step, total]);

  const runAction = (event: MouseEvent, action: () => void) => {
    event.preventDefault();
    event.stopPropagation();
    action();
  };

  return createPortal(<dialog
    ref={dialogRef}
    className="guide-overlay"
    data-guide-overlay
    aria-label="Quick guide"
    aria-describedby={`${id}-description`}
    tabIndex={-1}
    style={layout ? { left: layout.viewport.left, top: layout.viewport.top, width: layout.viewport.width, height: layout.viewport.height } : undefined}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onSkip(); }}
    onClick={event => {
      if (event.target instanceof Element && event.target.closest('button')) return;
      runAction(event, onNext);
    }}
    onKeyDown={event => {
      if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) onNext();
      }
    }}
  >
    {layout && <>
      <svg className="guide-mask" width={layout.viewport.width} height={layout.viewport.height} aria-hidden="true">
        <defs><mask id={`${id}-mask`}>
          <rect width="100%" height="100%" fill="white" />
          <rect x={layout.spotlight.left} y={layout.spotlight.top} width={layout.spotlight.width} height={layout.spotlight.height} rx={layout.radius} fill="black" />
        </mask></defs>
        <rect width="100%" height="100%" fill="#08090bc7" mask={`url(#${id}-mask)`} />
        <rect className="guide-spotlight" x={layout.spotlight.left} y={layout.spotlight.top} width={layout.spotlight.width} height={layout.spotlight.height} rx={layout.radius} />
      </svg>
      {layout.arrow && <svg className="guide-arrow" width={layout.viewport.width} height={layout.viewport.height} aria-hidden="true">
        <defs><marker id={`${id}-arrow`} markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M 1 1 L 7 4.5 L 1 8" />
        </marker></defs>
        <path d={layout.arrow} markerEnd={`url(#${id}-arrow)`} />
      </svg>}
    </>}
    <section ref={panelRef} className="guide-callout" aria-labelledby={`${id}-title`} style={layout ? layout.panel : undefined}>
      <div ref={copyRef} className="guide-copy" tabIndex={0} aria-live="polite" aria-atomic="true">
        <p className="guide-counter">Step {step + 1} of {total}</p>
        <h2 id={`${id}-title`}>{title}</h2>
        <p id={`${id}-description`} className="guide-description">{description}</p>
        <p className="guide-tap-hint">Tap anywhere to continue.</p>
      </div>
      <div className="guide-actions">
        <button type="button" className="guide-skip" onClick={event => runAction(event, onSkip)}>Skip guide</button>
        <div className="guide-navigation">
          <button type="button" className="guide-back" disabled={step === 0} onClick={event => runAction(event, onBack)}>Back</button>
          <button ref={nextRef} type="button" className="guide-next" onClick={event => runAction(event, onNext)}>{step === total - 1 ? 'Got it' : 'Next'}</button>
        </div>
      </div>
    </section>
  </dialog>, document.body);
}
