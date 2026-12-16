'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { STAGE_LABELS, STATUS_LABELS } from '@/lib/labels';
import { CANDIDATE_STAGES, CANDIDATE_STATUSES } from '@/types/candidate';

const selectClass =
  'w-full rounded-lg border-0 bg-white px-3 py-2 text-sm ring-1 ring-steel/50 focus:ring-2 focus:ring-signal';

/** Filtros del listado. Su estado vive en la URL (query params), así cualquier vista se puede compartir. */
export const CandidateFilters = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get('search') ?? '';
  const [query, setQuery] = useState(urlSearch);
  const debouncedQuery = useDebouncedValue(query.trim(), 300);

  const updateParam = (name: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(name, value);
    else params.delete(name);
    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  };

  // Escribe la búsqueda en la URL cuando el usuario deja de teclear.
  useEffect(() => {
    if (debouncedQuery === urlSearch) return;
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedQuery) params.set('search', debouncedQuery);
    else params.delete('search');
    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  }, [debouncedQuery, urlSearch, searchParams, pathname, router]);

  const hasFilters = searchParams.has('status') || searchParams.has('stage') || searchParams.has('search');

  const clearFilters = () => {
    setQuery('');
    router.replace(pathname, { scroll: false });
  };

  return (
    <div className="grid gap-3 rounded-xl bg-white p-4 ring-1 ring-steel/30 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
      <label className="text-xs font-medium text-deep-ocean/80">
        Buscar por nombre o email
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ej. María, @gmail.com…"
          className={`${selectClass} mt-1`}
        />
      </label>
      <label className="text-xs font-medium text-deep-ocean/80">
        Estado
        <select
          value={searchParams.get('status') ?? ''}
          onChange={(event) => updateParam('status', event.target.value)}
          className={`${selectClass} mt-1`}
        >
          <option value="">Todos los estados</option>
          {CANDIDATE_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs font-medium text-deep-ocean/80">
        Etapa
        <select
          value={searchParams.get('stage') ?? ''}
          onChange={(event) => updateParam('stage', event.target.value)}
          className={`${selectClass} mt-1`}
        >
          <option value="">Todas las etapas</option>
          {CANDIDATE_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {STAGE_LABELS[stage]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={clearFilters}
        disabled={!hasFilters && !query}
        className="rounded-lg px-3 py-2 text-sm font-medium text-signal hover:bg-signal/10 disabled:cursor-not-allowed disabled:text-steel disabled:hover:bg-transparent"
      >
        Limpiar filtros
      </button>
    </div>
  );
};
