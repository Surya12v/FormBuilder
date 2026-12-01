/**
 * Which side panels are open, plus the viewport rules shared by every studio.
 *
 *   const { narrow, compact } = useStudioViewport();   // < 1280px, < 900px
 *   const panels = usePanels({ fields: true, properties: true }, { exclusive: narrow });
 *   panels.open.fields, panels.toggle('fields'), panels.show('properties'), panels.hide('fields'),
 *   panels.collapseAll(), panels.restore(), panels.anyOpen
 *
 * With `exclusive`, opening one panel closes the others (narrow screens). When `exclusive`
 * turns on while several are open, only the most recently opened one stays.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export function useMedia(query) {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/** narrow: side panels can't share the screen. compact: panels become a bottom drawer, menus fold into one. */
export function useStudioViewport() {
  const narrow = useMedia('(max-width: 1279.98px)');
  const compact = useMedia('(max-width: 899.98px)');
  return { narrow, compact };
}

const onlyOne = (state, keep) => Object.fromEntries(Object.keys(state).map((k) => [k, k === keep]));

export default function usePanels(initial, { exclusive = false } = {}) {
  const initialRef = useRef(initial);
  const [open, setOpen] = useState(initial);
  const openRef = useRef(open);
  openRef.current = open;
  const order = useRef(Object.keys(initial).filter((k) => initial[k]));
  const saved = useRef(null);

  const latest = (state) => [...order.current].reverse().find((k) => state[k]) || Object.keys(state).find((k) => state[k]);

  const set = useCallback((key, value) => {
    if (value) order.current = [...order.current.filter((k) => k !== key), key];
    setOpen((cur) => {
      if (value && exclusive) return onlyOne(cur, key);
      if (!!cur[key] === !!value) return cur;
      return { ...cur, [key]: !!value };
    });
  }, [exclusive]);

  const show = useCallback((key) => set(key, true), [set]);
  const hide = useCallback((key) => set(key, false), [set]);
  const toggle = useCallback((key) => set(key, !openRef.current[key]), [set]);

  const collapseAll = useCallback(() => setOpen((cur) => {
    saved.current = cur;
    return Object.fromEntries(Object.keys(cur).map((k) => [k, false]));
  }), []);

  const restore = useCallback(() => setOpen((cur) => {
    const back = saved.current && Object.values(saved.current).some(Boolean) ? saved.current : initialRef.current;
    const next = { ...cur, ...back };
    return exclusive ? onlyOne(next, latest(next)) : next;
  }), [exclusive]);

  // Entering the exclusive range with several panels open: keep the most recent one.
  useEffect(() => {
    if (!exclusive) return;
    setOpen((cur) => (Object.values(cur).filter(Boolean).length < 2 ? cur : onlyOne(cur, latest(cur))));
  }, [exclusive]);

  const anyOpen = Object.values(open).some(Boolean);
  return useMemo(() => ({ open, anyOpen, set, show, hide, toggle, collapseAll, restore }), [open, anyOpen, set, show, hide, toggle, collapseAll, restore]);
}
