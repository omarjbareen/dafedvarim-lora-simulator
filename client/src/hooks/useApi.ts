import { useCallback, useMemo } from 'react';

export function useApi() {
  const apiBase = import.meta.env.VITE_CORE_API_URL || import.meta.env.VITE_API_URL || 'http://localhost:4001';

  const request = useCallback(async (path: string, init: RequestInit = {}) => {
    const response = await fetch(`${apiBase}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
      ...init,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Request failed');
    return data;
  }, [apiBase]);

  return useMemo(() => ({ request }), [request]);
}
