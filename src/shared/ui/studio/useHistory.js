/**
 * Undo / redo over one immutable value.
 *
 *   const history = useHistory(initialValue);
 *   history.value                     current value (re-renders on change)
 *   history.get()                     current value, synchronously (safe inside callbacks)
 *   history.set(next, { coalesce })   push a new value; `next` may be a function of the current one.
 *                                     Calls with the same `coalesce` key within `coalesceMs` replace
 *                                     the top entry instead of pushing, so typing a word is one undo step.
 *   history.undo() / history.redo()
 *   history.reset(value)              replace the value and clear both stacks (load, discard)
 *   history.canUndo / history.canRedo
 *
 * Values are compared by identity: setting the same object is a no-op.
 */
import { useCallback, useMemo, useReducer, useRef } from 'react';

export default function useHistory(initial, { limit = 50, coalesceMs = 800 } = {}) {
  const ref = useRef(null);
  if (ref.current === null) {
    ref.current = { past: [], present: typeof initial === 'function' ? initial() : initial, future: [], key: null, at: 0 };
  }
  const [, bump] = useReducer((n) => n + 1, 0);

  const get = useCallback(() => ref.current.present, []);

  const set = useCallback((next, { coalesce } = {}) => {
    const h = ref.current;
    const value = typeof next === 'function' ? next(h.present) : next;
    if (Object.is(value, h.present)) return;
    const now = Date.now();
    const merge = !!coalesce && coalesce === h.key && now - h.at < coalesceMs;
    ref.current = {
      past: merge ? h.past : [...h.past, h.present].slice(-limit),
      present: value,
      future: [],
      key: coalesce || null,
      at: now,
    };
    bump();
  }, [limit, coalesceMs]);

  const undo = useCallback(() => {
    const h = ref.current;
    if (!h.past.length) return false;
    ref.current = {
      past: h.past.slice(0, -1),
      present: h.past[h.past.length - 1],
      future: [h.present, ...h.future].slice(0, limit),
      key: null,
      at: 0,
    };
    bump();
    return true;
  }, [limit]);

  const redo = useCallback(() => {
    const h = ref.current;
    if (!h.future.length) return false;
    ref.current = {
      past: [...h.past, h.present].slice(-limit),
      present: h.future[0],
      future: h.future.slice(1),
      key: null,
      at: 0,
    };
    bump();
    return true;
  }, [limit]);

  const reset = useCallback((value) => {
    ref.current = { past: [], present: value, future: [], key: null, at: 0 };
    bump();
  }, []);

  /** End the current typing burst, so the next edit starts a new undo step. */
  const seal = useCallback(() => { ref.current.key = null; }, []);

  const h = ref.current;
  return useMemo(() => ({
    value: h.present,
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
    get, set, undo, redo, reset, seal,
  }), [h, get, set, undo, redo, reset, seal]);
}
