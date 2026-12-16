'use client';

import { useCallback, useEffect, useState } from 'react';
import { getCandidate, getErrorMessage } from '@/lib/api';
import type { Candidate } from '@/types/candidate';

interface DetailResult {
  key: string;
  candidate?: Candidate;
  error?: string;
}

/**
 * Carga la ficha de una candidatura por ID y permite reflejar cambios sin volver a pedirla.
 * `version` fuerza una carga nueva (por ejemplo, al volver de guardar el formulario de edición).
 */
export const useCandidate = (id: string, version?: string | null) => {
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState<DetailResult | null>(null);
  const requestKey = `${id}|${version ?? ''}|${reloadCount}`;

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const candidate = await getCandidate(id);
        if (!cancelled) setResult({ key: requestKey, candidate });
      } catch (error) {
        if (!cancelled) setResult({ key: requestKey, error: getErrorMessage(error) });
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id, requestKey]);

  /** Sustituye la ficha mostrada por la versión que devuelve la API tras un PATCH o PUT. */
  const replaceCandidate = useCallback(
    (candidate: Candidate) => setResult((current) => (current ? { ...current, candidate } : current)),
    [],
  );
  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const isLoading = result?.key !== requestKey;

  return {
    isLoading,
    error: isLoading ? undefined : result?.error,
    candidate: isLoading ? undefined : result?.candidate,
    replaceCandidate,
    reload,
  };
};
