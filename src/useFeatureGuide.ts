import { useCallback, useEffect, useState, type RefObject } from 'react';
import { activeRecipeId, type FlowState } from './flow';
import { guideGroups, type GuideGroup } from './guidance';

interface ActiveGuide {
  group: GuideGroup;
  step: number;
  target: HTMLElement;
  context: string;
}

function findTarget(root: HTMLElement, selector: string, inViewport = false): HTMLElement | undefined {
  return [...root.querySelectorAll<HTMLElement>(selector)].find(element => {
    if (element.closest('[inert], [aria-hidden="true"]') || element.matches(':disabled')) return false;
    if (!element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const bounds = element.getBoundingClientRect();
    return bounds.width > 0 && bounds.height > 0 && (!inViewport
      || (bounds.bottom > 0 && bounds.top < window.innerHeight && bounds.right > 0 && bounds.left < window.innerWidth));
  });
}

export function useFeatureGuide(state: FlowState, rootRef: RefObject<HTMLDivElement | null>) {
  // Deliberately not persisted: a fresh demo opening is a new guided visit.
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set());
  const [skipped, setSkipped] = useState(false);
  const [active, setActive] = useState<ActiveGuide | null>(null);
  const context = `${state.screen}:${state.tier}:${activeRecipeId(state)}:${state.tasteCategory}:${state.indexes.senses}:${state.indexes.tastes}`;

  const replay = useCallback(() => {
    setActive(null);
    setSeen(new Set());
    setSkipped(false);
  }, []);

  useEffect(() => {
    const reopen = (event: PageTransitionEvent) => { if (event.persisted) replay(); };
    window.addEventListener('pageshow', reopen);
    return () => window.removeEventListener('pageshow', reopen);
  }, [replay]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;
    function inspect() {
      if (!root) return;
      if (skipped || state.screen === 'home' || state.screen === 'settings') {
        if (active) setActive(null);
        return;
      }
      if (active?.context === context) {
        const target = findTarget(root, active.group.steps[active.step].selector);
        if (!target) setActive(null);
        else if (target !== active.target) setActive({ ...active, target });
        return;
      }
      if (active) setActive(null);
      // Never compete with a deck entrance/restart or a real app dialog.
      if (root.querySelector('.card-stack[data-replay], dialog[open]:not([data-guide-overlay])')) return;
      for (const group of guideGroups(state)) {
        if (seen.has(group.id)) continue;
        const target = findTarget(root, group.steps[0].selector, group.onEncounter);
        if (!target || !group.steps.every(step => findTarget(root, step.selector))) continue;
        setActive({ group, step: 0, target, context });
        break;
      }
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(inspect);
    }
    const observer = new MutationObserver(schedule);
    observer.observe(root, { subtree: true, childList: true, attributes: true });
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
  }, [state, rootRef, context, active, seen, skipped]);

  function move(offset: number) {
    if (!active) return;
    const next = active.step + offset;
    if (next >= active.group.steps.length) {
      setSeen(previous => new Set([...previous, active.group.id]));
      setActive(null);
    } else if (next >= 0 && rootRef.current) {
      const target = findTarget(rootRef.current, active.group.steps[next].selector);
      if (target) setActive({ ...active, step: next, target });
    }
  }

  return {
    active: active?.context === context && !skipped ? active : null,
    next: () => move(1),
    back: () => move(-1),
    skip: () => { setActive(null); setSkipped(true); },
    replay,
  };
}
