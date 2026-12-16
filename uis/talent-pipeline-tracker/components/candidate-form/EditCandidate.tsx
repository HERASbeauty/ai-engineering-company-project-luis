'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCandidate } from '@/hooks/useCandidate';
import { replaceCandidate } from '@/lib/api';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import type { CandidatePayload } from '@/types/candidate';
import { CandidateForm } from './CandidateForm';
import { toFormValues } from './validation';

/** Edición de los datos de una candidatura existente (PUT /records/:id). */
export const EditCandidate = () => {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isLoading, error, candidate, reload } = useCandidate(id);

  const handleUpdate = async (payload: CandidatePayload) => {
    await replaceCandidate(id, payload);
    // `v` obliga a la ficha a pedir los datos recién guardados en lugar de mostrar los anteriores.
    router.push(`/candidates/${id}?saved=updated&v=${Date.now()}`);
  };

  return (
    <div className="space-y-5">
      <Link href={`/candidates/${id}`} className="text-sm font-medium text-signal hover:underline">
        ← Volver a la ficha
      </Link>
      {isLoading && <LoadingState label="Cargando datos de la candidatura…" />}
      {!isLoading && error && <ErrorState message={error} onRetry={reload} />}
      {!isLoading && candidate && (
        <>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-signal">Editar candidatura</p>
            <h1 className="font-display text-3xl font-semibold">{candidate.full_name}</h1>
            <p className="mt-1 text-sm text-deep-ocean/70">
              El estado y la etapa se cambian desde la ficha; aquí se corrigen los datos personales.
            </p>
          </div>
          <CandidateForm
            key={candidate.id}
            initialValues={toFormValues(candidate)}
            submitLabel="Guardar cambios"
            onSubmit={handleUpdate}
          />
        </>
      )}
    </div>
  );
};
