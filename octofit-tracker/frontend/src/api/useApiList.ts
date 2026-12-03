import { useEffect, useState } from 'react';

export type ListState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; items: T[] };

export function useApiList<T>(path: string, key: string, load: (path: string) => Promise<Record<string, T[]>>): ListState<T> {
  const [state, setState] = useState<ListState<T>>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    load(path)
      .then((response) => {
        if (!response || typeof response !== 'object' || !Array.isArray(response[key])) {
          throw new Error(`Invalid ${key} response`);
        }
        if (active) setState({ status: 'success', items: response[key] });
      })
      .catch(() => {
        if (active) setState({ status: 'error' });
      });
    return () => { active = false; };
  }, [path, key, load]);

  return state;
}
