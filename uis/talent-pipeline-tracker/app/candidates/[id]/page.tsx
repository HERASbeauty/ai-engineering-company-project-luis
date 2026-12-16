import { Suspense } from 'react';
import { CandidateDetail } from '@/components/candidate-detail/CandidateDetail';
import { LoadingState } from '@/components/ui/LoadingState';

export default function CandidateDetailPage() {
  return (
    <Suspense fallback={<LoadingState label="Cargando ficha de la candidatura…" />}>
      <CandidateDetail />
    </Suspense>
  );
}
