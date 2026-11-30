import { Suspense } from 'react';
import { EditCandidate } from '@/components/candidate-form/EditCandidate';
import { LoadingState } from '@/components/ui/LoadingState';

export default function EditCandidatePage() {
  return (
    <Suspense fallback={<LoadingState label="Cargando datos de la candidatura…" />}>
      <EditCandidate />
    </Suspense>
  );
}
