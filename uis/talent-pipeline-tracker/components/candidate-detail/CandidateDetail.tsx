'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useCandidate } from '@/hooks/useCandidate';
import { formatDate, formatExperience } from '@/lib/format';
import { FIELD_LABELS } from '@/lib/labels';
import { StageLabel, StatusBadge } from '@/components/candidates/StatusBadge';
import { Alert } from '@/components/ui/Alert';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { NotesPanel } from './NotesPanel';
import { StatusStageControls } from './StatusStageControls';

const SAVED_MESSAGES: Record<string, string> = {
  created: 'Candidatura registrada correctamente.',
  updated: 'Datos de la candidatura actualizados.',
};

const ExternalLink = ({ href, label }: { href: string | null; label: string }) =>
  href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="break-all text-signal hover:underline">
      {label}
    </a>
  ) : (
    <span className="text-deep-ocean/50">No indicado</span>
  );

/** Ficha completa de una candidatura (GET /records/:id). */
export const CandidateDetail = () => {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { isLoading, error, candidate, replaceCandidate, reload } = useCandidate(id, searchParams.get('v'));
  const [showSaved, setShowSaved] = useState(true);

  const backQuery = searchParams.get('back');
  const listHref = backQuery ? `/?${backQuery}` : '/';
  const savedMessage = SAVED_MESSAGES[searchParams.get('saved') ?? ''];

  return (
    <div className="space-y-5">
      <Link href={listHref} className="text-sm font-medium text-signal hover:underline">
        ← Volver al listado
      </Link>

      {isLoading && <LoadingState label="Cargando ficha de la candidatura…" />}
      {!isLoading && error && <ErrorState message={error} onRetry={reload} />}

      {!isLoading && candidate && (
        <>
          {savedMessage && showSaved && (
            <Alert tone="success" onDismiss={() => setShowSaved(false)}>
              {savedMessage}
            </Alert>
          )}

          <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl bg-midnight p-6 text-white">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-flow">{candidate.position}</p>
              <h1 className="font-display text-3xl font-semibold">{candidate.full_name}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <StatusBadge status={candidate.status} />
                <span className="rounded-full bg-white px-2.5 py-0.5">
                  <StageLabel stage={candidate.stage} />
                </span>
              </div>
            </div>
            <Link
              href={`/candidates/${candidate.id}/edit`}
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-midnight hover:bg-cloud"
            >
              Editar datos
            </Link>
          </header>

          <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
            <div className="space-y-5">
              <section className="rounded-xl bg-white p-5 ring-1 ring-steel/30">
                <h2 className="mb-4 font-display text-lg font-semibold">Datos de la candidatura</h2>
                <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-deep-ocean/60">{FIELD_LABELS.full_name}</dt>
                    <dd className="font-medium">{candidate.full_name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-deep-ocean/60">{FIELD_LABELS.email}</dt>
                    <dd>
                      <a href={`mailto:${candidate.email}`} className="break-all text-signal hover:underline">
                        {candidate.email}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-deep-ocean/60">{FIELD_LABELS.phone}</dt>
                    <dd>{candidate.phone}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-deep-ocean/60">{FIELD_LABELS.position}</dt>
                    <dd>{candidate.position}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-deep-ocean/60">{FIELD_LABELS.linkedin_url}</dt>
                    <dd>
                      <ExternalLink href={candidate.linkedin_url} label="Ver perfil de LinkedIn" />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-deep-ocean/60">{FIELD_LABELS.cv_url}</dt>
                    <dd>
                      <ExternalLink href={candidate.cv_url} label="Abrir CV" />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-deep-ocean/60">{FIELD_LABELS.experience_years}</dt>
                    <dd>{formatExperience(candidate.experience_years)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-deep-ocean/60">{FIELD_LABELS.applied_at}</dt>
                    <dd>{formatDate(candidate.applied_at)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-deep-ocean/60">{FIELD_LABELS.status}</dt>
                    <dd>
                      <StatusBadge status={candidate.status} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-deep-ocean/60">{FIELD_LABELS.stage}</dt>
                    <dd>
                      <StageLabel stage={candidate.stage} />
                    </dd>
                  </div>
                </dl>
              </section>
              <StatusStageControls candidate={candidate} onUpdated={replaceCandidate} />
            </div>
            <NotesPanel recordId={candidate.id} />
          </div>
        </>
      )}
    </div>
  );
};
