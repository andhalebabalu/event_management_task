import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const REFRESH_MS = 20_000;

/**
 * Loads `path`, keeping the last result on screen while a new one arrives.
 * With `live`, it refreshes while the tab is visible, so events appear once their time passes.
 */
export const useApi = (path, { live = false } = {}) => {
  const [state, setState] = useState({ data: null, error: null, path: null });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    api(path, { signal: controller.signal })
      .then(({ data }) => setState({ data, error: null, path }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState((previous) => ({ ...previous, error, path }));
      });
    return () => controller.abort();
  }, [path, version]);

  useEffect(() => {
    if (!live) return undefined;
    const refresh = () => document.visibilityState === 'visible' && reload();
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [live, reload]);

  return { data: state.data, error: state.error, pending: state.path !== path, reload };
};
