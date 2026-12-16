'use client';

import { useCallback, useEffect, useState } from 'react';
import { getCandidates, getErrorMessage } from '@/lib/api';
import type { Candidate, CandidateFilters } from '@/types/candidate';

interface ListResult {
  key: string;
  candidates?: Candidate[];
  total?: number;
  error?: string;
}

/**
 * Carga el listado de candidaturas para los filtros actuales.
 * El resultado se guarda junto a la petición que lo produjo: si no coinciden, la vista está "cargando".
 */
export const useCandidates = ({ status, stage, search }: CandidateFilters) => {
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState<ListResult | null>(null);
  const requestKey = `${status ?? ''}|${stage ?? ''}|${search ?? ''}|${reloadCount}`;

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await getCandidates({ status, stage, search });
        if (!cancelled) setResult({ key: requestKey, candidates: response.data, total: response.total });
      } catch (error) {
        if (!cancelled) setResult({ key: requestKey, error: getErrorMessage(error) });
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [status, stage, search, requestKey]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const isLoading = result?.key !== requestKey;

  return {
    isLoading,
    error: isLoading ? undefined : result?.error,
    candidates: isLoading ? [] : (result?.candidates ?? []),
    total: isLoading ? 0 : (result?.total ?? 0),
    reload,
  };
};
