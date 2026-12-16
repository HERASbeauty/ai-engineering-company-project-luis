'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createCandidate } from '@/lib/api';
import type { CandidatePayload } from '@/types/candidate';
import { CandidateForm } from './CandidateForm';

/** Registro de una candidatura nueva (POST /records). */
export const NewCandidate = () => {
  const router = useRouter();

  const handleCreate = async (payload: CandidatePayload) => {
    const created = await createCandidate(payload);
    router.push(`/candidates/${created.id}?saved=created`);
  };

  return (
    <div className="space-y-5">
      <Link href="/" className="text-sm font-medium text-signal hover:underline">
        ← Volver al listado
      </Link>
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-signal">People &amp; Talent</p>
        <h1 className="font-display text-3xl font-semibold">Nueva candidatura</h1>
        <p className="mt-1 text-sm text-deep-ocean/70">
          La candidatura entra en el pipeline con estado «Recibida» y etapa «Pendiente de revisar».
        </p>
      </div>
      <CandidateForm submitLabel="Registrar candidatura" onSubmit={handleCreate} />
    </div>
  );
};
