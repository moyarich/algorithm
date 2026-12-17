import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from "react";

/** React controlled/uncontrolled state. Controlled values stay authoritative; callbacks run outside state updaters. */
export function useControllableGraphState<T>(controlled: T | undefined, initial: () => T, onChange?: (value: T) => void, equal: (a: T, b: T) => boolean = Object.is): [T, Dispatch<SetStateAction<T>>] {
  const [internal, setInternal] = useState(initial);
  const value = controlled === undefined ? internal : controlled;
  const current = useRef({ value, controlled, onChange, equal });
  current.current = { value, controlled, onChange, equal };
  const setValue = useCallback<Dispatch<SetStateAction<T>>>(update => {
    const state = current.current;
    const next = typeof update === "function" ? (update as (previous: T) => T)(state.value) : update;
    if (state.equal(state.value, next)) return;
    if (state.controlled === undefined) {
      state.value = next;
      setInternal(next);
    }
    state.onChange?.(next);
  }, []);
  return [value, setValue];
}
