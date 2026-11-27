import { useEffect, useReducer, useRef, useState } from 'react';
import { flowReducer, initialState, type DemoTier } from './flow';
import { createDemoAccountStore, historyPrefix } from './selectionHistory';

export function useDemoAccount() {
  const [store] = useState(() => createDemoAccountStore());
  const [state, dispatch] = useReducer(flowReducer, store, account => ({
    ...initialState,
    tier: account.tier,
    selections: account.read(account.tier),
  }));
  const previous = useRef({ tier: state.tier, selections: state.selections });

  useEffect(() => {
    if (previous.current.tier === state.tier) {
      const known = new Set(previous.current.selections.map(selection => selection.id));
      for (const record of state.selections) {
        if (!known.has(record.id)) store.save(state.tier, record);
      }
    }
    previous.current = { tier: state.tier, selections: state.selections };
  }, [state.tier, state.selections, store]);

  useEffect(() => {
    const prefix = historyPrefix(state.tier);
    function removeFromOtherTab(event: StorageEvent) {
      if ((event.newValue === null || event.newValue === 'null') && event.key?.startsWith(prefix)
        && event.storageArea === window.localStorage) {
        dispatch({ type: 'REMOVE_SELECTION', id: event.key.slice(prefix.length) });
      }
    }
    window.addEventListener('storage', removeFromOtherTab);
    return () => window.removeEventListener('storage', removeFromOtherTab);
  }, [state.tier]);

  function switchAccount(tier: DemoTier) {
    const comparisonUpgrade = state.screen === 'premium-comparison' && state.tier === 'free' && tier === 'premium';
    if ((!comparisonUpgrade && state.screen !== 'settings') || tier === state.tier) return;
    store.switchTier(tier);
    dispatch({ type: 'SWITCH_ACCOUNT', tier, selections: store.read(tier) });
  }

  function deleteSelection(id: string) {
    if (!store.remove(state.tier, id)) return false;
    dispatch({ type: 'REMOVE_SELECTION', id });
    return true;
  }

  return { state, dispatch, switchAccount, deleteSelection };
}
