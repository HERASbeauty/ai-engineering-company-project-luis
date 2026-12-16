'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCandidates } from '@/hooks/useCandidates';
import { isCandidateStage, isCandidateStatus } from '@/lib/labels';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { CandidateFilters } from './CandidateFilters';
import { CandidateTable } from './CandidateTable';

/** Listado de candidaturas. Lee los filtros de la URL y pide los datos a GET /records. */
export const CandidateList = () => {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get('status');
  const stageParam = searchParams.get('stage');
  const status = isCandidateStatus(statusParam) ? statusParam : undefined;
  const stage = isCandidateStage(stageParam) ? stageParam : undefined;
  const search = searchParams.get('search')?.trim() || undefined;

  const { isLoading, error, candidates, total, reload } = useCandidates({ status, stage, search });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-signal">Campaña de selección activa</p>
          <h1 className="font-display text-3xl font-semibold text-midnight">Candidaturas</h1>
        </div>
        <Link
          href="/candidates/new"
          className="rounded-lg bg-signal px-4 py-2 text-sm font-semibold text-white hover:bg-signal/90"
        >
          + Nueva candidatura
        </Link>
      </div>

      <CandidateFilters />

      {isLoading && <LoadingState label="Cargando candidaturas…" />}
      {!isLoading && error && <ErrorState message={error} onRetry={reload} />}
      {!isLoading && !error && (
        <>
          <p className="text-sm text-deep-ocean/70" aria-live="polite">
            {total === 1 ? '1 candidatura' : `${total} candidaturas`}
            {(status || stage || search) && ' con los filtros aplicados'}
          </p>
          {candidates.length === 0 ? (
            <div className="rounded-xl bg-white p-8 text-center text-sm text-deep-ocean/70 ring-1 ring-steel/30">
              No hay candidaturas que coincidan con estos filtros.
            </div>
          ) : (
            <CandidateTable candidates={candidates} listQuery={searchParams.toString()} />
          )}
        </>
      )}
    </section>
  );
};
